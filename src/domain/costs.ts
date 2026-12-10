/** Custo por km (centavos/km) = total pago ÷ km rodados. Sem km rodados, não calcula. */
export function costPerKmCents(totalCents: number, km: number | null): number | null {
  if (km === null || km <= 0) return null;
  return totalCents / km;
}
