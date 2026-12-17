import { z } from 'zod';

import {
  energyTypes,
  paymentMethods,
  type EnergyType,
  type Expense,
  type Fueling,
  type FuelingLine,
  type Vehicle,
} from '@/db/schema';
import { formatInputMoney, formatInputNumber } from '@/domain/format';
import { litersFromAmount, type FuelLine } from '@/domain/fueling';
import { parseCents, parseDecimal, parseMilli } from '@/domain/input';

import { optionalText, requiredInteger } from './fields';

export const fuelingModes = ['liters', 'amount'] as const;
export type FuelingMode = (typeof fuelingModes)[number];

const lineInput = z.object({
  fuelType: z.enum(energyTypes),
  quantity: z.string(),
  amount: z.string(),
  price: z.string(),
});
export type FuelLineInput = z.infer<typeof lineInput>;

export const fuelingFormSchema = z
  .object({
    vehicleId: z.number(),
    odometerKm: requiredInteger('Informe o odômetro do painel.'),
    mode: z.enum(fuelingModes),
    lines: z.array(lineInput).min(1).max(2),
    /** "yyyy-MM-dd'T'HH:mm" */
    date: z.string(),
    place: optionalText,
    paymentMethod: z.enum(paymentMethods).nullable(),
    discount: z.string(),
    fullTank: z.boolean(),
    notes: optionalText,
    receiptUri: z.string().nullable(),
    /** "Usar localização": ligado, grava a posição confirmada no mapa. */
    useLocation: z.boolean(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
  })
  .superRefine((values, ctx) => {
    values.lines.forEach((line, index) => {
      if ((parseMilli(line.price) ?? 0) <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['lines', index, 'price'],
          message: 'Informe o preço.',
        });
      }
      if (values.mode === 'liters' && (parseDecimal(line.quantity) ?? 0) <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['lines', index, 'quantity'],
          message: 'Informe a quantidade.',
        });
      }
      if (values.mode === 'amount' && (parseCents(line.amount) ?? 0) <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['lines', index, 'amount'],
          message: 'Informe o valor pago.',
        });
      }
    });
    if (values.discount.trim() !== '' && parseCents(values.discount) === null) {
      ctx.addIssue({ code: 'custom', path: ['discount'], message: 'Valor inválido.' });
    }
  });

export type FuelingFormInput = z.input<typeof fuelingFormSchema>;
export type FuelingFormOutput = z.output<typeof fuelingFormSchema>;

/**
 * Linhas do formulário convertidas em quantidade (litros ou kWh) e preço. No modo "Valor pago",
 * quantidade = valor ÷ preço.
 * Linhas ainda incompletas ficam de fora (útil para a prévia enquanto a pessoa digita).
 */
export function fuelLinesFromForm(mode: FuelingMode, lines: readonly FuelLineInput[]): FuelLine[] {
  return lines.flatMap((line) => {
    const price = parseMilli(line.price);
    if (!price) return [];
    const amount = parseCents(line.amount);
    const quantity =
      mode === 'liters'
        ? parseDecimal(line.quantity)
        : amount === null
          ? null
          : litersFromAmount(amount, price);
    if (!quantity) return [];
    return [{ fuelType: line.fuelType, quantity, pricePerUnitMilli: price }];
  });
}

export function emptyFuelLine(fuelType: EnergyType): FuelLineInput {
  return { fuelType, quantity: '', amount: '', price: '' };
}

/**
 * Linhas ao passar para outro veículo: as de combustível aceito (`fuels`) ficam como estão. As
 * outras ficam em branco, no primeiro aceito: o preço e a quantidade eram de outro combustível.
 */
export function linesForFuels(
  lines: readonly FuelLineInput[],
  fuels: readonly EnergyType[],
): FuelLineInput[] {
  return lines.map((line) =>
    fuels.includes(line.fuelType) ? line : emptyFuelLine(fuels[0] ?? 'gasolina_comum'),
  );
}

/**
 * "Duplicar" um abastecimento: abre o formulário de novo abastecimento com os dados do original,
 * mas no veículo e na data informados e com o odômetro atual do veículo, para a pessoa conferir.
 * `fuels` são os combustíveis que ele aceita. Nada é gravado antes de salvar, então nunca fica um
 * abastecimento sem odômetro no meio do consumo.
 */
export function duplicateFuelingValues(
  expense: Expense,
  fueling: Fueling,
  lines: FuelingLine[],
  vehicle: Pick<Vehicle, 'id' | 'odometerKm'>,
  fuels: readonly EnergyType[],
  date: string,
): FuelingFormInput {
  const values = fuelingToFormValues(expense, fueling, lines);
  return {
    ...values,
    vehicleId: vehicle.id,
    odometerKm: String(vehicle.odometerKm),
    lines: linesForFuels(values.lines, fuels),
    date,
    // A localização é do abastecimento original: o novo captura a sua.
    useLocation: false,
    latitude: null,
    longitude: null,
  };
}

/** Valores do formulário a partir de um abastecimento salvo (modo edição). */
export function fuelingToFormValues(
  expense: Expense,
  fueling: Fueling,
  lines: FuelingLine[],
): FuelingFormInput {
  return {
    vehicleId: expense.vehicleId,
    odometerKm: expense.odometerKm === null ? '' : String(expense.odometerKm),
    mode: 'liters',
    lines: lines.map((line) => ({
      fuelType: line.fuelType,
      quantity: formatInputNumber(line.quantity, 3),
      amount: '',
      // Preço antigo com três casas fica inteiro enquanto a pessoa não mexer no campo.
      price: formatInputMoney(line.pricePerUnitMilli / 1000, 3),
    })),
    date: expense.date,
    place: expense.place ?? '',
    paymentMethod: expense.paymentMethod,
    discount: fueling.discountCents > 0 ? formatInputMoney(fueling.discountCents / 100) : '',
    fullTank: fueling.fullTank,
    notes: expense.notes ?? '',
    receiptUri: expense.receiptUri,
    useLocation: fueling.latitude !== null && fueling.longitude !== null,
    latitude: fueling.latitude,
    longitude: fueling.longitude,
  };
}
