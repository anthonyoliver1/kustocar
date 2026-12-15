import { format, parseISO } from 'date-fns';

import type { Expense, FuelingLine, Vehicle } from '@/db/schema';

import type { BackupData } from './backup';
import { categoryLabels, fuelLabels, paymentLabels, vehicleName } from './labels';

export type CsvExpense = Pick<
  Expense,
  | 'vehicleId'
  | 'date'
  | 'category'
  | 'description'
  | 'amountCents'
  | 'odometerKm'
  | 'place'
  | 'paymentMethod'
  | 'notes'
> & {
  fueling: {
    fullTank: boolean;
    discountCents: number;
    lines: Pick<FuelingLine, 'fuelType' | 'quantity' | 'pricePerUnitMilli'>[];
  } | null;
};

const HEADER = [
  'Data',
  'Veículo',
  'Placa',
  'Categoria',
  'Descrição',
  'Valor (R$)',
  'Odômetro (km)',
  'Local',
  'Pagamento',
  'Combustível ou energia',
  'Quantidade (L, m³ ou kWh)',
  'Preço por unidade (R$)',
  'Tanque cheio ou carga completa',
  'Desconto (R$)',
  'Observações',
];

/** Número com vírgula decimal e sem separador de milhar, como o Excel em pt-BR lê. */
function decimal(value: number, fractionDigits: number): string {
  return value.toFixed(fractionDigits).replace('.', ',');
}

function quantity(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

/** Campo entre aspas quando tem ";", aspas ou quebra de linha. */
function field(value: string): string {
  return /[";\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/**
 * Planilha para o Excel/Numbers em pt-BR: separador ";", vírgula decimal, datas dd/MM/yyyy HH:mm
 * e BOM no início para os acentos. Uma linha por despesa; abastecimento com duas linhas de
 * combustível junta os valores com " + ".
 */
export function expensesCsv(expenses: readonly CsvExpense[], vehicles: readonly Vehicle[]): string {
  const byId = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const rows = [...expenses]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((expense) => {
      const vehicle = byId.get(expense.vehicleId);
      const lines = expense.fueling?.lines ?? [];
      return [
        format(parseISO(expense.date), 'dd/MM/yyyy HH:mm'),
        vehicle ? vehicleName(vehicle) : '',
        vehicle?.plate ?? '',
        categoryLabels[expense.category],
        expense.description,
        decimal(expense.amountCents / 100, 2),
        expense.odometerKm === null ? '' : String(expense.odometerKm),
        expense.place ?? '',
        expense.paymentMethod ? paymentLabels[expense.paymentMethod] : '',
        lines.map((line) => fuelLabels[line.fuelType]).join(' + '),
        lines.map((line) => quantity(line.quantity)).join(' + '),
        lines.map((line) => decimal(line.pricePerUnitMilli / 1000, 3)).join(' + '),
        expense.fueling ? (expense.fueling.fullTank ? 'Sim' : 'Não') : '',
        expense.fueling?.discountCents ? decimal(expense.fueling.discountCents / 100, 2) : '',
        expense.notes ?? '',
      ];
    });
  return `\uFEFF${[HEADER, ...rows].map((row) => row.map(field).join(';')).join('\r\n')}\r\n`;
}

/** Despesas com o abastecimento e as linhas de combustível de cada uma, a partir dos dados exportados. */
export function csvExpenses(data: BackupData): CsvExpense[] {
  return data.expenses.map((expense) => {
    const fueling = data.fuelings.find((item) => item.expenseId === expense.id);
    return {
      ...expense,
      fueling: fueling
        ? {
            ...fueling,
            lines: data.fuelingLines.filter((line) => line.fuelingId === fueling.id),
          }
        : null,
    };
  });
}
