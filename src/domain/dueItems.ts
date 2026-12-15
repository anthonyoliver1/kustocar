import type { Reminder } from '@/db/schema';

import { formatDueDate, formatKm } from './format';
import { daysUntil, openReminders, SOON_DAYS } from './reminders';

export type DueGroup = 'overdue' | 'soon' | 'later';

export const dueGroupOrder: readonly DueGroup[] = ['overdue', 'soon', 'later'];

export const dueGroupLabels: Record<DueGroup, string> = {
  overdue: 'Atrasado',
  soon: 'Próximos 60 dias',
  later: 'Mais adiante',
};

export type DueReminder = Pick<
  Reminder,
  | 'id'
  | 'vehicleId'
  | 'kind'
  | 'title'
  | 'dueDate'
  | 'dueOdometerKm'
  | 'amountCents'
  | 'installments'
  | 'status'
>;

/** Um card de Vencimentos: um lembrete, ou as parcelas de um IPVA parcelado juntas. */
export type DueItem<T extends DueReminder = DueReminder> = {
  key: string;
  vehicleId: number;
  title: string;
  /** Lembrete em que agem "Marcar como pago" e "Adiar"; no IPVA parcelado, a primeira parcela em aberto. */
  current: T;
  /** IPVA parcelado: todas as parcelas, em ordem de vencimento. */
  installments: T[] | null;
  amountCents: number | null;
  group: DueGroup;
};

/** Atrasado (data passou ou km atingido), vence em até 60 dias, ou mais adiante (inclui os só por km). */
export function dueGroupOf(
  reminder: Pick<Reminder, 'dueDate' | 'dueOdometerKm'>,
  odometerKm: number,
  today: Date,
): DueGroup {
  const days = reminder.dueDate === null ? null : daysUntil(reminder.dueDate, today);
  if (
    (days !== null && days < 0) ||
    (reminder.dueOdometerKm !== null && reminder.dueOdometerKm <= odometerKm)
  ) {
    return 'overdue';
  }
  if (days !== null && days <= SOON_DAYS) return 'soon';
  return 'later';
}

const INSTALLMENT_SEPARATOR = ' · parcela';

/** Parcelas do mesmo IPVA: mesmo veículo e mesmo título antes de " · parcela 1/3". */
function installmentKey(reminder: DueReminder): string | null {
  if (reminder.kind !== 'ipva' || (reminder.installments ?? 0) < 2) return null;
  const index = reminder.title.indexOf(INSTALLMENT_SEPARATOR);
  if (index < 0) return null;
  return `${reminder.vehicleId}|${reminder.title.slice(0, index)}`;
}

function byDue(a: DueReminder, b: DueReminder): number {
  if (a.dueDate !== null && b.dueDate !== null) return a.dueDate.localeCompare(b.dueDate);
  if (a.dueDate !== null) return -1;
  if (b.dueDate !== null) return 1;
  return (a.dueOdometerKm ?? 0) - (b.dueOdometerKm ?? 0);
}

/**
 * Cards de Vencimentos em ordem: atrasados, próximos 60 dias e mais adiante; dentro de cada grupo,
 * os com data do mais próximo ao mais distante e depois os só por km. Pagos não aparecem; um IPVA
 * parcelado aparece enquanto tiver parcela em aberto, no grupo dessa parcela.
 */
export function dueItems<T extends DueReminder>(
  reminders: readonly T[],
  odometerByVehicle: ReadonlyMap<number, number>,
  today: Date,
): DueItem<T>[] {
  const parcels = new Map<string, T[]>();
  const items: DueItem<T>[] = [];

  for (const reminder of reminders) {
    const key = installmentKey(reminder);
    if (key) {
      parcels.set(key, [...(parcels.get(key) ?? []), reminder]);
    } else if (reminder.status !== 'pago') {
      items.push({
        key: `r${reminder.id}`,
        vehicleId: reminder.vehicleId,
        title: reminder.title,
        current: reminder,
        installments: null,
        amountCents: reminder.amountCents,
        group: dueGroupOf(reminder, odometerByVehicle.get(reminder.vehicleId) ?? 0, today),
      });
    }
  }

  for (const [key, list] of parcels) {
    const sorted = [...list].sort(byDue);
    const current = openReminders(sorted)[0];
    if (!current) continue;
    const amounts = sorted.map((parcel) => parcel.amountCents);
    items.push({
      key: `ipva${key}`,
      vehicleId: current.vehicleId,
      title: `${current.title.slice(0, current.title.indexOf(INSTALLMENT_SEPARATOR))} · ${sorted.length} parcelas`,
      current,
      installments: sorted,
      amountCents: amounts.every((amount) => amount !== null)
        ? amounts.reduce((sum, amount) => sum + amount, 0)
        : null,
      group: dueGroupOf(current, odometerByVehicle.get(current.vehicleId) ?? 0, today),
    });
  }

  return items.sort(
    (a, b) =>
      dueGroupOrder.indexOf(a.group) - dueGroupOrder.indexOf(b.group) ||
      byDue(a.current, b.current),
  );
}

