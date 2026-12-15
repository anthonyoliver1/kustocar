import {
  acceptsGasolineAndEthanol,
  autonomyKm,
  averageConsumption,
  comparisonPrices,
  compareWithAverage,
  fuelingPreview,
  lineAmountCents,
  consumptionAt,
  consumptionCycles,
  ethanolVsGasoline,
  lastPriceOf,
  litersFromAmount,
  mixtureSummary,
  priceVariation,
  toFuelingRecords,
  quantityUnit,
  vehicleConsumption,
  totalPaidCents,
  type FuelLine,
  type FuelingRecord,
} from '../fueling';

describe('litersFromAmount (modo Valor pago)', () => {
  it('divide o valor pelo preço por litro', () => {
    expect(litersFromAmount(20000, 6250)).toBe(32);
  });

  it('retorna 0 sem preço', () => {
    expect(litersFromAmount(20000, 0)).toBe(0);
  });
});

describe('mixtureSummary', () => {
  const lines: FuelLine[] = [
    { fuelType: 'gasolina_comum', quantity: 30, pricePerUnitMilli: 6000 },
    { fuelType: 'etanol', quantity: 10, pricePerUnitMilli: 4000 },
  ];

  it('soma litros e R$ das linhas', () => {
    const summary = mixtureSummary(lines);
    expect(summary.totalLiters).toBe(40);
    expect(summary.totalCents).toBe(18000 + 4000);
  });

  it('calcula a proporção de cada combustível em %', () => {
    expect(mixtureSummary(lines).proportions).toEqual([
      { fuelType: 'gasolina_comum', percent: 75 },
      { fuelType: 'etanol', percent: 25 },
    ]);
  });

  it('com uma linha só, a proporção é 100%', () => {
    expect(mixtureSummary([lines[0]!]).proportions[0]!.percent).toBe(100);
  });

  it('arredonda o valor de cada linha para centavos', () => {
    const summary = mixtureSummary([
      { fuelType: 'etanol', quantity: 12.345, pricePerUnitMilli: 4190 },
    ]);
    expect(summary.totalCents).toBe(5173);
  });
});

describe('totalPaidCents', () => {
  it('desconta o desconto/cashback do total', () => {
    const lines: FuelLine[] = [
      { fuelType: 'gasolina_comum', quantity: 40, pricePerUnitMilli: 6000 },
    ];
    expect(totalPaidCents(lines, 1000)).toBe(23000);
  });

  it('nunca fica negativo', () => {
    const lines: FuelLine[] = [
      { fuelType: 'gasolina_comum', quantity: 1, pricePerUnitMilli: 6000 },
    ];
    expect(totalPaidCents(lines, 1000)).toBe(0);
  });
});

describe('consumo de tanque cheio a tanque cheio', () => {
  const records: FuelingRecord[] = [
    { odometerKm: 10000, fullTank: true, quantity: 40, hasGnv: false },
    { odometerKm: 10200, fullTank: false, quantity: 10, hasGnv: false },
    { odometerKm: 10500, fullTank: true, quantity: 30, hasGnv: false },
    { odometerKm: 10900, fullTank: true, quantity: 32, hasGnv: false },
  ];

  it('soma os litros dos parciais do meio', () => {
    // 500 km ÷ (10 + 30) litros
    expect(consumptionAt(records, 2)).toBe(12.5);
  });

  it('não calcula num abastecimento parcial', () => {
    expect(consumptionAt(records, 1)).toBeNull();
  });

  it('não calcula sem tanque cheio anterior', () => {
    expect(consumptionAt(records, 0)).toBeNull();
  });

  it('calcula ciclos consecutivos de tanque cheio', () => {
    expect(consumptionAt(records, 3)).toBe(400 / 32);
  });

  it('lista o consumo de cada ciclo fechado', () => {
    expect(consumptionCycles(records)).toEqual([12.5, 400 / 32]);
  });

  it('não calcula se faltar o odômetro do tanque cheio anterior', () => {
    const missing: FuelingRecord[] = [
      { odometerKm: null, fullTank: true, quantity: 40, hasGnv: false },
      { odometerKm: 10500, fullTank: true, quantity: 30, hasGnv: false },
    ];
    expect(consumptionAt(missing, 1)).toBeNull();
  });

  it('não calcula quando há GNV no ciclo', () => {
    const withGnv: FuelingRecord[] = [
      { odometerKm: 10000, fullTank: true, quantity: 40, hasGnv: false },
      { odometerKm: 10200, fullTank: false, quantity: 10, hasGnv: true },
      { odometerKm: 10500, fullTank: true, quantity: 30, hasGnv: false },
    ];
    expect(consumptionAt(withGnv, 2)).toBeNull();
    expect(consumptionAt([withGnv[0]!, { ...withGnv[2]!, hasGnv: true }], 1)).toBeNull();
  });
});

