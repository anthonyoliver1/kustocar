import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const integer = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

export function formatKm(km: number): string {
  return `${formatInputKm(km)} km`;
}

/** Odômetro para preencher um campo, com ponto de milhar e sem "km" ("48.320"). */
export function formatInputKm(km: number): string {
  return integer.format(km);
}

export function formatKmPerLiter(value: number): string {
  return `${oneDecimal.format(value)} km/l`;
}

export function formatKmPerKwh(value: number): string {
  return `${oneDecimal.format(value)} km/kWh`;
}

/** Número com uma casa decimal ("12,1"), para mostrar o valor e a unidade em tamanhos diferentes. */
export function formatOneDecimal(value: number): string {
  return oneDecimal.format(value);
}

/** Consumo de abastecimento (km/l) ou de recarga (km/kWh). */
export function formatConsumption(value: number, kind: 'fuel' | 'charge'): string {
  return kind === 'charge' ? formatKmPerKwh(value) : formatKmPerLiter(value);
}

export function formatPercent(value: number): string {
  return `${integer.format(Math.abs(value))}%`;
}

/** Data guardada como 'yyyy-MM-dd' ou "yyyy-MM-dd'T'HH:mm" formatada como "23/11". */
export function formatShortDate(date: string): string {
  return format(parseISO(date), 'dd/MM');
}

/** Data guardada como 'yyyy-MM-dd' formatada com o ano ("27/11/2026"). */
export function formatFullDate(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy');
}

/** Data de vencimento: "06/12" no ano atual, "26/11/2027" em outro ano. */
export function formatDueDate(date: string, today: Date): string {
  const parsed = parseISO(date);
  return format(parsed, parsed.getFullYear() === today.getFullYear() ? 'dd/MM' : 'dd/MM/yyyy');
}

/** Nome do mês por extenso em pt-BR ("novembro"). */
export function formatMonthName(date: Date): string {
  return format(date, 'MMMM', { locale: ptBR });
}

/** Mês abreviado em pt-BR ("out."). */
export function formatMonthShort(date: Date): string {
  return `${format(date, 'MMM', { locale: ptBR }).replace('.', '')}.`;
}

const liters = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const priceMilli = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

/** Preço em milésimos de real: duas casas ("R$ 4,19"), ou três se a terceira não for zero ("R$ 6,299"). */
export function formatPriceMilli(milli: number): string {
  return priceMilli.format(milli / 1000);
}

/** Quantidade de combustível ("41,5 L" ou "12 m³"). */
export function formatQuantity(quantity: number, unit: 'L' | 'm³' | 'kWh'): string {
  return `${liters.format(quantity)} ${unit}`;
}

/** Número para preencher um campo de texto, sem separador de milhar ("41,5"). */
export function formatInputNumber(value: number, maxDecimals: number): string {
  return value.toLocaleString('pt-BR', {
    useGrouping: false,
    maximumFractionDigits: maxDecimals,
  });
}

/**
 * Valor em reais para preencher um campo de preço, sempre com os centavos ("120,00", "1.234,50").
 * `maxDecimals` 3 mantém a terceira casa de preços já salvos assim ("5,999").
 */
export function formatInputMoney(value: number, maxDecimals: 2 | 3 = 2): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDecimals,
  });
}

/** Data e hora completas ("23/11/2026 18:42"). */
export function formatDateTime(date: string): string {
  return format(parseISO(date), 'dd/MM/yyyy HH:mm');
}
