import { dueOccurrences, occurrenceDate } from '../recurrence';

describe('recurrence', () => {
  it('conta cada repetição da data original, sem deixar o dia escorregar', () => {
    expect(occurrenceDate('2026-01-31T09:00', 'mensal', 1)).toBe('2026-02-28T09:00');
    expect(occurrenceDate('2026-01-31T09:00', 'mensal', 2)).toBe('2026-03-31T09:00');
    expect(occurrenceDate('2026-01-15T09:00', 'trimestral', 1)).toBe('2026-04-15T09:00');
    expect(occurrenceDate('2026-01-15T09:00', 'anual', 1)).toBe('2027-01-15T09:00');
  });

  it('gera só as repetições vencidas depois da última já lançada', () => {
    const now = new Date(2026, 3, 20, 12, 0);
    expect(dueOccurrences('2026-01-15T09:00', 'mensal', null, now)).toEqual([
      '2026-02-15T09:00',
      '2026-03-15T09:00',
      '2026-04-15T09:00',
    ]);
    expect(dueOccurrences('2026-01-15T09:00', 'mensal', '2026-04-15T09:00', now)).toEqual([]);
    expect(dueOccurrences('2026-01-15T09:00', 'mensal', '2026-02-15T09:00', now)).toEqual([
      '2026-03-15T09:00',
      '2026-04-15T09:00',
    ]);
  });

  it('uma cópia apagada no meio não é recriada nem repete as seguintes', () => {
    // O marcador já está em abril: apagar a cópia de fevereiro não muda o que falta gerar.
    const now = new Date(2026, 3, 20, 12, 0);
    expect(dueOccurrences('2026-01-15T09:00', 'mensal', '2026-04-15T09:00', now)).toEqual([]);
    expect(
      dueOccurrences('2026-01-15T09:00', 'mensal', '2026-04-15T09:00', new Date(2026, 4, 16)),
    ).toEqual(['2026-05-15T09:00']);
  });

  it('mudar a data da original continua do marcador, sem buraco nem repetição', () => {
    const now = new Date(2026, 5, 20, 12, 0);
    // Original corrigida para 01/02, com cópias até 15/03: segue pelas datas novas depois do marcador.
    expect(dueOccurrences('2026-02-01T09:00', 'mensal', '2026-03-15T09:00', now)).toEqual([
      '2026-04-01T09:00',
      '2026-05-01T09:00',
      '2026-06-01T09:00',
    ]);
    // Original adiada para depois do marcador: conta da data nova.
    expect(dueOccurrences('2026-05-10T09:00', 'mensal', '2026-03-15T09:00', now)).toEqual([
      '2026-06-10T09:00',
    ]);
  });

  it('não gera repetição futura', () => {
    expect(dueOccurrences('2026-04-10T09:00', 'anual', null, new Date(2026, 11, 16))).toEqual([]);
  });
});
