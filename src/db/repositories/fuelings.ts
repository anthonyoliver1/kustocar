import { asc, desc, eq } from 'drizzle-orm';

import { db } from '../client';
import { expenses, fuelingLines, fuelings, type EnergyType, type NewExpense } from '../schema';

import {
  expenseOdometer,
  insertExpense,
  lowerVehicleOdometerAfterEdit,
  raiseVehicleOdometer,
} from './expenses';

export type NewFuelingLine = { fuelType: EnergyType; quantity: number; pricePerUnitMilli: number };

export type NewFueling = {
  expense: Omit<NewExpense, 'category'>;
  /** Abastecimento (combustivel) ou recarga (recarga). */
  category: 'combustivel' | 'recarga';
  fullTank: boolean;
  discountCents: number;
  lines: NewFuelingLine[];
  /** Onde foi abastecido; null sem localização. */
  location: { latitude: number; longitude: number } | null;
};

export function fuelingByExpenseQuery(expenseId: number) {
  return db.select().from(fuelings).where(eq(fuelings.expenseId, expenseId));
}

export function fuelingLinesQuery(fuelingId: number) {
  return db.select().from(fuelingLines).where(eq(fuelingLines.fuelingId, fuelingId));
}

/** Abastecimentos e recargas de todos os veículos com dados da despesa, em ordem cronológica. */
export function fuelingHistoryQuery() {
  return db
    .select({
      fuelingId: fuelings.id,
      expenseId: expenses.id,
      vehicleId: expenses.vehicleId,
      category: expenses.category,
      date: expenses.date,
      odometerKm: expenses.odometerKm,
      amountCents: expenses.amountCents,
      fullTank: fuelings.fullTank,
      discountCents: fuelings.discountCents,
    })
    .from(fuelings)
    .innerJoin(expenses, eq(fuelings.expenseId, expenses.id))
    .orderBy(asc(expenses.date), asc(expenses.id));
}

/** Cada linha de abastecimento do veículo com a data e o local, para o histórico de preços. */
export function fuelPriceHistoryQuery(vehicleId: number) {
  return db
    .select({
      id: fuelingLines.id,
      fuelType: fuelingLines.fuelType,
      pricePerUnitMilli: fuelingLines.pricePerUnitMilli,
      date: expenses.date,
      place: expenses.place,
    })
    .from(fuelingLines)
    .innerJoin(fuelings, eq(fuelingLines.fuelingId, fuelings.id))
    .innerJoin(expenses, eq(fuelings.expenseId, expenses.id))
    .where(eq(expenses.vehicleId, vehicleId))
    .orderBy(desc(expenses.date), desc(fuelingLines.id));
}

/** Linhas de combustível de todos os abastecimentos. */
export function fuelingHistoryLinesQuery() {
  return db.select().from(fuelingLines);
}

/** Cria a despesa (combustível ou recarga), o abastecimento e suas linhas numa única transação. */
export function createFueling({
  expense,
  category,
  fullTank,
  discountCents,
  lines,
  location,
}: NewFueling): number {
  return db.transaction((tx) => {
    const expenseId = insertExpense(tx, { ...expense, category }, []);
    const { id } = tx
      .insert(fuelings)
      .values({
        expenseId,
        fullTank,
        discountCents,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      })
      .returning({ id: fuelings.id })
      .get();
    tx.insert(fuelingLines)
      .values(lines.map((line) => ({ ...line, fuelingId: id })))
      .run();
    return expenseId;
  });
}

/** Atualiza a despesa, o abastecimento e troca as linhas, numa única transação. */
export function updateFueling(
  expenseId: number,
  { expense, category, fullTank, discountCents, lines, location }: NewFueling,
) {
  db.transaction((tx) => {
    const previousKm = expenseOdometer(tx, expenseId);
    tx.update(expenses)
      .set({ ...expense, category })
      .where(eq(expenses.id, expenseId))
      .run();
    const fueling = tx
      .update(fuelings)
      .set({
        fullTank,
        discountCents,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
      })
      .where(eq(fuelings.expenseId, expenseId))
      .returning({ id: fuelings.id })
      .get();
    if (!fueling) throw new Error(`Abastecimento da despesa ${expenseId} não encontrado.`);
    tx.delete(fuelingLines).where(eq(fuelingLines.fuelingId, fueling.id)).run();
    tx.insert(fuelingLines)
      .values(lines.map((line) => ({ ...line, fuelingId: fueling.id })))
      .run();
    if (expense.odometerKm != null) {
      raiseVehicleOdometer(tx, expense.vehicleId, expense.odometerKm);
    }
    lowerVehicleOdometerAfterEdit(tx, expense.vehicleId, previousKm);
  });
}
