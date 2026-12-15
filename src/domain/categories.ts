import type { ExpenseCategory } from '@/db/schema';
import type { ColorToken } from '@/theme/tokens';

/** As 11 categorias aparecem em 6 grupos de cor nos gráficos. */
export const categoryGroups = [
  'fuel',
  'charge',
  'maintenance',
  'insurance',
  'taxes',
  'other',
] as const;
export type CategoryGroup = (typeof categoryGroups)[number];

const groupOf: Record<ExpenseCategory, CategoryGroup> = {
  combustivel: 'fuel',
  recarga: 'charge',
  manutencao: 'maintenance',
  seguro: 'insurance',
  ipva: 'taxes',
  licenciamento: 'taxes',
  pedagio: 'taxes',
  multa: 'other',
  estacionamento: 'other',
  lavagem: 'other',
  outros: 'other',
};

export const groupLabels: Record<CategoryGroup, string> = {
  fuel: 'Combustível',
  charge: 'Recarga',
  maintenance: 'Manutenção',
  insurance: 'Seguro',
  taxes: 'Impostos e pedágio',
  other: 'Outros',
};

export const groupColors: Record<CategoryGroup, ColorToken> = {
  fuel: 'catFuel',
  charge: 'catCharge',
  maintenance: 'catMaintenance',
  insurance: 'catInsurance',
  taxes: 'catTaxes',
  other: 'catOther',
};

export function categoryGroup(category: ExpenseCategory): CategoryGroup {
  return groupOf[category];
}

/** Total em centavos de cada grupo, na ordem de categoryGroups. */
export function totalsByGroup(
  expenses: readonly { category: ExpenseCategory; amountCents: number }[],
) {
  const totals: Record<CategoryGroup, number> = {
    fuel: 0,
    charge: 0,
    maintenance: 0,
    insurance: 0,
    taxes: 0,
    other: 0,
  };
  for (const expense of expenses) {
    totals[groupOf[expense.category]] += expense.amountCents;
  }
  return categoryGroups.map((group) => ({ group, cents: totals[group] }));
}
