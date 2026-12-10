import { isLargeScreen, isWideWidth } from '../layout';

describe('layout', () => {
  it('usa duas colunas a partir de 600 de largura', () => {
    expect(isWideWidth(402)).toBe(false);
    expect(isWideWidth(599)).toBe(false);
    expect(isWideWidth(600)).toBe(true);
    expect(isWideWidth(669)).toBe(true);
  });

  it('só libera a rotação quando o menor lado é largo', () => {
    expect(isLargeScreen(402, 874)).toBe(false);
    expect(isLargeScreen(874, 402)).toBe(false);
    expect(isLargeScreen(669, 951)).toBe(true);
    expect(isLargeScreen(951, 669)).toBe(true);
  });
});
