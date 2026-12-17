/** Como o abastecimento usa a localização: desativado, a cada vez ou sempre. */
export const locationModes = ['off', 'optional', 'always'] as const;
export type LocationMode = (typeof locationModes)[number];

export const locationModeLabels: Record<LocationMode, string> = {
  off: 'Desativado',
  optional: 'Opcional',
  always: 'Sempre',
};

export const locationModeHints: Record<LocationMode, string> = {
  off: 'O botão começa desligado. Ligue-o no abastecimento em que quiser registrar o local.',
  optional: 'O botão começa como você o deixou da última vez.',
  always: 'O botão começa ligado. Desligue-o no abastecimento em que não quiser registrar o local.',
};

export type Coordinates = { latitude: number; longitude: number };

/**
 * Se o botão "Usar localização" começa ligado. O ajuste só define o começo: a pessoa liga e desliga
 * à vontade em qualquer modo. No Opcional vale a última escolha; ao editar, um registro que já tem
 * localização começa ligado, qualquer que seja o ajuste.
 */
export function initialUseLocation(input: {
  mode: LocationMode;
  lastChoice: boolean;
  editing: boolean;
  hasLocation: boolean;
}): boolean {
  if (input.editing) return input.hasLocation;
  if (input.mode === 'always') return true;
  if (input.mode === 'optional') return input.lastChoice;
  return false;
}

/** Latitude e longitude válidas, com 6 casas (cerca de 10 cm); null se estiver fora do intervalo. */
export function toCoordinates(
  latitude: number | null,
  longitude: number | null,
): Coordinates | null {
  if (latitude === null || longitude === null) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const round = (value: number) => Math.round(value * 1e6) / 1e6;
  return { latitude: round(latitude), longitude: round(longitude) };
}
