import { format } from 'date-fns';
import { z } from 'zod';

import {
  expenseCategories,
  recurrences,
  type Expense,
  type ExpenseItem,
  type Vehicle,
} from '@/db/schema';
import { formatInputKm, formatInputMoney } from '@/domain/format';
import { parseCents } from '@/domain/input';
import { compatibleCategory } from '@/domain/powertrain';
import { defaultRemindMode, NEXT_KM, nextReminderChoice, remindModes } from '@/domain/reminders';

import { optionalInteger, optionalText } from './fields';

/** Item da despesa como digitado: descrição e valor em reais ("45,90"). */
const itemInput = z.object({
  description: z.string(),
  amount: z.string(),
});
export type ExpenseItemInput = z.infer<typeof itemInput>;

export const expenseFormSchema = z
  .object({
    vehicleId: z.number().int(),
    /** Valor digitado; com itens, é trocado pela soma deles. */
    amountCents: z.number().int(),
    category: z.enum(expenseCategories),
    description: z.string().trim().min(1, 'Informe a descrição.'),
    /** "yyyy-MM-dd'T'HH:mm" */
    date: z.string(),
    odometerKm: optionalInteger,
    place: optionalText,
    remindNext: z.boolean(),
    /** Lembrar por data, km ou os dois; null = sugestão da categoria. */
    remindBy: z.enum(remindModes).nullable(),
    /** 'yyyy-MM-dd'; null = sugestão, 12 meses depois da despesa. */
    remindDate: z.string().nullable(),
    /** Daqui a quantos km. */
    remindKm: optionalInteger,
    /** Despesa recorrente: a frequência; null = avulsa. */
    recurrence: z.enum(recurrences).nullable(),
    receiptUri: z.string().nullable(),
    items: z.array(itemInput),
  })
  .superRefine(
    (values, ctx) => {
      if (values.items.length === 0 && values.amountCents <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['amountCents'],
          message: 'Informe o valor.',
        });
      }
      values.items.forEach((item, index) => {
        if (item.description.trim() === '') {
          ctx.addIssue({
            code: 'custom',
            path: ['items', index, 'description'],
            message: 'Informe o item.',
          });
        }
        if ((parseCents(item.amount) ?? 0) <= 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['items', index, 'amount'],
            message: 'Informe o valor.',
          });
        }
      });
      if (values.remindNext) {
        const { dueDate } = nextReminderChoice(values);
        if (dueDate !== null && dueDate <= values.date.slice(0, 10)) {
          ctx.addIssue({
            code: 'custom',
            path: ['remindDate'],
            message: 'Escolha uma data depois da despesa.',
          });
        }
        const mode = values.remindBy ?? defaultRemindMode(values.category);
        if (mode !== 'date' && (values.remindKm ?? 0) <= 0) {
          ctx.addIssue({ code: 'custom', path: ['remindKm'], message: 'Informe os km.' });
        }
      }
    },
    // Roda mesmo com erro em outros campos, para os erros dos itens aparecerem junto.
    { when: (payload) => typeof payload.value === 'object' && payload.value !== null },
  )
  .transform(({ items, remindNext, remindBy, remindDate, remindKm, ...values }) => {
    const parsed = items.map((item) => ({
      description: item.description.trim(),
      amountCents: parseCents(item.amount) ?? 0,
    }));
    return {
      ...values,
      /** Escolha de "Lembrar da próxima"; null com a opção desligada. */
      nextReminder: remindNext
        ? nextReminderChoice({ ...values, remindBy, remindDate, remindKm })
        : null,
      items: parsed,
      // Com itens, o total da despesa é a soma deles.
      amountCents: parsed.length > 0 ? itemsTotalCents(parsed) : values.amountCents,
    };
  });

/** Soma dos itens em centavos. */
export function itemsTotalCents(items: readonly { amountCents: number }[]): number {
  return items.reduce((sum, item) => sum + item.amountCents, 0);
}

/** Soma dos itens como digitados; os que ainda não têm valor válido contam zero. */
export function typedItemsTotalCents(items: readonly ExpenseItemInput[]): number {
  return itemsTotalCents(items.map((item) => ({ amountCents: parseCents(item.amount) ?? 0 })));
}

export function emptyExpenseItem(): ExpenseItemInput {
  return { description: '', amount: '' };
}

export type ExpenseFormInput = z.input<typeof expenseFormSchema>;
export type ExpenseFormOutput = z.output<typeof expenseFormSchema>;

/** "Lembrar da próxima" desligado, com as sugestões prontas para quando a pessoa ligar. */
const reminderOff = {
  remindNext: false,
  remindBy: null,
  remindDate: null,
  remindKm: formatInputKm(NEXT_KM),
} satisfies Partial<ExpenseFormInput>;

export function emptyExpenseForm(vehicleId: number): ExpenseFormInput {
  return {
    vehicleId,
    amountCents: 0,
    category: 'manutencao',
    description: '',
    date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    odometerKm: '',
    place: '',
    ...reminderOff,
    recurrence: null,
    receiptUri: null,
    items: [],
  };
}

/** Valores do formulário a partir de uma despesa salva (modo edição). */
export function expenseToFormValues(
  expense: Expense,
  items: readonly ExpenseItem[] = [],
): ExpenseFormInput {
  return {
    vehicleId: expense.vehicleId,
    amountCents: expense.amountCents,
    category: expense.category,
    description: expense.description,
    date: expense.date,
    odometerKm: expense.odometerKm === null ? '' : formatInputKm(expense.odometerKm),
    place: expense.place ?? '',
    ...reminderOff,
    recurrence: expense.recurrence,
    receiptUri: expense.receiptUri,
    items: items.map((item) => ({
      description: item.description,
      amount: formatInputMoney(item.amountCents / 100),
    })),
  };
}

/**
 * "Duplicar" uma despesa comum: abre o formulário de nova despesa com os dados da original, no
 * veículo e na data informados. Fica sem odômetro, que é do dia da original e do veículo dela.
 */
export function duplicateExpenseValues(
  expense: Expense,
  items: readonly ExpenseItem[],
  vehicle: Pick<Vehicle, 'id' | 'powertrain'>,
  date: string,
): ExpenseFormInput {
  return {
    ...expenseToFormValues(expense, items),
    vehicleId: vehicle.id,
    category: compatibleCategory(expense.category, vehicle.powertrain),
    date,
    odometerKm: '',
    // A cópia é avulsa: recorrente só se a pessoa ligar de novo.
    recurrence: null,
  };
}
