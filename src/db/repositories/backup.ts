import { inArray } from 'drizzle-orm';

import { withoutMissingRecurrenceSource, type BackupData } from '@/domain/backup';

import { db } from '../client';
import { expenseItems, expenses, fuelingLines, fuelings, reminders, vehicles } from '../schema';

/** Todos os dados dos veículos escolhidos, para exportar. */
export function backupData(vehicleIds: readonly number[]): BackupData {
  const ids = [...vehicleIds];
  const vehicleRows = db.select().from(vehicles).where(inArray(vehicles.id, ids)).all();
  const expenseRows = db.select().from(expenses).where(inArray(expenses.vehicleId, ids)).all();
  const expenseIds = expenseRows.map((expense) => expense.id);
  const fuelingRows = db
    .select()
    .from(fuelings)
    .where(inArray(fuelings.expenseId, expenseIds))
    .all();
  return {
    vehicles: vehicleRows,
    expenses: withoutMissingRecurrenceSource(expenseRows),
    expenseItems: db
      .select()
      .from(expenseItems)
      .where(inArray(expenseItems.expenseId, expenseIds))
      .all(),
    fuelings: fuelingRows,
    fuelingLines: db
      .select()
      .from(fuelingLines)
      .where(
        inArray(
          fuelingLines.fuelingId,
          fuelingRows.map((fueling) => fueling.id),
        ),
      )
      .all(),
    reminders: db.select().from(reminders).where(inArray(reminders.vehicleId, ids)).all(),
  };
}

/** Linhas por INSERT, para ficar longe do limite de parâmetros do SQLite. */
const CHUNK = 500;

function chunks<T>(rows: readonly T[]): T[][] {
  return Array.from({ length: Math.ceil(rows.length / CHUNK) }, (_, index) =>
    rows.slice(index * CHUNK, (index + 1) * CHUNK),
  );
}

/**
 * Restauração: apaga todos os veículos (o resto vai em cascata) e grava os dados do backup,
 * com os mesmos ids, numa transação. Se alguma referência estiver quebrada, nada muda.
 */
export function replaceAllData(data: BackupData) {
  db.transaction((tx) => {
    tx.delete(vehicles).run();
    for (const rows of chunks(data.vehicles)) tx.insert(vehicles).values(rows).run();
    for (const rows of chunks(data.expenses)) tx.insert(expenses).values(rows).run();
    for (const rows of chunks(data.expenseItems)) tx.insert(expenseItems).values(rows).run();
    for (const rows of chunks(data.fuelings)) tx.insert(fuelings).values(rows).run();
    for (const rows of chunks(data.fuelingLines)) tx.insert(fuelingLines).values(rows).run();
    for (const rows of chunks(data.reminders)) tx.insert(reminders).values(rows).run();
  });
}
