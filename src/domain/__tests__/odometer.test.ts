import { checkOdometer, kmDriven } from '../odometer';

describe('kmDriven', () => {
  it('subtrai o odômetro do abastecimento anterior', () => {
    expect(kmDriven(10500, 10080)).toBe(420);
  });

  it('sem registro anterior, não calcula', () => {
    expect(kmDriven(10500, null)).toBeNull();
  });
});

describe('checkOdometer', () => {
  it('bloqueia valor menor que o último registro', () => {
    expect(checkOdometer(9999, 10000)).toBe('below_last');
  });

  it('aceita valor igual ao último registro', () => {
    expect(checkOdometer(10000, 10000)).toBe('ok');
  });

  it('aceita salto de exatamente 2.000 km', () => {
    expect(checkOdometer(12000, 10000)).toBe('ok');
  });

  it('pede confirmação para salto acima de 2.000 km', () => {
    expect(checkOdometer(12001, 10000)).toBe('needs_confirmation');
  });
});
