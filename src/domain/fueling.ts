import type { EnergyType, ExpenseCategory, FuelType, Powertrain } from '@/db/schema';

import { costPerKmCents } from './costs';
import { kmDriven } from './odometer';
import { usesCharging, usesFuel } from './powertrain';

export type FuelLine = {
  fuelType: EnergyType;
  /** Litros, m³ (GNV) ou kWh (eletricidade). */
  quantity: number;
  /** Preço por litro (ou m³, ou kWh) em milésimos de real: R$ 6,299 → 6299. */
  pricePerUnitMilli: number;
};

/** Abastecimento (fuel) ou recarga (charge): cada um tem a sua categoria e o seu consumo. */
export type EnergyKind = 'fuel' | 'charge';

export const energyCategories = {
  fuel: 'combustivel',
  charge: 'recarga',
} as const satisfies Record<EnergyKind, ExpenseCategory>;

/** Unidade da quantidade de cada linha. */
export function quantityUnit(fuelType: EnergyType): 'L' | 'm³' | 'kWh' {
  if (fuelType === 'gnv') return 'm³';
  if (fuelType === 'eletricidade') return 'kWh';
  return 'L';
}

/** Abastecimento ou recarga em ordem cronológica, com a quantidade somada de todas as linhas. */
export type FuelingRecord = {
  odometerKm: number | null;
  /** Tanque cheio ou, na recarga, carga completa. */
  fullTank: boolean;
  /** Litros ou kWh. */
  quantity: number;
  /** GNV é medido em m³: ciclos com GNV não têm consumo calculado. */
  hasGnv: boolean;
};

/** Quantos ciclos anteriores entram na média de consumo. */
export const AVERAGE_CYCLES = 3;

/** O etanol compensa até 70% do preço da gasolina. */
const ETHANOL_MAX_PERCENT = 70;

/** Modo "Valor pago": litros = valor ÷ preço por litro. */
export function litersFromAmount(amountCents: number, pricePerUnitMilli: number): number {
  if (pricePerUnitMilli <= 0) return 0;
  return (amountCents * 10) / pricePerUnitMilli;
}

/** Valor da linha em centavos (litros × preço), arredondado. */
export function lineAmountCents(line: FuelLine): number {
  return Math.round((line.quantity * line.pricePerUnitMilli) / 10);
}

/** Mistura: total de litros e de R$ é a soma das linhas, e cada combustível vem em %. */
export function mixtureSummary(lines: readonly FuelLine[]) {
  const totalLiters = lines.reduce((sum, line) => sum + line.quantity, 0);
  const totalCents = lines.reduce((sum, line) => sum + lineAmountCents(line), 0);
  const proportions = lines.map((line) => ({
    fuelType: line.fuelType,
    percent: totalLiters > 0 ? (line.quantity / totalLiters) * 100 : 0,
  }));
  return { totalLiters, totalCents, proportions };
}

/** Total pago: soma das linhas menos o desconto/cashback. */
export function totalPaidCents(lines: readonly FuelLine[], discountCents: number): number {
  return Math.max(mixtureSummary(lines).totalCents - discountCents, 0);
}

/**
 * Consumo (km/l, ou km/kWh na recarga) no índice informado, de tanque cheio a tanque cheio:
 * km desde o último tanque cheio ÷ quantidade abastecida desde então (parciais do meio incluídos).
 * Num abastecimento parcial, sem tanque cheio anterior ou com GNV no ciclo, não calcula.
 */
export function consumptionAt(records: readonly FuelingRecord[], index: number): number | null {
  const current = records[index];
  if (!current?.fullTank || current.odometerKm === null || current.hasGnv) return null;

  let quantity = current.quantity;
  for (let i = index - 1; i >= 0; i--) {
    const previous = records[i]!;
    if (previous.fullTank) {
      if (previous.odometerKm === null) return null;
      const km = current.odometerKm - previous.odometerKm;
      return km > 0 && quantity > 0 ? km / quantity : null;
    }
    if (previous.hasGnv) return null;
    quantity += previous.quantity;
  }
  return null;
}

/** Consumo de cada ciclo fechado (tanque cheio a tanque cheio), em ordem cronológica. */
export function consumptionCycles(records: readonly FuelingRecord[]): number[] {
  return records
    .map((_, index) => consumptionAt(records, index))
    .filter((value): value is number => value !== null);
}

/** Autonomia (km) = consumo × capacidade do tanque (ou da bateria, em kWh). */
export function autonomyKm(consumption: number, capacity: number): number {
  return consumption * capacity;
}

/** Consumo atual comparado com a média dos últimos 3 ciclos anteriores (em ordem cronológica). */
export function compareWithAverage(current: number, previousCycles: readonly number[]) {
  const recent = previousCycles.slice(-AVERAGE_CYCLES);
  if (recent.length === 0) return null;
  const average = recent.reduce((sum, value) => sum + value, 0) / recent.length;
  return { average, diffPercent: ((current - average) / average) * 100 };
}

/** Etanol × gasolina: etanol ÷ gasolina; o etanol compensa se o resultado for ≤ 0,70. */
export function ethanolVsGasoline(ethanolPriceMilli: number, gasolinePriceMilli: number) {
  if (ethanolPriceMilli <= 0 || gasolinePriceMilli <= 0) return null;
  const ratio = ethanolPriceMilli / gasolinePriceMilli;
  // Comparação em inteiros para 0,70 exato não cair em erro de ponto flutuante.
  const ethanolPays = ethanolPriceMilli * 100 <= gasolinePriceMilli * ETHANOL_MAX_PERCENT;
  return { ratio, ethanolPays };
}

