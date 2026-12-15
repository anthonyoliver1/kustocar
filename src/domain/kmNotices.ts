import type { Reminder } from '@/db/schema';

import { formatKm } from './format';
import { notificationKey } from './notificationPlan';

/** O primeiro aviso por km chega quando faltam até tantos km; o segundo, no limite. */
export const NOTIFY_KM_BEFORE = 500;

export type KmReminder = Pick<Reminder, 'id' | 'title' | 'status' | 'dueOdometerKm'> & {
  /** Odômetro do veículo. */
  odometerKm: number;
  vehicleName: string;
  remindersEnabled: boolean;
};

export type KmNotice = { identifier: string; reminderId: number; title: string; body: string };

/**
 * Avisos por km depois de salvar algo que pode mudar o odômetro. Compara os lembretes do veículo
 * antes e depois e só avisa quando o odômetro cruza um ponto (perto do limite ou o limite). Assim o
 * aviso não se repete a cada registro, sem guardar nada. Se o registro passa pelos dois pontos, só
 * vale o do limite. Um lembrete criado nesse mesmo salvamento não avisa.
 */
export function kmNotices(before: readonly KmReminder[], after: readonly KmReminder[]): KmNotice[] {
  const previousKm = new Map(before.map((reminder) => [reminder.id, reminder.odometerKm]));

  return after.flatMap((reminder) => {
    const previous = previousKm.get(reminder.id);
    const { dueOdometerKm: due, odometerKm: current } = reminder;
    if (
      previous === undefined ||
      due === null ||
      reminder.status === 'pago' ||
      !reminder.remindersEnabled
    )
      return [];

    const crossed = (km: number) => previous < km && current >= km;
    const stage = crossed(due) ? 'due' : crossed(due - NOTIFY_KM_BEFORE) ? 'near' : null;
    if (!stage) return [];

    return [
      {
        identifier: `${notificationKey(reminder.id)}-km-${stage}`,
        reminderId: reminder.id,
        title: `${reminder.title} · ${reminder.vehicleName}`,
        body: kmNoticeText(due, current),
      },
    ];
  });
}

function kmNoticeText(due: number, current: number): string {
  if (current < due) return `Faltam ${formatKm(due - current)} para o limite de ${formatKm(due)}.`;
  if (current === due) return `Chegou ao limite de ${formatKm(due)}.`;
  return `Passou ${formatKm(current - due)} do limite de ${formatKm(due)}.`;
}
