import type { EnergyType, FuelType } from '@/db/schema';

/** Uma compra de combustível: o preço por litro (ou m³) pago naquele dia. */
export type FuelPricePoint = {
  fuelType: EnergyType;
  /** Em milésimos de real: R$ 6,299 → 6299. */
  pricePerUnitMilli: number;
  date: string;
  place: string | null;
};

export type FuelPriceSummary = {
  fuelType: FuelType;
  /** Da mais recente para a mais antiga. */
  history: FuelPricePoint[];
  lowest: FuelPricePoint;
  highest: FuelPricePoint;
  latest: FuelPricePoint;
  /** Média simples dos preços, em milésimos. */
  averageMilli: number;
  /** Última compra contra a anterior, em milésimos; null com uma compra só. */
  changeMilli: number | null;
};

/** Eletricidade (kWh) fica de fora: o histórico é do preço por litro de combustível. */
function isFuel(point: FuelPricePoint): point is FuelPricePoint & { fuelType: FuelType } {
  return point.fuelType !== 'eletricidade' && point.pricePerUnitMilli > 0;
}

/**
 * Histórico de preço de cada combustível comprado, do mais usado ao menos usado. Em empate de
 * preço, o mínimo é o mais recente.
 */
export function fuelPriceSummaries(points: readonly FuelPricePoint[]): FuelPriceSummary[] {
  const byFuel = new Map<FuelType, FuelPricePoint[]>();
  for (const point of points.filter(isFuel)) {
    byFuel.set(point.fuelType, [...(byFuel.get(point.fuelType) ?? []), point]);
  }
  return [...byFuel.entries()]
    .map(([fuelType, list]) => {
      const history = [...list].sort((a, b) => b.date.localeCompare(a.date));
      const prices = history.map((point) => point.pricePerUnitMilli);
      return {
        fuelType,
        history,
        // `history` já vem do mais recente: o primeiro de cada preço extremo é o mais recente.
        lowest: history.find((point) => point.pricePerUnitMilli === Math.min(...prices))!,
        highest: history.find((point) => point.pricePerUnitMilli === Math.max(...prices))!,
        latest: history[0],
        averageMilli: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length),
        changeMilli: history.length > 1 ? prices[0] - prices[1] : null,
      };
    })
    .sort((a, b) => b.history.length - a.history.length);
}
