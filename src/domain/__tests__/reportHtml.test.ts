import { buildReport } from '../reports';
import { reportFileName, reportHtml, reportPeriodLabel } from '../reportHtml';

const today = new Date(2026, 10, 27, 9, 30);
const report = buildReport(
  [
    {
      date: '2026-11-10T10:00',
      amountCents: 20_000,
      category: 'combustivel',
      odometerKm: 10_500,
    },
    {
      date: '2026-10-05T10:00',
      amountCents: 10_000,
      category: 'manutencao',
      odometerKm: 10_000,
    },
  ],
  today,
  3,
);

describe('reportHtml', () => {
  it('traz veículo, período, totais, categorias e data de geração', () => {
    const html = reportHtml({
      vehicleLabel: 'Polo · RIO2A23',
      months: 3,
      report,
      generatedAt: today,
    });
    expect(html).toContain('Relatório · Polo · RIO2A23');
    expect(html).toContain('Últimos 3 meses: setembro de 2026 a novembro de 2026');
    expect(html).toContain('R$&nbsp;300,00'.replace('&nbsp;', ' '));
    expect(html).toContain('Combustível');
    expect(html).toContain('Manutenção');
    expect(html).toContain('Gerado pelo KustoCar em 27/11/2026 às 09:30');
  });

  it('escapa o texto vindo da pessoa', () => {
    const html = reportHtml({
      vehicleLabel: '<b>Meu</b> & "carro"',
      months: 3,
      report,
      generatedAt: today,
    });
    expect(html).not.toContain('<b>Meu</b>');
    expect(html).toContain('&#60;b&#62;Meu&#60;/b&#62; &#38; &#34;carro&#34;');
  });

  it('período do relatório', () => {
    expect(reportPeriodLabel(report)).toBe('setembro de 2026 a novembro de 2026');
  });
});

describe('reportFileName', () => {
  it('nome sem acentos nem espaços', () => {
    expect(reportFileName('Honda CG 160 Fan', 6, today)).toBe(
      'kustocar-relatorio-honda-cg-160-fan-6-meses-2026-11-27.pdf',
    );
    expect(reportFileName('Fusca Ônix', 12, today)).toBe(
      'kustocar-relatorio-fusca-onix-12-meses-2026-11-27.pdf',
    );
  });
});
