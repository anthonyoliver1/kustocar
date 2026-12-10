import { formatInputKm, formatInputMoney } from './format';

export const MAX_MONEY_DIGITS = 10;
export const MAX_KM_DIGITS = 7;

/** Só os dígitos do texto como número ("R$ 389,00" → 38900, "48.102" → 48102). Vazio vira null. */
export function digitsToNumber(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
}

/**
 * Número decimal digitado com vírgula ou ponto ("47,5" ou "47.5" → 47.5; "1.234,5" → 1234.5).
 * Com vírgula, os pontos são separadores de milhar. Inválido ou vazio vira null.
 */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  const normalized = trimmed.includes(',') ? trimmed.replace(/\./g, '').replace(',', '.') : trimmed;
  if (normalized === '' || !/^\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

/** Valor em reais digitado ("163,54") em centavos. Inválido ou vazio vira null. */
export function parseCents(text: string): number | null {
  const value = parseDecimal(text);
  return value === null ? null : Math.round(value * 100);
}

/** Preço digitado ("6,299") em milésimos de real. Inválido ou vazio vira null. */
export function parseMilli(text: string): number | null {
  const value = parseDecimal(text);
  return value === null ? null : Math.round(value * 1000);
}

/**
 * Preço enquanto a pessoa digita: só os números contam, e os centavos preenchem da direita
 * (5-9-9 → "0,05", "0,59", "5,99"). Sem valor, fica vazio.
 */
export function maskMoney(text: string): string {
  const cents = digitsToNumber(text.replace(/\D/g, '').slice(0, MAX_MONEY_DIGITS));
  return cents ? formatInputMoney(cents / 100) : '';
}

/** Odômetro enquanto a pessoa digita: só números, com ponto de milhar ("48320" → "48.320"). Aceita 0. */
export function maskKm(text: string): string {
  const km = digitsToNumber(text.replace(/\D/g, '').slice(0, MAX_KM_DIGITS));
  return km === null ? '' : formatInputKm(km);
}
