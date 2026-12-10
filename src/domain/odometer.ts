/** Acima deste salto (km) o odômetro pede confirmação. */
export const ODOMETER_JUMP_CONFIRM_KM = 2000;

export type OdometerCheck = 'ok' | 'below_last' | 'needs_confirmation';

/** Km rodados = odômetro atual − odômetro do abastecimento anterior do mesmo veículo. */
export function kmDriven(currentKm: number, previousKm: number | null): number | null {
  if (previousKm === null) return null;
  return currentKm - previousKm;
}

/** O odômetro nunca pode ser menor que o último registro; salto acima de 2.000 km pede confirmação. */
export function checkOdometer(newKm: number, lastKm: number): OdometerCheck {
  if (newKm < lastKm) return 'below_last';
  if (newKm - lastKm > ODOMETER_JUMP_CONFIRM_KM) return 'needs_confirmation';
  return 'ok';
}
