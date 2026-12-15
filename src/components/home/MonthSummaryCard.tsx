import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChangeBadge } from '@/components/ui/ChangeBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { MoneyText } from '@/components/ui/MoneyText';
import { StackedBar } from '@/components/ui/StackedBar';
import { Text } from '@/components/ui/Text';
import { groupColors, groupLabels, type CategoryGroup } from '@/domain/categories';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type MonthSummaryCardProps = {
  monthName: string;
  previousMonthShort: string;
  totalCents: number;
  groups: { group: CategoryGroup; cents: number }[];
  change: number | null;
};

/**
 * Largura mínima da legenda para ficar em duas colunas. Abaixo disso, cada metade não cabe
 * a maior palavra ("Combustível", "Manutenção") ao lado do valor, e a palavra quebrava no meio.
 */
const LEGEND_TWO_COLUMNS_MIN_WIDTH = 360;

export function MonthSummaryCard({
  monthName,
  previousMonthShort,
  totalCents,
  groups,
  change,
}: MonthSummaryCardProps) {
  const visible = groups.filter((item) => item.cents > 0);
  // A legenda mede a própria largura: cartão estreito (celular, dobrável fechado ou coluna da tela
  // larga) fica com uma coluna; com espaço, duas.
  const [legendWidth, setLegendWidth] = useState<number | null>(null);
  const oneColumn = legendWidth !== null && legendWidth < LEGEND_TWO_COLUMNS_MIN_WIDTH;

  return (
    <Card>
      <View style={styles.header}>
        <Text variant="label" color="textMuted" style={styles.flex}>
          Gastos em {monthName}
        </Text>
        {change === null ? null : (
          <ChangeBadge change={change} previousMonthShort={previousMonthShort} />
        )}
      </View>
      <MoneyText cents={totalCents} />
      {visible.length === 0 ? (
        <EmptyState
          size="compact"
          icon="pie_chart"
          title={`Nenhuma despesa em ${monthName}`}
          description="Os gastos do mês aparecem aqui, divididos por categoria."
        />
      ) : (
        <>
          <StackedBar
            accessibilityLabel="Divisão dos gastos por categoria"
            segments={visible.map((item) => ({
              value: item.cents,
              color: groupColors[item.group],
            }))}
          />
          <View
            style={styles.legend}
            onLayout={(event) => setLegendWidth(event.nativeEvent.layout.width)}
          >
            {visible.map((item) => (
              <LegendItem
                key={item.group}
                group={item.group}
                cents={item.cents}
                fullWidth={oneColumn}
              />
            ))}
          </View>
        </>
      )}
    </Card>
  );
}

function LegendItem({
  group,
  cents,
  fullWidth,
}: {
  group: CategoryGroup;
  cents: number;
  fullWidth: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.legendItem, fullWidth && styles.legendItemFull]}>
      <View style={[styles.dot, { backgroundColor: colors[groupColors[group]] }]} />
      <Text variant="caption" color="textMuted" style={styles.flex}>
        {groupLabels[group]}
      </Text>
      <MoneyText cents={cents} variant="label" numberOfLines={1} style={styles.legendValue} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  legendItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: spacing.sm,
  },
  legendItemFull: { width: '100%', paddingRight: 0 },
  legendValue: { fontSize: 13, lineHeight: 18 },
  dot: { width: 8, height: 8, borderRadius: 2 },
});
