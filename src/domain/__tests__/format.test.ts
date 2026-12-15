import {
  formatCents,
  formatDateTime,
  formatDueDate,
  formatFullDate,
  formatInputMoney,
  formatInputNumber,
  formatKm,
  formatKmPerLiter,
  formatMonthName,
  formatMonthShort,
  formatPercent,
  formatPriceMilli,
  formatQuantity,
  formatShortDate,
} from '../format';

describe('formatCents', () => {
  it('formata centavos em BRL', () => {
    expect(formatCents(123456)).toBe('R$ 1.234,56');
  });

  it('formata zero e valores negativos', () => {
    expect(formatCents(0)).toBe('R$ 0,00');
    expect(formatCents(-990)).toBe('-R$ 9,90');
  });
});

describe('outros formatos', () => {
  it('km, km/l e %', () => {
    expect(formatKm(35040)).toBe('35.040 km');
    expect(formatKmPerLiter(11.84)).toBe('11,8 km/l');
    expect(formatPercent(-12.4)).toBe('12%');
  });

  it('datas curtas e meses em pt-BR', () => {
    expect(formatShortDate('2026-11-23T10:30')).toBe('23/11');
    expect(formatFullDate('2026-11-27')).toBe('27/11/2026');
    expect(formatMonthName(new Date(2026, 10, 1))).toBe('novembro');
    expect(formatMonthShort(new Date(2026, 9, 1))).toBe('out.');
  });
});

describe('formatDueDate', () => {
  it('omite o ano quando é o atual', () => {
    const today = new Date(2026, 10, 26);
    expect(formatDueDate('2026-12-06', today)).toBe('06/12');
    expect(formatDueDate('2027-11-26', today)).toBe('26/11/2027');
  });
});

describe('formatos do abastecimento', () => {
  it('preço com três casas, quantidade e número para campo', () => {
    expect(formatPriceMilli(6299)).toBe('R$ 6,299');
    expect(formatPriceMilli(4190)).toBe('R$ 4,19');
    expect(formatPriceMilli(6300)).toBe('R$ 6,30');
    expect(formatQuantity(41.5, 'L')).toBe('41,5 L');
    expect(formatInputNumber(1234.5, 3)).toBe('1234,5');
    expect(formatInputMoney(120)).toBe('120,00');
    expect(formatInputMoney(1234.5)).toBe('1.234,50');
    expect(formatInputMoney(6.2, 3)).toBe('6,20');
    expect(formatInputMoney(5.999, 3)).toBe('5,999');
    expect(formatDateTime('2026-11-23T18:42')).toBe('23/11/2026 18:42');
  });
});
