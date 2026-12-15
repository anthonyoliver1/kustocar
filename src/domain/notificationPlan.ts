import { format, parseISO, setHours, setMinutes, subDays } from 'date-fns';

import type { Reminder } from '@/db/schema';

/** Avisos de cada vencimento: 7 dias e 1 dia antes. */
export const NOTIFY_DAYS_BEFORE = [7, 1] as const;

/** O iOS guarda no máximo 64 notificações locais agendadas; as mais próximas têm prioridade. */
export const MAX_SCHEDULED = 64;

export type NotificationReminder = Pick<Reminder, 'id' | 'title' | 'dueDate' | 'status'> & {
  vehicleName: string;
  remindersEnabled: boolean;
};

export type PlannedNotification = {
  identifier: string;
  reminderId: number;
  date: Date;
  title: string;
  body: string;
};

/** Chave guardada em reminders.notificationId; cada aviso usa a chave + "-7d" ou "-1d". */
export function notificationKey(reminderId: number): string {
  return `reminder-${reminderId}`;
}

/** "HH:mm" → horas e minutos. */
export function parseTime(time: string): { hours: number; minutes: number } {
  const [hours, minutes] = time.split(':').map(Number);
  return { hours, minutes };
}

/**
 * Avisos a agendar: lembretes em aberto, com data, de veículos com lembretes ligados,
 * no horário escolhido em Ajustes. Só entram avisos ainda no futuro.
 */
export function notificationPlan(
  reminders: readonly NotificationReminder[],
  time: string,
  now: Date,
): PlannedNotification[] {
  const { hours, minutes } = parseTime(time);
  const plan: PlannedNotification[] = [];

  for (const reminder of reminders) {
    if (reminder.status === 'pago' || !reminder.remindersEnabled || reminder.dueDate === null)
      continue;
    const due = parseISO(reminder.dueDate);
    for (const daysBefore of NOTIFY_DAYS_BEFORE) {
      const date = setMinutes(setHours(subDays(due, daysBefore), hours), minutes);
      if (date <= now) continue;
      plan.push({
        identifier: `${notificationKey(reminder.id)}-${daysBefore}d`,
        reminderId: reminder.id,
        date,
        title: `${reminder.title} · ${reminder.vehicleName}`,
        body: `${daysBefore === 1 ? 'Vence amanhã' : `Vence em ${daysBefore} dias`}, ${format(due, 'dd/MM/yyyy')}.`,
      });
    }
  }

  return plan.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, MAX_SCHEDULED);
}
