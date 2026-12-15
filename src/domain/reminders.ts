import { addMonths, differenceInCalendarDays, format, parseISO } from 'date-fns';

import type {
  ExpenseCategory,
  IpvaPayment,
  NewReminder,
  Reminder,
  ReminderKind,
} from '@/db/schema';

import { formatKm } from './format';

/** Lembretes ainda abertos (pendentes ou adiados). */
export function openReminders<T extends Pick<Reminder, 'status'>>(reminders: readonly T[]): T[] {
  return reminders.filter((reminder) => reminder.status !== 'pago');
}

/** Próximos vencimentos: abertos com data, do mais próximo ao mais distante; depois os só por km. */
export function upcomingReminders<T extends Pick<Reminder, 'status' | 'dueDate' | 'dueOdometerKm'>>(
  reminders: readonly T[],
  limit: number,
): T[] {
  const open = openReminders(reminders);
  const dated = open
    .filter((reminder) => reminder.dueDate !== null)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const byKm = open
    .filter((reminder) => reminder.dueDate === null && reminder.dueOdometerKm !== null)
    .sort((a, b) => a.dueOdometerKm! - b.dueOdometerKm!);
  return [...dated, ...byKm].slice(0, limit);
}

/** Dias até a data de vencimento ('yyyy-MM-dd'); negativo quando já passou. */
export function daysUntil(dueDate: string, today: Date): number {
  return differenceInCalendarDays(parseISO(dueDate), today);
}

export type VehicleStatus =
  | { kind: 'overdue'; title: string }
  | { kind: 'soon'; title: string; days: number }
  | { kind: 'ok' };

/** Janela dos "Próximos 60 dias" em Vencimentos. */
export const SOON_DAYS = 60;

/** Selo do veículo: algo atrasado, algo vencendo em até 60 dias, ou em dia. */
export function vehicleStatus(
  reminders: readonly Pick<Reminder, 'status' | 'dueDate' | 'dueOdometerKm' | 'title'>[],
  odometerKm: number,
  today: Date,
): VehicleStatus {
  const open = openReminders(reminders);
  const overdue = open.find(
    (reminder) =>
      (reminder.dueDate !== null && daysUntil(reminder.dueDate, today) < 0) ||
      (reminder.dueOdometerKm !== null && reminder.dueOdometerKm <= odometerKm),
  );
  if (overdue) return { kind: 'overdue', title: overdue.title };

  const next = upcomingReminders(open, 1)[0];
  if (next?.dueDate) {
    const days = daysUntil(next.dueDate, today);
    if (days <= SOON_DAYS) return { kind: 'soon', title: next.title, days };
  }
  return { kind: 'ok' };
}

const NEXT_MONTHS = 12;
/** Intervalo sugerido para o próximo lembrete por km. */
export const NEXT_KM = 10_000;
const IPVA_INSTALLMENTS = 3;

/** Lembrete ainda sem veículo: o repositório preenche o vehicleId ao gravar. */
export type ReminderDraft = Omit<NewReminder, 'vehicleId'>;

const kindByCategory: Partial<Record<ExpenseCategory, ReminderKind>> = {
  manutencao: 'revisao',
  seguro: 'seguro',
  ipva: 'ipva',
  licenciamento: 'licenciamento',
};

/** Como "Lembrar da próxima" vence: numa data, depois de tantos km, ou o que vier primeiro. */
export const remindModes = ['date', 'km', 'both'] as const;
export type RemindMode = (typeof remindModes)[number];

/** Sugestão até a pessoa escolher: manutenção depende do uso; as demais, da data. */
export function defaultRemindMode(category: ExpenseCategory): RemindMode {
  return category === 'manutencao' ? 'both' : 'date';
}

/** Data sugerida para o próximo lembrete ('yyyy-MM-dd'): 12 meses depois da despesa. */
export function defaultNextDate(expenseDate: string): string {
  return format(addMonths(parseISO(expenseDate), NEXT_MONTHS), 'yyyy-MM-dd');
}

/** Escolha de "Lembrar da próxima"; null = não vence por esse critério. */
export type NextReminderChoice = { dueDate: string | null; kmAhead: number | null };

