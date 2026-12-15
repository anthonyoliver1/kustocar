import { categoriesFor, compatibleCategory, usesCharging, usesFuel } from '../powertrain';

describe('motorização', () => {
  it('quem abastece e quem recarrega', () => {
    expect([
      usesFuel('combustao'),
      usesFuel('hibrido'),
      usesFuel('hibrido_plugin'),
      usesFuel('eletrico'),
    ]).toEqual([true, true, true, false]);
    expect([
      usesCharging('combustao'),
      usesCharging('hibrido'),
      usesCharging('hibrido_plugin'),
      usesCharging('eletrico'),
    ]).toEqual([false, false, true, true]);
  });

  it('categorias conforme o veículo', () => {
    expect(categoriesFor('combustao')).toContain('combustivel');
    expect(categoriesFor('combustao')).not.toContain('recarga');
    expect(categoriesFor('eletrico')).toContain('recarga');
    expect(categoriesFor('eletrico')).not.toContain('combustivel');
    expect(categoriesFor('hibrido_plugin')).toEqual(
      expect.arrayContaining(['combustivel', 'recarga']),
    );
    expect(categoriesFor('hibrido')).not.toContain('recarga');
  });

  it('a categoria que o veículo não usa vira Outros', () => {
    expect(compatibleCategory('recarga', 'combustao')).toBe('outros');
    expect(compatibleCategory('combustivel', 'eletrico')).toBe('outros');
    expect(compatibleCategory('recarga', 'hibrido_plugin')).toBe('recarga');
    expect(compatibleCategory('manutencao', 'eletrico')).toBe('manutencao');
  });
});
