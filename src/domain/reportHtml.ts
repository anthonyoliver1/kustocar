import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale/pt-BR';

import { colors } from '@/theme/tokens';

import { groupColors, groupLabels } from './categories';
import { formatCents, formatKm, formatPercent } from './format';
import type { buildReport, ReportMonths } from './reports';

type Report = ReturnType<typeof buildReport>;

const palette = colors.light;

/** Texto seguro dentro do HTML (nome e placa vêm da pessoa). */
function escape(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** "junho de 2026 a novembro de 2026", a partir das chaves 'yyyy-MM' do primeiro e do último mês. */
export function reportPeriodLabel(report: Pick<Report, 'monthly'>): string {
  const month = (key: string) => format(parseISO(`${key}-01`), "MMMM 'de' yyyy", { locale: ptBR });
  const first = report.monthly[0];
  const last = report.monthly.at(-1);
  return first && last ? `${month(first.key)} a ${month(last.key)}` : '';
}

/**
 * Relatório em HTML para virar PDF (expo-print): o mesmo conteúdo da tela de Relatórios
 * (veículo, período, totais, barras por mês, categorias, km e custo por km), sem imagens externas.
 */
export function reportHtml(input: {
  vehicleLabel: string;
  months: ReportMonths;
  report: Report;
  generatedAt: Date;
}): string {
  const { vehicleLabel, months, report, generatedAt } = input;
  const max = Math.max(...report.monthly.map((month) => month.cents), 1);
  const last = report.monthly.length - 1;
  // Em 12 meses as colunas ficam estreitas e os valores se sobrepõem; aí só as barras.
  const showValues = report.monthly.length <= 6;

  const bars = report.monthly
    .map(
      (month, index) => `
        <div class="bar-col">
          <div class="bar-value">${showValues && month.cents > 0 ? escape(formatCents(month.cents)) : ''}</div>
          <div class="bar" style="height:${Math.round((month.cents / max) * 140)}px;background:${
            index === last ? palette.primary : palette.primarySoft
          }"></div>
        </div>`,
    )
    .join('');
  const labels = report.monthly
    .map((month) => `<div class="bar-label">${escape(month.label)}</div>`)
    .join('');

  const groups =
    report.groups.length === 0
      ? '<p class="muted">Nenhuma despesa no período.</p>'
      : report.groups
          .map(
            (item) => `
        <div class="group">
          <div class="row">
            <span class="grow">${escape(groupLabels[item.group])}</span>
            <span class="muted">${escape(formatPercent(item.share * 100))}</span>
            <strong class="value">${escape(formatCents(item.cents))}</strong>
          </div>
          <div class="track"><div style="width:${(item.share * 100).toFixed(1)}%;background:${
            palette[groupColors[item.group]]
          }"></div></div>
        </div>`,
          )
          .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  /* Margem no Android; no iOS ela vem da opção margins do expo-print. */
  @page { margin: 36px; }
  /* Sem isto o WebKit não imprime as cores de fundo (barras do gráfico e das categorias). */
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; color: ${palette.text}; margin: 0; font-size: 13px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 24px 0 8px; }
  .muted { color: ${palette.textMuted}; }
  .card { border: 1px solid ${palette.border}; border-radius: 12px; padding: 16px; }
  .totals { display: flex; gap: 16px; margin-bottom: 16px; }
  .totals > div, .stats > div { flex: 1; }
  .big { font-size: 22px; font-weight: 700; margin-top: 2px; }
  .chart { display: flex; align-items: flex-end; gap: 8px; height: 190px; border-bottom: 1px solid ${palette.border}; }
  .bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
  .bar { width: 70%; border-radius: 4px 4px 0 0; min-height: 1px; }
  .bar-value { font-size: 9px; color: ${palette.textMuted}; margin-bottom: 4px; white-space: nowrap; }
  .chart-labels { display: flex; gap: 8px; margin-top: 6px; }
  .bar-label { flex: 1; text-align: center; font-size: 11px; color: ${palette.textMuted}; }
  .group { padding: 8px 0; border-bottom: 1px solid ${palette.border}; }
  .group:last-child { border-bottom: none; }
  .row { display: flex; align-items: baseline; gap: 8px; }
  .grow { flex: 1; }
  .value { min-width: 90px; text-align: right; }
  .track { height: 6px; border-radius: 3px; background: ${palette.surface2}; margin-top: 6px; overflow: hidden; }
  .track > div { height: 100%; border-radius: 3px; }
  .stats { display: flex; gap: 16px; }
  .small { font-size: 10px; margin-top: 2px; }
</style>
</head>
<body>
  <h1>Relatório · ${escape(vehicleLabel)}</h1>
  <div class="muted">Últimos ${months} meses: ${escape(reportPeriodLabel(report))} (o mês atual vai até hoje)</div>
  <div class="muted small">Gerado pelo KustoCar em ${escape(format(generatedAt, "dd/MM/yyyy 'às' HH:mm"))}.</div>

  <h2>Gastos</h2>
  <div class="card">
    <div class="totals">
      <div><div class="muted">Total no período</div><div class="big">${escape(formatCents(report.totalCents))}</div></div>
      <div><div class="muted">Média mensal</div><div class="big">${escape(formatCents(report.averageCents))}</div></div>
    </div>
    <div class="chart">${bars}</div>
    <div class="chart-labels">${labels}</div>
  </div>

  <h2>Por categoria</h2>
  <div class="card">${groups}</div>

  <h2>Uso</h2>
  <div class="stats">
    <div class="card"><div class="muted">Km rodados</div><div class="big">${
      report.km === null ? '—' : escape(formatKm(report.km))
    }</div></div>
    <div class="card"><div class="muted">Custo por km</div><div class="big">${
      report.costPerKmCents === null ? '—' : escape(formatCents(report.costPerKmCents))
    }</div></div>
  </div>

</body>
</html>`;
}

/** Nome do arquivo: "kustocar-relatorio-polo-6-meses-2026-11-27.pdf". */
export function reportFileName(
  vehicleLabel: string,
  months: ReportMonths,
  generatedAt: Date,
): string {
  const slug = vehicleLabel
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `kustocar-relatorio-${slug || 'veiculo'}-${months}-meses-${format(generatedAt, 'yyyy-MM-dd')}.pdf`;
}
