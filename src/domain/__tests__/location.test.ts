import { initialUseLocation, toCoordinates } from '../location';

describe('location', () => {
  it('define se o botão começa ligado', () => {
    const base = { lastChoice: true, editing: false, hasLocation: false };
    expect(initialUseLocation({ ...base, mode: 'off' })).toBe(false);
    expect(initialUseLocation({ ...base, mode: 'always', lastChoice: false })).toBe(true);
    expect(initialUseLocation({ ...base, mode: 'optional' })).toBe(true);
    expect(initialUseLocation({ ...base, mode: 'optional', lastChoice: false })).toBe(false);
  });

  it('na edição, só começa ligado se o registro já tem localização', () => {
    const base = { lastChoice: true, editing: true };
    expect(initialUseLocation({ ...base, mode: 'always', hasLocation: false })).toBe(false);
    expect(initialUseLocation({ ...base, mode: 'off', hasLocation: true })).toBe(true);
  });

  it('valida e arredonda as coordenadas', () => {
    expect(toCoordinates(-23.5505199, -46.6333094)).toEqual({
      latitude: -23.55052,
      longitude: -46.633309,
    });
    expect(toCoordinates(null, 10)).toBeNull();
    expect(toCoordinates(91, 10)).toBeNull();
    expect(toCoordinates(10, 181)).toBeNull();
    expect(toCoordinates(Number.NaN, 10)).toBeNull();
  });
});
