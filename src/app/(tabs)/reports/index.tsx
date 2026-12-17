import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { ScreenAction } from '@/components/navigation/ScreenAction';
import { FuelPriceHistory } from '@/components/reports/FuelPriceHistory';
import { MonthComparison } from '@/components/reports/MonthComparison';
import { MonthlyBarChart } from '@/components/reports/MonthlyBarChart';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Columns } from '@/components/ui/Columns';
import { EmptyState } from '@/components/ui/EmptyState';
import { MoneyText } from '@/components/ui/MoneyText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { expensesQuery } from '@/db/repositories/expenses';
import { fuelPriceHistoryQuery } from '@/db/repositories/fuelings';
import type { Vehicle } from '@/db/schema';
import { groupColors, groupLabels } from '@/domain/categories';
import { formatKm, formatPercent } from '@/domain/format';
import type { FuelPricePoint } from '@/domain/fuelPrices';
import { usesFuel } from '@/domain/powertrain';
import { vehicleName } from '@/domain/labels';
import { reportPeriodLabel } from '@/domain/reportHtml';
import { buildReport, compareMonth, type ReportMonths } from '@/domain/reports';
import { exportReportPdf } from '@/export/reportPdf';
import { useActiveVehicle } from '@/hooks/useActiveVehicle';
import { useIsWide } from '@/hooks/useLayout';
import { fonts, spacing, typography } from '@/theme/tokens';

const periodOptions = [
  { value: '3', label: '3 meses' },
  { value: '6', label: '6 meses' },
  { value: '12', label: '12 meses' },
] as const satisfies readonly { value: `${ReportMonths}`; label: string }[];

