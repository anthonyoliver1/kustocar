import { StyleSheet, View } from 'react-native';

import { ChangeBadge } from '@/components/ui/ChangeBadge';
import { MoneyText } from '@/components/ui/MoneyText';
import { Text } from '@/components/ui/Text';
import { groupColors, groupLabels } from '@/domain/categories';
import { formatCents } from '@/domain/format';
import type { MonthComparison as Comparison } from '@/domain/reports';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Gastos do mês tocado no gráfico, ao lado dos do mês anterior: total, diferença e cada categoria. */
export function MonthComparison({ comparison }: { comparison: Comparison }) {
  const { colors } = useTheme();
  const { label, shortLabel, previousLabel, cents, previousCents, change, ongoing, groups } =
    comparison;
  const difference = cents - previousCents;

  return (
    <View
      style={[styles.container, { borderTopColor: colors.border }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.header}>
        <Text variant="label" color="textMuted" style={styles.flex}>
          Gastos em {label}
        </Text>
        {change === null ? null : (
          <ChangeBadge change={change} previousMonthShort={previousLabel} />
        )}
      </View>
      <MoneyText cents={cents} variant="heading" />
      <Text variant="caption" color="textMuted">
        {ongoing ? 'Até hoje · ' : ''}
        {previousCents === 0
          ? `Sem gastos em ${previousLabel}`
          : `${formatCents(previousCents)} em ${previousLabel}` +
            (difference === 0
              ? ''
              : ` · ${formatCents(Math.abs(difference))} ${difference > 0 ? 'a mais' : 'a menos'}`)}
      </Text>

      {groups.length > 0 ? (
        <View style={styles.groups}>
          <View style={styles.row}>
            <View style={styles.dot} />
            <Text variant="caption" color="textMuted" style={styles.flex}>
              Categoria
            </Text>
            <Text variant="caption" color="textMuted" style={styles.value}>
              {shortLabel}
            </Text>
            <Text variant="caption" color="textMuted" style={styles.value}>
              {previousLabel}
            </Text>
          </View>
          {groups.map((item) => (
            <View
              key={item.group}
              style={styles.row}
              accessible
              accessibilityLabel={`${groupLabels[item.group]}: ${formatCents(item.cents)}; em ${previousLabel}, ${formatCents(item.previousCents)}`}
            >
              <View style={[styles.dot, { backgroundColor: colors[groupColors[item.group]] }]} />
              <Text variant="caption" style={styles.flex} numberOfLines={1}>
                {groupLabels[item.group]}
              </Text>
              <MoneyText
                cents={item.cents}
                variant="label"
                numberOfLines={1}
                style={[styles.value, styles.money]}
              />
              <MoneyText
                cents={item.previousCents}
                variant="caption"
                color="textMuted"
                numberOfLines={1}
                style={[styles.value, styles.money]}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  groups: { marginTop: spacing.sm, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 2 },
  value: { minWidth: 88, textAlign: 'right' },
  money: { fontVariant: ['tabular-nums'] },
});
