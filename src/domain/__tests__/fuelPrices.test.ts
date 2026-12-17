import { fuelPriceSummaries, type FuelPricePoint } from '../fuelPrices';

const point = (
  date: string,
  pricePerUnitMilli: number,
  fuelType: FuelPricePoint['fuelType'] = 'gasolina_comum',
  place: string | null = null,
): FuelPricePoint => ({ fuelType, pricePerUnitMilli, date, place });

describe('fuelPriceSummaries', () => {
  it('acha o menor e o maior preço, a média e a variação da última compra', () => {
    const [summary] = fuelPriceSummaries([
      point('2026-10-01T10:00', 6290),
      point('2026-11-01T10:00', 5890, 'gasolina_comum', 'Posto A'),
      point('2026-12-01T10:00', 6090),
    ]);
    expect(summary.lowest).toMatchObject({ pricePerUnitMilli: 5890, place: 'Posto A' });
    expect(summary.highest.pricePerUnitMilli).toBe(6290);
    expect(summary.latest.date).toBe('2026-12-01T10:00');
    expect(summary.averageMilli).toBe(6090);
    expect(summary.changeMilli).toBe(200);
    expect(summary.history.map((item) => item.date)).toEqual([
      '2026-12-01T10:00',
      '2026-11-01T10:00',
      '2026-10-01T10:00',
    ]);
  });

  it('em empate, o menor preço é o da compra mais recente', () => {
    const [summary] = fuelPriceSummaries([
      point('2026-10-01T10:00', 5890),
      point('2026-11-01T10:00', 5890),
    ]);
    expect(summary.lowest.date).toBe('2026-11-01T10:00');
  });

  it('separa por combustível, ignora eletricidade e não tem variação com uma compra só', () => {
    const summaries = fuelPriceSummaries([
      point('2026-10-01T10:00', 4190, 'etanol'),
      point('2026-10-05T10:00', 6290),
      point('2026-11-05T10:00', 6190),
      point('2026-11-06T10:00', 900, 'eletricidade'),
    ]);
    expect(summaries.map((item) => item.fuelType)).toEqual(['gasolina_comum', 'etanol']);
    expect(summaries[1].changeMilli).toBeNull();
  });

  it('sem compras, devolve lista vazia', () => {
    expect(fuelPriceSummaries([])).toEqual([]);
  });
});