export default function RelatoriosScreen() {
  const { vehicles, activeVehicle } = useActiveVehicle();
  const wide = useIsWide();
  // Veículo do relatório: começa no ativo e troca pelos chips, sem mudar o veículo ativo.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const vehicle = vehicles.find((item) => item.id === selectedId) ?? activeVehicle;
  const today = useMemo(() => new Date(), []);
  const [period, setPeriod] = useState<`${ReportMonths}`>('6');
  // Sem veículo, a consulta usa um id que não existe e volta vazia.
  const { data: expenses } = useLiveQuery(expensesQuery(vehicle?.id ?? -1), [vehicle?.id]);
  const { data: fuelPrices } = useLiveQuery(fuelPriceHistoryQuery(vehicle?.id ?? -1), [
    vehicle?.id,
  ]);
  const months = Number(period) as ReportMonths;
  const report = buildReport(expenses, today, months);

  // Exporta só o que está na tela (veículo e período); a exportação completa fica em Ajustes.
  const confirmExport = (current: Vehicle) => {
    const vehicleLabel = `${vehicleName(current)} · ${current.plate}`;
    Alert.alert(
      'Exportar relatório em PDF?',
      `Será exportado o que você está vendo na tela: ${vehicleLabel}, últimos ${months} meses (${reportPeriodLabel(report)}).\n\nPara exportar todos os dados, vá em Início › Ajustes (engrenagem no topo) › Seus dados.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Exportar',
          onPress: () => {
            exportReportPdf({ vehicleLabel, months, report }).catch(() =>
              Alert.alert('Não foi possível exportar', 'Tente de novo em instantes.'),
            );
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, wide && styles.contentWide]}
      >
        {vehicle && vehicles.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chips}
            accessibilityLabel="Veículo do relatório"
          >
            {vehicles.map((item) => (
              <Chip
                key={item.id}
                label={vehicleName(item)}
                selected={item.id === vehicle.id}
                onPress={() => setSelectedId(item.id)}
              />
            ))}
          </ScrollView>
        ) : null}
        {vehicle ? (
          <Report
            vehicle={vehicle}
            showName={vehicles.length <= 1}
            report={report}
            expenses={expenses}
            fuelPrices={fuelPrices}
            today={today}
            wide={wide}
            period={period}
            onPeriodChange={setPeriod}
          />
        ) : (
          <EmptyState
            icon="bar_chart"
            title="Sem relatórios ainda"
            description="Cadastre um veículo e lance despesas para ver os gastos por mês e por categoria."
            action={{
              label: 'Cadastrar veículo',
              icon: 'add',
              onPress: () => router.push('/vehicle/new'),
            }}
          />
        )}
      </ScrollView>
      {/* Sem despesas no período não há o que exportar. */}
      {vehicle && report.totalCents > 0 ? (
        <ScreenAction
          label="Exportar relatório"
          iosIcon="arrow.up.doc.fill"
          icon="file_export"
          onPress={() => confirmExport(vehicle)}
        />
      ) : null}
    </Screen>
  );
}

type ReportExpenses = Parameters<typeof buildReport>[0];

type ReportProps = {
  vehicle: Vehicle;
  showName: boolean;
  report: ReturnType<typeof buildReport>;
  expenses: ReportExpenses;
  fuelPrices: readonly FuelPricePoint[];
  today: Date;
  wide: boolean;
  period: `${ReportMonths}`;
  onPeriodChange: (period: `${ReportMonths}`) => void;
};

function Report({
  vehicle,
  showName,
  report,
  expenses,
  fuelPrices,
  today,
  wide,
  period,
  onPeriodChange,
}: ReportProps) {
  return (
    <>
      {/* Com mais de um veículo, os chips já mostram qual é. */}
      {showName ? (
        <Text variant="caption" color="textMuted">
          {vehicleName(vehicle)}
        </Text>
      ) : null}
      <SegmentedControl options={periodOptions} value={period} onChange={onPeriodChange} />

      {report.totalCents === 0 ? (
        <EmptyState
          icon="bar_chart"
          title="Nenhuma despesa no período"
          description={`${vehicleName(vehicle)} não tem gastos nos últimos ${period} meses. Escolha um período maior ou lance uma despesa.`}
        />
      ) : (
        <ReportContent report={report} expenses={expenses} today={today} wide={wide} />
      )}
      {usesFuel(vehicle.powertrain) ? <FuelPriceHistory points={fuelPrices} /> : null}
    </>
  );
}

/**
 * Totais, barras por mês, categorias, km e custo por km. Na tela larga, os totais ficam ao lado das
 * barras, e as categorias ao lado de km e custo por km. Tocar numa barra mostra, abaixo do gráfico,
 * os gastos daquele mês comparados com o mês anterior; tocar na mesma barra de novo oculta o quadro.
 */
function ReportContent({
  report,
  expenses,
  today,
  wide,
}: {
  report: ReturnType<typeof buildReport>;
  expenses: ReportExpenses;
  today: Date;
  wide: boolean;
}) {
  // Nenhum mês começa selecionado. Ao trocar de período, um mês que saiu do gráfico deixa de valer.
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = report.monthly.find((month) => month.key === selectedKey) ?? null;
  const comparison = selected ? compareMonth(expenses, selected.key, today) : null;
  const chart = (
    <MonthlyBarChart
      months={report.monthly}
      selectedKey={selected?.key ?? null}
      onSelect={(key) => setSelectedKey((current) => (current === key ? null : key))}
    />
  );

  const totals = (
    <>
      <View style={wide ? undefined : styles.flex}>
        <Text variant="caption" color="textMuted">
          Total no período
        </Text>
        <MoneyText cents={report.totalCents} variant="heading" style={styles.total} />
      </View>
      <View style={wide ? undefined : styles.flex}>
        <Text variant="caption" color="textMuted">
          Média mensal
        </Text>
        <MoneyText cents={report.averageCents} variant="heading" style={styles.total} />
      </View>
    </>
  );

  return (
    <>
      <Card>
        {wide ? (
          <View style={styles.summaryWide}>
            <View style={styles.totalsWide}>{totals}</View>
            <View style={styles.flex}>{chart}</View>
          </View>
        ) : (
          <>
            <View style={styles.row}>{totals}</View>
            {chart}
          </>
        )}
        {comparison ? (
          <MonthComparison comparison={comparison} />
        ) : (
          <Text variant="caption" color="textMuted" style={styles.hint}>
            Toque num mês para comparar com o anterior.
          </Text>
        )}
      </Card>

      <Columns
        wide={wide}
        left={
          <>
            <Text variant="heading">Por categoria</Text>
            <Card divided={report.groups.length > 0}>
              {report.groups.length === 0 ? (
                <Text color="textMuted">Nenhuma despesa no período.</Text>
              ) : (
                report.groups.map((item) => (
                  <View key={item.group} style={styles.category}>
                    <View style={styles.categoryHeader}>
                      <Text style={styles.flex}>{groupLabels[item.group]}</Text>
                      <Text variant="caption" color="textMuted">
                        {formatPercent(item.share * 100)}
                      </Text>
                      <MoneyText cents={item.cents} variant="label" style={styles.value} />
                    </View>
                    <ProgressBar
                      value={item.share}
                      color={groupColors[item.group]}
                      accessibilityLabel={`${groupLabels[item.group]}: ${formatPercent(item.share * 100)} do total`}
                    />
                  </View>
                ))
              )}
            </Card>
          </>
        }
        right={
          // Na tela larga, alinha com o cartão de categorias (abaixo do título dele).
          <View style={[styles.row, wide && styles.alignWithCard]}>
            <View style={styles.flex}>
              <Card>
                <Text variant="caption" color="textMuted">
                  Km rodados
                </Text>
                <Text variant="heading">{report.km === null ? '—' : formatKm(report.km)}</Text>
              </Card>
            </View>
            <View style={styles.flex}>
              <Card>
                <Text variant="caption" color="textMuted">
                  Custo por km
                </Text>
                {report.costPerKmCents === null ? (
                  <Text variant="heading">—</Text>
                ) : (
                  <MoneyText cents={report.costPerKmCents} variant="heading" />
                )}
              </Card>
            </View>
          </View>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl * 3,
  },
  contentWide: { paddingHorizontal: spacing.xxl },
  summaryWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xl,
  },
  totalsWide: { width: 170, gap: spacing.md },
  alignWithCard: { marginTop: typography.heading.lineHeight + spacing.lg },
  flex: { flex: 1 },
  chipScroll: { marginHorizontal: -spacing.lg, flexGrow: 0 },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  total: { fontFamily: fonts.groteskBold, fontSize: 26, lineHeight: 32 },
  row: { flexDirection: 'row', gap: spacing.md },
  category: { gap: spacing.sm, paddingVertical: spacing.md },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  value: { minWidth: 92, textAlign: 'right' },
  hint: { textAlign: 'center' },
});