/** Escolha da pessoa, com as sugestões no que ela não mudou (modo e data em null). */
export function nextReminderChoice(input: {
  category: ExpenseCategory;
  /** Data da despesa. */
  date: string;
  remindBy: RemindMode | null;
  remindDate: string | null;
  remindKm: number | null;
}): NextReminderChoice {
  const mode = input.remindBy ?? defaultRemindMode(input.category);
  return {
    dueDate: mode === 'km' ? null : (input.remindDate ?? defaultNextDate(input.date)),
    kmAhead: mode === 'date' ? null : input.remindKm,
  };
}

/** Vencimento da escolha: os km contam a partir de `baseKm`. */
export function nextReminderDue({ dueDate, kmAhead }: NextReminderChoice, baseKm: number) {
  return { dueDate, dueOdometerKm: kmAhead === null ? null : baseKm + kmAhead };
}

/**
 * "Lembrar da próxima": mesmo assunto da despesa, quando a pessoa escolheu. Os km contam a partir do
 * odômetro da despesa; sem ele, do odômetro do veículo.
 */
export function nextReminderFor(
  expense: { category: ExpenseCategory; description: string; odometerKm: number | null },
  choice: NextReminderChoice,
  vehicleOdometerKm: number,
): ReminderDraft {
  return {
    kind: kindByCategory[expense.category] ?? 'outro',
    title: expense.description,
    ...nextReminderDue(choice, expense.odometerKm ?? vehicleOdometerKm),
  };
}

/**
 * Lembretes automáticos do cadastro de veículo: seguro no fim da apólice e IPVA/licenciamento
 * nas datas informadas. IPVA parcelado vira 3 parcelas mensais a partir da data informada.
 */
export function vehicleReminders(input: {
  ipvaPayment: IpvaPayment;
  ipvaDueDate: string | null;
  licensingDueDate: string | null;
  policyEndDate: string | null;
}): ReminderDraft[] {
  const list: ReminderDraft[] = [];

  if (input.ipvaDueDate) {
    const first = parseISO(input.ipvaDueDate);
    const year = first.getFullYear();
    if (input.ipvaPayment === 'parcelado') {
      for (let i = 0; i < IPVA_INSTALLMENTS; i++) {
        list.push({
          kind: 'ipva',
          title: `IPVA ${year} · parcela ${i + 1}/${IPVA_INSTALLMENTS}`,
          dueDate: format(addMonths(first, i), 'yyyy-MM-dd'),
          installments: IPVA_INSTALLMENTS,
        });
      }
    } else {
      list.push({ kind: 'ipva', title: `IPVA ${year}`, dueDate: input.ipvaDueDate });
    }
  }
  if (input.licensingDueDate) {
    const year = parseISO(input.licensingDueDate).getFullYear();
    list.push({
      kind: 'licenciamento',
      title: `Licenciamento ${year}`,
      dueDate: input.licensingDueDate,
    });
  }
  if (input.policyEndDate) {
    list.push({ kind: 'seguro', title: 'Renovação do seguro', dueDate: input.policyEndDate });
  }
  return list;
}

/** "Aos 58.102 km ou em 18/11/2027, o que vier primeiro", "Em 18/11/2027" ou "Aos 58.102 km". */
export function reminderDueText(reminder: Pick<Reminder, 'dueDate' | 'dueOdometerKm'>): string {
  const date = reminder.dueDate ? format(parseISO(reminder.dueDate), 'dd/MM/yyyy') : null;
  const km = reminder.dueOdometerKm === null ? null : formatKm(reminder.dueOdometerKm);
  if (date && km) return `Aos ${km} ou em ${date}, o que vier primeiro`;
  if (date) return `Em ${date}`;
  if (km) return `Aos ${km}`;
  return 'Sem data definida';
}

type EditableReminder = Pick<
  Reminder,
  'id' | 'kind' | 'title' | 'dueDate' | 'installments' | 'status'
>;

/** Datas da edição do veículo; null = campo vazio. */
export type VehicleDueDates = {
  ipvaDueDate: string | null;
  licensingDueDate: string | null;
  policyEndDate: string | null;
};

const PARCEL_SEPARATOR = ' · parcela';

