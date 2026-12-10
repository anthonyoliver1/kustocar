import { digitsToNumber, maskKm, maskMoney, parseCents, parseDecimal, parseMilli } from '../input';

describe('digitsToNumber', () => {
  it('lê só os dígitos', () => {
    expect(digitsToNumber('R$ 389,00')).toBe(38900);
    expect(digitsToNumber('48.102')).toBe(48102);
  });

  it('vazio vira null', () => {
    expect(digitsToNumber('R$ ')).toBeNull();
  });
});

describe('parseDecimal', () => {
  it('aceita vírgula ou ponto decimal', () => {
    expect(parseDecimal('47,5')).toBe(47.5);
    expect(parseDecimal('52')).toBe(52);
    expect(parseDecimal('47.5')).toBe(47.5);
    expect(parseDecimal('1.234,5')).toBe(1234.5);
  });

  it('centavos e milésimos', () => {
    expect(parseCents('163,54')).toBe(16354);
    expect(parseMilli('6,299')).toBe(6299);
    expect(parseMilli('')).toBeNull();
  });

  it('inválido ou vazio vira null', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });
});

describe('maskMoney', () => {
  /** Digita um caractere por vez no fim do campo, como no aparelho. */
  const type = (keys: string) => [...keys].reduce((text, key) => maskMoney(text + key), '');
  const backspace = (text: string) => maskMoney(text.slice(0, -1));

  it('preenche os centavos da direita', () => {
    expect(type('5')).toBe('0,05');
    expect(type('59')).toBe('0,59');
    expect(type('599')).toBe('5,99');
    expect(type('123456')).toBe('1.234,56');
  });

  it('apagar volta um dígito, até ficar vazio', () => {
    expect(backspace('5,99')).toBe('0,59');
    expect(backspace('120,00')).toBe('12,00');
    expect(backspace('0,05')).toBe('');
    expect(type('0')).toBe('');
  });

  it('ignora o que não é número e limita o tamanho', () => {
    expect(type('5,9.9')).toBe('5,99');
    expect(type('12345678901')).toBe('12.345.678,90');
  });

  it('o resultado é lido de volta com o mesmo valor', () => {
    expect(parseCents(type('123456'))).toBe(123456);
    expect(parseMilli(type('599'))).toBe(5990);
  });

  it('um preço salvo com três casas passa a ter duas ao apagar a última', () => {
    expect(backspace('5,999')).toBe('5,99');
  });
});

describe('maskKm', () => {
  const type = (keys: string) => [...keys].reduce((text, key) => maskKm(text + key), '');

  it('põe o ponto de milhar enquanto a pessoa digita', () => {
    expect(type('483')).toBe('483');
    expect(type('4832')).toBe('4.832');
    expect(type('48320')).toBe('48.320');
    expect(type('1234567')).toBe('1.234.567');
  });

  it('apagar tira um dígito e reposiciona o ponto', () => {
    expect(maskKm('48.32')).toBe('4.832');
    expect(maskKm('')).toBe('');
  });

  it('aceita 0, ignora o que não é número e limita a 7 dígitos', () => {
    expect(type('0')).toBe('0');
    expect(type('05')).toBe('5');
    expect(type('48,3x20')).toBe('48.320');
    expect(type('12345678')).toBe('1.234.567');
    expect(digitsToNumber(type('48320'))).toBe(48320);
  });
});