/** Janela de "Pagos recentemente" em Vencimentos. */
export const RECENT_PAID_DAYS = 90;

type PaidReminder = Pick<Reminder, 'id' | 'status' | 'paidAt' | 'dueDate'>;

/** Dia que conta para "Pagos recentemente": o do pagamento ou, nos pagos antes de existir paidAt, o do vencimento. */
function paidReference(reminder: PaidReminder): string | null {
  return reminder.paidAt ?? reminder.dueDate;
}

/**
 * "Pagos recentemente": pagos nos últimos 90 dias, do mais recente ao mais antigo. Os pagos antes
 * de existir paidAt usam a data de vencimento; os sem nenhuma das duas (só por km) ficam de fora.
 */
export function recentlyPaid<T extends PaidReminder>(reminders: readonly T[], today: Date): T[] {
  return reminders
    .filter((reminder) => {
      const reference = paidReference(reminder);
      return (
        reminder.status === 'pago' &&
        reference !== null &&
        daysUntil(reference, today) >= -RECENT_PAID_DAYS
      );
    })
    .sort((a, b) => paidReference(b)!.localeCompare(paidReference(a)!) || b.id - a.id);
}

/** Linha de apoio dos pagos: "pago em 12/11" ou, sem paidAt, "vencimento 12/11". */
export function paidWhenText(reminder: Pick<Reminder, 'paidAt' | 'dueDate'>, today: Date): string {
  if (reminder.paidAt) return `pago em ${formatDueDate(reminder.paidAt, today)}`;
  return reminder.dueDate ? `vencimento ${formatDueDate(reminder.dueDate, today)}` : 'pago';
}

/** Linha de apoio do card: "vence 15/01", "venceu 02/11", "passou 1.905 km", "1ª vence 20/01"... */
export function dueWhenText(item: DueItem, odometerKm: number, today: Date): string {
  const { current } = item;
  const kmLeft = current.dueOdometerKm === null ? null : current.dueOdometerKm - odometerKm;

  if (kmLeft !== null && kmLeft <= 0) {
    return kmLeft < 0
      ? `passou ${formatKm(-kmLeft)}`
      : `chegou aos ${formatKm(current.dueOdometerKm!)}`;
  }

  const prefix = item.installments ? `${item.installments.indexOf(current) + 1}ª ` : '';
  const km = current.dueOdometerKm === null ? null : `aos ${formatKm(current.dueOdometerKm)}`;
  if (current.dueDate !== null) {
    const verb = daysUntil(current.dueDate, today) < 0 ? 'venceu' : 'vence';
    const date = `${prefix}${verb} ${formatDueDate(current.dueDate, today)}`;
    return km ? `${date} ou ${km}` : date;
  }
  return km ? `${km} · faltam ${formatKm(kmLeft!)}` : 'sem data definida';
}

/** Texto do selo: "Atrasado", "Hoje", "1 dia", "55 dias" ou, só por km, "faltam 800 km". */
export function dueStatusText(item: DueItem, odometerKm: number, today: Date): string {
  if (item.group === 'overdue') return 'Atrasado';
  const { dueDate, dueOdometerKm } = item.current;
  if (dueDate !== null) {
    const days = daysUntil(dueDate, today);
    if (days === 0) return 'Hoje';
    return days === 1 ? '1 dia' : `${days} dias`;
  }
  return dueOdometerKm === null ? 'Sem data' : `faltam ${formatKm(dueOdometerKm - odometerKm)}`;
}
