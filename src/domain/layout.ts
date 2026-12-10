/**
 * Largura (em pontos/dp) a partir da qual as telas usam o layout largo, em duas colunas: iPhone Duo
 * aberto, Android dobrável aberto e tablets. É o mesmo limite do Material 3 para "largura média".
 */
export const WIDE_MIN_WIDTH = 600;

/** A janela tem largura para duas colunas. */
export function isWideWidth(width: number): boolean {
  return width >= WIDE_MIN_WIDTH;
}

/**
 * Tela grande: o menor lado da janela já é largo. Só nela o app gira para a horizontal; nos celulares
 * comuns (e na tela externa dos dobráveis) fica em retrato.
 */
export function isLargeScreen(width: number, height: number): boolean {
  return Math.min(width, height) >= WIDE_MIN_WIDTH;
}