/** O vencimento em aberto com data mais próxima daquele tipo (no IPVA parcelado, a próxima parcela). */
function nextOpen<T extends EditableReminder>(
  reminders: readonly T[],
  kind: ReminderKind,
): T | null {
  return (
    openReminders(reminders)
      .filter((reminder) => reminder.kind === kind && reminder.dueDate !== null)
      .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))[0] ?? null
  );
}

/** Valores iniciais dos campos de IPVA e licenciamento na edição: a data do vencimento em aberto. */
export function openDueDates(reminders: readonly EditableReminder[]) {
  return {
    ipvaDueDate: nextOpen(reminders, 'ipva')?.dueDate ?? null,
    licensingDueDate: nextOpen(reminders, 'licenciamento')?.dueDate ?? null,
  };
}

/** "IPVA 2026" → "IPVA 2027" quando a data muda de ano; títulos escritos à mão ficam como estão. */
function retitle(title: string, dueDate: string): string {
  return title.replace(
    /^(IPVA|Licenciamento) \d{4}$/,
    (_match, prefix: string) => `${prefix} ${dueDate.slice(0, 4)}`,
  );
}

/**
 * O que a edição do veículo faz com os vencimentos: só age no campo cuja data mudou.
 * Com vencimento em aberto, atualiza a data dele (no IPVA parcelado, move a próxima parcela e as
 * seguintes, um mês entre elas; as pagas não mudam). Sem vencimento em aberto, cria como no
 * cadastro. Campo esvaziado não apaga nada.
 */
export function vehicleReminderChanges(input: {
  reminders: readonly EditableReminder[];
  initial: VehicleDueDates;
  next: VehicleDueDates;
  ipvaPayment: IpvaPayment;
}): { updates: { id: number; dueDate: string; title: string }[]; creates: ReminderDraft[] } {
  const { reminders, initial, next, ipvaPayment } = input;
  const updates: { id: number; dueDate: string; title: string }[] = [];
  const creates: ReminderDraft[] = [];
  const changed = (key: keyof VehicleDueDates) => next[key] !== null && next[key] !== initial[key];

  const single = (kind: ReminderKind, dueDate: string, draft: ReminderDraft[]) => {
    const current = nextOpen(reminders, kind);
    if (current) updates.push({ id: current.id, dueDate, title: retitle(current.title, dueDate) });
    else creates.push(...draft);
  };

  if (changed('ipvaDueDate')) {
    const dueDate = next.ipvaDueDate!;
    const current = nextOpen(reminders, 'ipva');
    const parcelIndex = current?.title.indexOf(PARCEL_SEPARATOR) ?? -1;
    if (current && (current.installments ?? 0) >= 2 && parcelIndex >= 0) {
      const prefix = current.title.slice(0, parcelIndex);
      openReminders(reminders)
        .filter(
          (reminder) =>
            reminder.kind === 'ipva' && reminder.title.startsWith(`${prefix}${PARCEL_SEPARATOR}`),
        )
        .filter((reminder) => reminder.dueDate !== null && reminder.dueDate >= current.dueDate!)
        .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
        .forEach((reminder, index) =>
          updates.push({
            id: reminder.id,
            dueDate: format(addMonths(parseISO(dueDate), index), 'yyyy-MM-dd'),
            title: reminder.title,
          }),
        );
    } else {
      single(
        'ipva',
        dueDate,
        vehicleReminders({
          ipvaPayment,
          ipvaDueDate: dueDate,
          licensingDueDate: null,
          policyEndDate: null,
        }),
      );
    }
  }
  if (changed('licensingDueDate')) {
    const dueDate = next.licensingDueDate!;
    single(
      'licenciamento',
      dueDate,
      vehicleReminders({
        ipvaPayment,
        ipvaDueDate: null,
        licensingDueDate: dueDate,
        policyEndDate: null,
      }),
    );
  }
  if (changed('policyEndDate')) {
    const dueDate = next.policyEndDate!;
    single(
      'seguro',
      dueDate,
      vehicleReminders({
        ipvaPayment,
        ipvaDueDate: null,
        licensingDueDate: null,
        policyEndDate: dueDate,
      }),
    );
  }
  return { updates, creates };
}
