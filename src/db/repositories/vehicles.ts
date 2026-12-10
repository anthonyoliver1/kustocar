import { asc, eq, max } from 'drizzle-orm';

import type { ReminderDraft, vehicleReminderChanges } from '@/domain/reminders';

import { db } from '../client';
import { expenses, reminders, vehicles, type NewVehicle } from '../schema';

export function vehiclesQuery() {
  return db.select().from(vehicles).orderBy(asc(vehicles.createdAt), asc(vehicles.id));
}

export function vehicleQuery(id: number) {
  return db.select().from(vehicles).where(eq(vehicles.id, id));
}

/** Cria o veículo e seus lembretes automáticos numa única transação. */
export function createVehicle(data: NewVehicle, drafts: ReminderDraft[] = []): number {
  return db.transaction((tx) => {
    const { id } = tx.insert(vehicles).values(data).returning({ id: vehicles.id }).get();
    if (drafts.length > 0) {
      tx.insert(reminders)
        .values(drafts.map((draft) => ({ ...draft, vehicleId: id })))
        .run();
    }
    return id;
  });
}

/** Atualiza o veículo e aplica as mudanças nos vencimentos (datas da edição) numa única transação. */
export function updateVehicle(
  id: number,
  data: Partial<NewVehicle>,
  changes: ReturnType<typeof vehicleReminderChanges> = { updates: [], creates: [] },
) {
  db.transaction((tx) => {
    tx.update(vehicles).set(data).where(eq(vehicles.id, id)).run();
    for (const { id: reminderId, dueDate, title } of changes.updates) {
      tx.update(reminders).set({ dueDate, title }).where(eq(reminders.id, reminderId)).run();
    }
    if (changes.creates.length > 0) {
      tx.insert(reminders)
        .values(changes.creates.map((draft) => ({ ...draft, vehicleId: id })))
        .run();
    }
  });
}

/** Maior odômetro já registrado nas despesas do veículo (null se nenhuma tem odômetro). */
export function maxRecordedOdometer(vehicleId: number): number | null {
  const row = db
    .select({ km: max(expenses.odometerKm) })
    .from(expenses)
    .where(eq(expenses.vehicleId, vehicleId))
    .get();
  return row?.km ?? null;
}

/**
 * Remove o veículo. As chaves estrangeiras apagam em cascata as despesas (com itens e
 * abastecimentos) e os vencimentos; depois, a sincronização cancela as notificações deles.
 */
export function deleteVehicle(id: number) {
  db.delete(vehicles).where(eq(vehicles.id, id)).run();
}