describe('autonomyKm', () => {
  it('multiplica consumo pela capacidade do tanque', () => {
    expect(autonomyKm(12.5, 52)).toBe(650);
  });
});

describe('compareWithAverage', () => {
  it('compara o consumo atual com a média dos ciclos', () => {
    const result = compareWithAverage(11, [10, 12, 8]);
    expect(result?.average).toBe(10);
    expect(result?.diffPercent).toBeCloseTo(10);
  });

  it('usa só os 3 últimos ciclos', () => {
    expect(compareWithAverage(11, [20, 10, 12, 8])?.average).toBe(10);
  });

  it('sem ciclos anteriores, não compara', () => {
    expect(compareWithAverage(11, [])).toBeNull();
  });
});

describe('ethanolVsGasoline', () => {
  it('etanol compensa quando a razão é exatamente 0,70', () => {
    expect(ethanolVsGasoline(420, 600)).toEqual({ ratio: 0.7, ethanolPays: true });
  });

  it('etanol não compensa acima de 0,70', () => {
    expect(ethanolVsGasoline(421, 600)?.ethanolPays).toBe(false);
  });

  it('sem preços, não calcula', () => {
    expect(ethanolVsGasoline(0, 600)).toBeNull();
  });
});

describe('variação de preço', () => {
  const history: FuelLine[] = [
    { fuelType: 'gasolina_comum', quantity: 30, pricePerUnitMilli: 6000 },
    { fuelType: 'etanol', quantity: 30, pricePerUnitMilli: 4000 },
    { fuelType: 'gasolina_comum', quantity: 30, pricePerUnitMilli: 6200 },
  ];

  it('usa o último abastecimento do mesmo combustível', () => {
    expect(lastPriceOf(history, 'gasolina_comum')).toBe(6200);
    expect(lastPriceOf(history, 'etanol')).toBe(4000);
    expect(lastPriceOf(history, 'diesel_s10')).toBeNull();
  });

  it('calcula a diferença em centavos e em %', () => {
    expect(priceVariation(6510, 6200)).toEqual({ diffMilli: 310, diffPercent: 5 });
  });

  it('sem abastecimento anterior, não compara', () => {
    expect(priceVariation(651, null)).toBeNull();
  });
});

describe('toFuelingRecords e averageConsumption', () => {
  const fuelings = [
    { fuelingId: 1, odometerKm: 10000, fullTank: true },
    { fuelingId: 2, odometerKm: 10400, fullTank: true },
    { fuelingId: 3, odometerKm: 10800, fullTank: true },
    { fuelingId: 4, odometerKm: 11200, fullTank: true },
    { fuelingId: 5, odometerKm: 11700, fullTank: true },
  ];
  const lines = [
    { fuelingId: 1, fuelType: 'gasolina_comum' as const, quantity: 40 },
    { fuelingId: 2, fuelType: 'gasolina_comum' as const, quantity: 20 },
    { fuelingId: 2, fuelType: 'etanol' as const, quantity: 20 },
    { fuelingId: 3, fuelType: 'gasolina_comum' as const, quantity: 40 },
    { fuelingId: 4, fuelType: 'gasolina_comum' as const, quantity: 32 },
    { fuelingId: 5, fuelType: 'gnv' as const, quantity: 10 },
  ];

  it('soma os litros das linhas e marca GNV', () => {
    const records = toFuelingRecords(fuelings, lines);
    expect(records[1]).toEqual({
      odometerKm: 10400,
      fullTank: true,
      quantity: 40,
      hasGnv: false,
    });
    expect(records[4]!.hasGnv).toBe(true);
  });

  it('média dos 3 últimos ciclos (o de GNV não conta)', () => {
    // ciclos: 10, 10, 12.5 (o 5º tem GNV)
    expect(averageConsumption(toFuelingRecords(fuelings, lines))).toBeCloseTo((10 + 10 + 12.5) / 3);
  });

  it('sem ciclos fechados, não calcula', () => {
    expect(averageConsumption(toFuelingRecords(fuelings.slice(0, 1), lines))).toBeNull();
  });
});