const gasolines: readonly EnergyType[] = ['gasolina_comum', 'gasolina_aditivada'];
const ethanols: readonly EnergyType[] = ['etanol', 'etanol_aditivado'];

/** O veículo aceita gasolina e etanol (só então a comparação faz sentido). */
export function acceptsGasolineAndEthanol(fuels: readonly FuelType[]): boolean {
  return (
    fuels.some((fuel) => gasolines.includes(fuel)) && fuels.some((fuel) => ethanols.includes(fuel))
  );
}

/**
 * Preços para a comparação: o digitado nas linhas do abastecimento; se faltar,
 * o último pago daquele combustível (histórico em ordem cronológica).
 */
export function comparisonPrices(typed: readonly FuelLine[], history: readonly FuelLine[]) {
  const pick = (group: readonly EnergyType[]) => {
    const fromTyped = typed.find(
      (line) => group.includes(line.fuelType) && line.pricePerUnitMilli > 0,
    );
    if (fromTyped) return fromTyped.pricePerUnitMilli;
    for (let i = history.length - 1; i >= 0; i--) {
      if (group.includes(history[i]!.fuelType)) return history[i]!.pricePerUnitMilli;
    }
    return null;
  };
  return { ethanolMilli: pick(ethanols), gasolineMilli: pick(gasolines) };
}

/** Preço do último abastecimento do mesmo combustível (linhas em ordem cronológica). */
export function lastPriceOf(lines: readonly FuelLine[], fuelType: EnergyType): number | null {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i]!.fuelType === fuelType) return lines[i]!.pricePerUnitMilli;
  }
  return null;
}

/** Variação de preço em relação ao último abastecimento do mesmo combustível. */
export function priceVariation(currentPriceMilli: number, previousPriceMilli: number | null) {
  if (previousPriceMilli === null || previousPriceMilli <= 0) return null;
  const diffMilli = currentPriceMilli - previousPriceMilli;
  return { diffMilli, diffPercent: (diffMilli / previousPriceMilli) * 100 };
}

/** Monta os registros de consumo a partir dos abastecimentos (em ordem cronológica) e suas linhas. */
export function toFuelingRecords(
  fuelings: readonly { fuelingId: number; odometerKm: number | null; fullTank: boolean }[],
  lines: readonly { fuelingId: number; fuelType: EnergyType; quantity: number }[],
): FuelingRecord[] {
  return fuelings.map((fueling) => {
    const own = lines.filter((line) => line.fuelingId === fueling.fuelingId);
    return {
      odometerKm: fueling.odometerKm,
      fullTank: fueling.fullTank,
      quantity: own.reduce((sum, line) => sum + line.quantity, 0),
      hasGnv: own.some((line) => line.fuelType === 'gnv'),
    };
  });
}

/** Consumo médio do veículo: média dos 3 últimos ciclos fechados. */
export function averageConsumption(records: readonly FuelingRecord[]): number | null {
  const recent = consumptionCycles(records).slice(-AVERAGE_CYCLES);
  if (recent.length === 0) return null;
  return recent.reduce((sum, value) => sum + value, 0) / recent.length;
}

/**
 * Consumo médio do veículo por energia: km/l pelos abastecimentos e km/kWh pelas recargas,
 * cada um de cheio a cheio. Fica null quando a motorização não usa aquela energia.
 * No plug-in os dois saem inflados, porque parte dos km foi feita com a outra energia.
 */
export function vehicleConsumption(
  powertrain: Powertrain,
  fuelings: readonly {
    fuelingId: number;
    odometerKm: number | null;
    fullTank: boolean;
    category: ExpenseCategory;
  }[],
  lines: readonly { fuelingId: number; fuelType: EnergyType; quantity: number }[],
): Record<EnergyKind, number | null> {
  const average = (kind: EnergyKind) =>
    averageConsumption(
      toFuelingRecords(
        fuelings.filter((fueling) => fueling.category === energyCategories[kind]),
        lines,
      ),
    );
  return {
    fuel: usesFuel(powertrain) ? average('fuel') : null,
    charge: usesCharging(powertrain) ? average('charge') : null,
  };
}

/** Combustíveis da linha do abastecimento: os do veículo; na recarga, só a energia elétrica. */
export function energyOptions(
  kind: EnergyKind,
  fuelsAccepted: readonly FuelType[],
  allFuels: readonly FuelType[],
) {
  if (kind === 'charge') return ['eletricidade'] as const satisfies readonly EnergyType[];
  return fuelsAccepted.length > 0 ? fuelsAccepted : allFuels;
}

/**
 * Números do abastecimento sendo lançado: km rodados desde o anterior, consumo (só com tanque
 * cheio), custo por km, autonomia e comparação com a média dos ciclos anteriores.
 */
export function fuelingPreview(input: {
  history: readonly FuelingRecord[];
  current: FuelingRecord & { odometerKm: number };
  totalCents: number;
  /** Tanque (L) ou bateria (kWh); 0 ou null quando não informado. */
  capacity: number | null;
}) {
  const { history, current, totalCents, capacity } = input;
  const records = [...history, current];
  const km = kmDriven(current.odometerKm, history.at(-1)?.odometerKm ?? null);
  const consumption = consumptionAt(records, records.length - 1);
  return {
    km,
    consumption,
    costPerKmCents: costPerKmCents(totalCents, km),
    autonomyKm: consumption === null || !capacity ? null : autonomyKm(consumption, capacity),
    comparison:
      consumption === null ? null : compareWithAverage(consumption, consumptionCycles(history)),
  };
}
