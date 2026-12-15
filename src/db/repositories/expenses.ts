import { and, desc, eq, lt, max, ne } from 'drizzle-orm';

import type { ReminderDraft } from '@/domain/reminders';

import { db } from '../client';
import { expenseItems, expenses, reminders, vehicles, type NewExpense } from '../schema';

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type NewExpenseItem = { description: string; amountCents: number };

export function expensesQuery(vehicleId: number) {
  return db
    .select()
    .from(expenses)
    .where(eq(expenses.vehicleId, vehicleId))
    .orderBy(desc(expenses.date), desc(expenses.id));
}

export function allExpensesQuery() {
  return db.select().from(expenses).orderBy(desc(expenses.date), desc(expenses.id));
}

export function expenseQuery(id: number) {
  return db.select().from(expenses).where(eq(expenses.id, id));
}

export function expenseItemsQuery(expenseId: number) {
  return db.select().from(expenseItems).where(eq(expenseItems.expenseId, expenseId));
}

/** Cria a despesa, seus itens e, se pedido, o lembrete da próxima, numa única transação. */
export function createExpense(
  data: NewExpense,
  items: NewExpenseItem[] = [],
  nextReminder: ReminderDraft | null = null,
): number {
  return db.transaction((tx) => {
    const id = insertExpense(tx, data, items);
    if (nextReminder) {
      tx.insert(reminders)
        .values({ ...nextReminder, vehicleId: data.vehicleId, expenseId: id })
        .run();
    }
    return id;
  });
}

/** Atualiza a despesa e troca os itens; se pedido, cria o lembrete da próxima ligado a ela. */
export function updateExpense(
  id: number,
  data: NewExpense,
  items: NewExpenseItem[] = [],
  nextReminder: ReminderDraft | null = null,
) {
  db.transaction((tx) => {
    const previousKm = expenseOdometer(tx, id);
    if (nextReminder) {
      tx.insert(reminders)
        .values({ ...nextReminder, vehicleId: data.vehicleId, expenseId: id })
        .run();
    }
    tx.update(expenses).set(data).where(eq(expenses.id, id)).run();
    tx.delete(expenseItems).where(eq(expenseItems.expenseId, id)).run();
    if (items.length > 0) {
      tx.insert(expenseItems)
        .values(items.map((item) => ({ ...item, expenseId: id })))
        .run();
    }
    if (data.odometerKm != null) {
      raiseVehicleOdometer(tx, data.vehicleId, data.odometerKm);
    }
    lowerVehicleOdometerAfterEdit(tx, data.vehicleId, previousKm);
  });
}

/** Lembrete criado por "Lembrar da próxima" nesta despesa. */
export function expenseReminderQuery(expenseId: number) {
  return db.select().from(reminders).where(eq(reminders.expenseId, expenseId));
}

export function deleteExpense(id: number) {
  db.delete(expenses).where(eq(expenses.id, id)).run();
}

/** Insere a despesa e seus itens dentro de uma transação. Também usado pelo abastecimento. */
export function insertExpense(tx: Tx, data: NewExpense, items: NewExpenseItem[]): number {
  const { id } = tx.insert(expenses).values(data).returning({ id: expenses.id }).get();
  if (items.length > 0) {
    tx.insert(expenseItems)
      .values(items.map((item) => ({ ...item, expenseId: id })))
      .run();
  }
  if (data.odometerKm != null) {
    raiseVehicleOdometer(tx, data.vehicleId, data.odometerKm);
  }
  return id;
}

/** O odômetro do veículo só avança: nunca é trocado por um valor menor. */
export function raiseVehicleOdometer(tx: Tx, vehicleId: number, odometerKm: number) {
  tx.update(vehicles)
    .set({ odometerKm })
    .where(and(eq(vehicles.id, vehicleId), lt(vehicles.odometerKm, odometerKm)))
    .run();
}

/** Odômetro gravado na despesa (null se ela não tem ou não existe). */
export function expenseOdometer(tx: Tx, expenseId: number): number | null {
  return (
    tx.select({ km: expenses.odometerKm }).from(expenses).where(eq(expenses.id, expenseId)).get()
      ?.km ?? null
  );
}

/**
 * Correção de odômetro na edição: se o veículo estava no valor antigo da despesa (foi ela que o
 * subiu) e o maior odômetro registrado agora é menor, o veículo volta para esse maior registro.
 * Sem isso, um km digitado errado ficaria para sempre no veículo.
 */
export function lowerVehicleOdometerAfterEdit(
  tx: Tx,
  vehicleId: number,
  previousKm: number | null,
) {
  if (previousKm === null) return;
  const highest = tx
    .select({ km: max(expenses.odometerKm) })
    .from(expenses)
    .where(eq(expenses.vehicleId, vehicleId))
    .get()?.km;
  if (highest == null || highest >= previousKm) return;
  tx.update(vehicles)
    .set({ odometerKm: highest })
    .where(and(eq(vehicles.id, vehicleId), eq(vehicles.odometerKm, previousKm)))
    .run();
}

/**
 * Maior odômetro das outras despesas do veículo com data anterior à informada: o "último registro"
 * contra o qual a edição de uma despesa valida o odômetro (null se nenhuma tem odômetro).
 */
export function odometerBefore(
  vehicleId: number,
  date: string,
  excludeExpenseId: number,
): number | null {
  return (
    db
      .select({ km: max(expenses.odometerKm) })
      .from(expenses)
      .where(
        and(
          eq(expenses.vehicleId, vehicleId),
          lt(expenses.date, date),
          ne(expenses.id, excludeExpenseId),
        ),
      )
      .get()?.km ?? null
  );
}
