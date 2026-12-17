import { addMonths, format, parseISO } from 'date-fns';

import type { Recurrence } from '@/db/schema';

const DATE_TIME = "yyyy-MM-dd'T'HH:mm";
/** Trava contra laço longo se a data da despesa estiver muito no passado. */
const MAX_OCCURRENCES = 1200;

export const recurrenceLabels: Record<Recurrence, string> = {
  mensal: 'Mensal',
  trimestral: 'Trimestral',
  anual: 'Anual',
};

const monthsByRecurrence: Record<Recurrence, number> = {
  mensal: 1,
  trimestral: 3,
  anual: 12,
};

/** Data da n-ésima repetição (n ≥ 1), sempre contada da original para o dia não "escorregar" (31 → 30). */
export function occurrenceDate(date: string, recurrence: Recurrence, n: number): string {
  return format(addMonths(parseISO(date), monthsByRecurrence[recurrence] * n), DATE_TIME);
}

/**
 * Datas das repetições que já venceram e ainda não foram lançadas: as depois de `after` (a última
 * já lançada, ou a data da original, o que for mais tarde) e até agora. Contar por data, e não por
 * quantidade de cópias, evita recriar uma cópia apagada e acompanha a edição da data da original.
 */
export function dueOccurrences(
  date: string,
  recurrence: Recurrence,
  after: string | null,
  now: Date,
): string[] {
  const limit = format(now, DATE_TIME);
  const start = after !== null && after > date ? after : date;
  const dates: string[] = [];
  for (let n = 1; n <= MAX_OCCURRENCES; n++) {
    const next = occurrenceDate(date, recurrence, n);
    if (next > limit) break;
    if (next > start) dates.push(next);
  }
  return dates;
}

/** "Repete todo mês, a partir de 16/12/2026" para o texto de apoio do formulário. */
export function recurrenceText(date: string, recurrence: Recurrence): string {
  const every = { mensal: 'todo mês', trimestral: 'a cada 3 meses', anual: 'todo ano' }[recurrence];
  return `Repete ${every}, a partir de ${format(parseISO(occurrenceDate(date, recurrence, 1)), 'dd/MM/yyyy')}`;
}
