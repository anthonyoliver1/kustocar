import { costPerKmCents } from '../costs';

describe('costPerKmCents', () => {
  it('divide o total pago pelos km rodados', () => {
    expect(costPerKmCents(21000, 420)).toBe(50);
  });

  it('sem km rodados, não calcula', () => {
    expect(costPerKmCents(21000, 0)).toBeNull();
    expect(costPerKmCents(21000, null)).toBeNull();
  });
});