describe('vehicleConsumption (por energia)', () => {
  const fuelings = [
    { fuelingId: 1, odometerKm: 10000, fullTank: true, category: 'combustivel' as const },
    { fuelingId: 2, odometerKm: 10100, fullTank: true, category: 'recarga' as const },
    { fuelingId: 3, odometerKm: 10400, fullTank: true, category: 'combustivel' as const },
    { fuelingId: 4, odometerKm: 10700, fullTank: true, category: 'recarga' as const },
  ];
  const lines = [
    { fuelingId: 1, fuelType: 'gasolina_comum' as const, quantity: 40 },
    { fuelingId: 2, fuelType: 'eletricidade' as const, quantity: 50 },
    { fuelingId: 3, fuelType: 'gasolina_comum' as const, quantity: 40 },
    { fuelingId: 4, fuelType: 'eletricidade' as const, quantity: 100 },
  ];

  it('plug-in: km/l pelos abastecimentos e km/kWh pelas recargas, cada um de cheio a cheio', () => {
    expect(vehicleConsumption('hibrido_plugin', fuelings, lines)).toEqual({
      fuel: 10,
      charge: 6,
    });
  });

  it('combustão e híbrido comum não têm km/kWh; elétrico não tem km/l', () => {
    expect(vehicleConsumption('combustao', fuelings, lines)).toEqual({
      fuel: 10,
      charge: null,
    });
    expect(vehicleConsumption('hibrido', fuelings, lines).charge).toBeNull();
    expect(vehicleConsumption('eletrico', fuelings, lines)).toEqual({ fuel: null, charge: 6 });
  });

  it('unidade de cada linha', () => {
    expect(quantityUnit('etanol')).toBe('L');
    expect(quantityUnit('gnv')).toBe('m³');
    expect(quantityUnit('eletricidade')).toBe('kWh');
  });
});

describe('preço em milésimos', () => {
  it('três casas decimais no valor da linha', () => {
    expect(
      lineAmountCents({ fuelType: 'gasolina_comum', quantity: 40, pricePerUnitMilli: 6299 }),
    ).toBe(25196);
  });

  it('valor pago ÷ preço com três casas', () => {
    expect(litersFromAmount(25196, 6299)).toBeCloseTo(40);
  });
});

describe('comparação etanol × gasolina', () => {
  const history = [
    { fuelType: 'gasolina_comum' as const, quantity: 30, pricePerUnitMilli: 6190 },
    { fuelType: 'etanol' as const, quantity: 30, pricePerUnitMilli: 4290 },
  ];

  it('usa o preço digitado e completa com o último pago', () => {
    expect(
      comparisonPrices(
        [{ fuelType: 'gasolina_aditivada', quantity: 0, pricePerUnitMilli: 6390 }],
        history,
      ),
    ).toEqual({
      ethanolMilli: 4290,
      gasolineMilli: 6390,
    });
  });

  it('sem histórico nem digitado, fica null', () => {
    expect(comparisonPrices([], [])).toEqual({ ethanolMilli: null, gasolineMilli: null });
  });

  it('só compara se o veículo aceita os dois', () => {
    expect(acceptsGasolineAndEthanol(['gasolina_comum', 'etanol_aditivado'])).toBe(true);
    expect(acceptsGasolineAndEthanol(['gasolina_comum', 'gnv'])).toBe(false);
  });
});

describe('fuelingPreview', () => {
  const history = [
    { odometerKm: 10000, fullTank: true, quantity: 40, hasGnv: false },
    { odometerKm: 10400, fullTank: true, quantity: 40, hasGnv: false },
  ];

  it('tanque cheio: km, consumo, custo/km, autonomia e média', () => {
    const preview = fuelingPreview({
      history,
      current: { odometerKm: 10900, fullTank: true, quantity: 40, hasGnv: false },
      totalCents: 25000,
      capacity: 50,
    });
    expect(preview).toEqual({
      km: 500,
      consumption: 12.5,
      costPerKmCents: 50,
      autonomyKm: 625,
      comparison: { average: 10, diffPercent: 25 },
    });
  });

  it('parcial: sem consumo, mas com km e custo/km', () => {
    const preview = fuelingPreview({
      history,
      current: { odometerKm: 10600, fullTank: false, quantity: 20, hasGnv: false },
      totalCents: 10000,
      capacity: 50,
    });
    expect(preview).toMatchObject({
      km: 200,
      consumption: null,
      costPerKmCents: 50,
      autonomyKm: null,
    });
  });
});
