import { format } from 'date-fns';
import { and, desc, eq, isNotNull, lt, max, ne } from 'drizzle-orm';

import { dueOccurrences } from '@/domain/recurrence';
import type { ReminderDraft } from '@/domain/reminders';

import { db } from '../client';
import {
  expenseItems,
  expenses,
  reminders,
  vehicles,
  type Expense,
  type NewExpense,
} from '../schema';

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
    const previous = tx
      .select({ recurrence: expenses.recurrence, until: expenses.recurrenceGeneratedUntil })
      .from(expenses)
      .where(eq(expenses.id, id))
      .get();
    // Ligar a recorrência numa despesa que não era recorrente só vale daqui para a frente: não
    // lança de uma vez os meses que passaram desde a data dela.
    const resumedFrom =
      data.recurrence && previous && !previous.recurrence
        ? format(new Date(), "yyyy-MM-dd'T'HH:mm")
        : undefined;
    tx.update(expenses)
      .set(resumedFrom ? { ...data, recurrenceGeneratedUntil: resumedFrom } : data)
      .where(eq(expenses.id, id))
      .run();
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

/**
 * Gera as repetições vencidas das despesas recorrentes: cada uma vira uma despesa comum, ligada à
 * original, sem odômetro nem comprovante (que são do dia da original). Roda ao abrir o app e é
 * segura de repetir: parte do marcador de data da original (`recurrenceGeneratedUntil`), não de
 * uma contagem de cópias. Devolve quantas criou.
 */
export function generateRecurringExpenses(now: Date = new Date()): number {
  return db.transaction((tx) => {
    const sources = tx.select().from(expenses).where(isNotNull(expenses.recurrence)).all();
    let created = 0;
    for (const source of sources) {
      const dates = dueOccurrences(
        source.date,
        source.recurrence!,
        lastGeneratedDate(tx, source),
        now,
      );
      if (dates.length === 0) continue;
      const items = tx
        .select()
        .from(expenseItems)
        .where(eq(expenseItems.expenseId, source.id))
        .all();
      for (const date of dates) {
        insertExpense(
          tx,
          {
            vehicleId: source.vehicleId,
            category: source.category,
            description: source.description,
            amountCents: source.amountCents,
            date,
            place: source.place,
            paymentMethod: source.paymentMethod,
            notes: source.notes,
            recurringFromId: source.id,
          },
          items.map(({ description, amountCents }) => ({ description, amountCents })),
        );
        created++;
      }
      tx.update(expenses)
        .set({ recurrenceGeneratedUntil: dates[dates.length - 1] })
        .where(eq(expenses.id, source.id))
        .run();
    }
    return created;
  });
}

/** Última repetição lançada: o marcador da original ou, nas anteriores a ele, a cópia mais recente. */
function lastGeneratedDate(tx: Tx, source: Expense): string | null {
  if (source.recurrenceGeneratedUntil) return source.recurrenceGeneratedUntil;
  return (
    tx
      .select({ date: max(expenses.date) })
      .from(expenses)
      .where(eq(expenses.recurringFromId, source.id))
      .get()?.date ?? null
  );
}
