import { categoryGroup, totalsByGroup } from '../categories';

describe('grupos de categoria', () => {
  it('agrupa impostos e pedágio, e o restante em outros', () => {
    expect(categoryGroup('ipva')).toBe('taxes');
    expect(categoryGroup('licenciamento')).toBe('taxes');
    expect(categoryGroup('pedagio')).toBe('taxes');
    expect(categoryGroup('multa')).toBe('other');
    expect(categoryGroup('lavagem')).toBe('other');
  });

  it('soma os totais por grupo na ordem fixa', () => {
    const totals = totalsByGroup([
      { category: 'combustivel', amountCents: 1000 },
      { category: 'recarga', amountCents: 400 },
      { category: 'pedagio', amountCents: 300 },
      { category: 'ipva', amountCents: 200 },
      { category: 'lavagem', amountCents: 50 },
    ]);
    expect(totals).toEqual([
      { group: 'fuel', cents: 1000 },
      { group: 'charge', cents: 400 },
      { group: 'maintenance', cents: 0 },
      { group: 'insurance', cents: 0 },
      { group: 'taxes', cents: 500 },
      { group: 'other', cents: 50 },
    ]);
  });
});
