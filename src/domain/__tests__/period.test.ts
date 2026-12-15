import {
  isInPeriod,
  kmInPeriod,
  monthToDate,
  percentChange,
  samePeriodPreviousMonth,
} from '../period';

describe('períodos', () => {
  it('mês até hoje vai do dia 1 até hoje', () => {
    expect(monthToDate(new Date(2026, 10, 26))).toEqual({
      start: '2026-11-01',
      end: '2026-11-27',
    });
  });

  it('mesmo período do mês anterior vai até o mesmo dia', () => {
    expect(samePeriodPreviousMonth(new Date(2026, 10, 26))).toEqual({
      start: '2026-10-01',
      end: '2026-10-27',
    });
  });

  it('limita ao último dia quando o mês anterior é mais curto', () => {
    expect(samePeriodPreviousMonth(new Date(2026, 2, 31))).toEqual({
      start: '2026-02-01',
      end: '2026-03-01',
    });
  });

  it('virada de ano', () => {
    expect(samePeriodPreviousMonth(new Date(2027, 0, 10))).toEqual({
      start: '2026-12-01',
      end: '2026-12-11',
    });
  });

  it('compara datas com hora com o intervalo', () => {
    const period = { start: '2026-11-01', end: '2026-11-27' };
    expect(isInPeriod('2026-11-26T23:59', period)).toBe(true);
    expect(isInPeriod('2026-11-27T00:00', period)).toBe(false);
    expect(isInPeriod('2026-10-31T23:59', period)).toBe(false);
  });
});

describe('percentChange', () => {
  it('calcula a variação em %', () => {
    expect(percentChange(88, 100)).toBe(-12);
    expect(percentChange(110, 100)).toBeCloseTo(10);
  });

  it('sem valor anterior, não calcula', () => {
    expect(percentChange(100, 0)).toBeNull();
  });
});

describe('kmInPeriod', () => {
  const period = { start: '2026-11-01', end: '2026-11-27' };

  it('maior odômetro do período − maior odômetro antes dele', () => {
    const readings = [
      { date: '2026-10-20T10:00', odometerKm: 34000 },
      { date: '2026-10-28T10:00', odometerKm: 34200 },
      { date: '2026-11-05T10:00', odometerKm: 34600 },
      { date: '2026-11-20T10:00', odometerKm: 35000 },
      { date: '2026-11-21T10:00', odometerKm: null },
    ];
    expect(kmInPeriod(readings, period)).toBe(800);
  });

  it('sem registro antes do período, não calcula', () => {
    expect(kmInPeriod([{ date: '2026-11-05T10:00', odometerKm: 34600 }], period)).toBeNull();
  });

  it('sem registro no período, não calcula', () => {
    expect(kmInPeriod([{ date: '2026-10-05T10:00', odometerKm: 34600 }], period)).toBeNull();
  });
});
