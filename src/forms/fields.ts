import { z } from 'zod';

import { digitsToNumber, parseDecimal } from '@/domain/input';

/** Texto opcional: vazio vira null. */
export const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === '' ? null : value));

/** Inteiro digitado (ex.: "48.102"). Vazio vira null. */
export const optionalInteger = z.string().transform((value) => digitsToNumber(value));

/** Inteiro digitado e obrigatório. */
export function requiredInteger(message: string) {
  return z.string().transform((value, ctx) => {
    const parsed = digitsToNumber(value);
    if (parsed === null) {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
    return parsed;
  });
}

/** Decimal positivo digitado com vírgula (ex.: "47,5"). */
export function requiredPositiveDecimal(message: string) {
  return z.string().transform((value, ctx) => {
    const parsed = parseDecimal(value);
    if (parsed === null || parsed <= 0) {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
    return parsed;
  });
}
