import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { formatCents } from '@/domain/format';
import type { MonthTotal } from '@/domain/reports';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const HEIGHT = 150;
const MAX_BAR_WIDTH = 32;

type MonthlyBarChartProps = {
  months: readonly MonthTotal[];
  /** Mês em destaque ('yyyy-MM'); null quando nenhum está selecionado. */
  selectedKey: string | null;
  onSelect: (key: string) => void;
};

/**
 * Barras mensais desenhadas em SVG. Tocar numa barra (ou no nome do mês) chama `onSelect` com o mês;
 * sem mês selecionado, todas as barras têm a mesma cor.
 */
export function MonthlyBarChart({ months, selectedKey, onSelect }: MonthlyBarChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const gap = months.length > 6 ? spacing.xs : spacing.md;
  const slot = (width - gap * (months.length - 1)) / months.length;
  const barWidth = Math.max(Math.min(slot, MAX_BAR_WIDTH), 0);
  const max = Math.max(...months.map((month) => month.cents), 0);

  return (
    <View style={styles.container}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            {months.map((month, index) => {
              const height = max > 0 ? (month.cents / max) * (HEIGHT - 1) : 0;
              const x = index * (slot + gap) + (slot - barWidth) / 2;
              return (
                <Rect
                  key={month.key}
                  x={x}
                  y={HEIGHT - 1 - height}
                  width={barWidth}
                  height={height}
                  rx={Math.min(4, height / 2)}
                  fill={
                    selectedKey === null || month.key === selectedKey
                      ? colors.primary
                      : colors.primarySoft
                  }
                />
              );
            })}
            <Line
              x1={0}
              x2={width}
              y1={HEIGHT - 0.5}
              y2={HEIGHT - 0.5}
              stroke={colors.border}
              strokeWidth={1}
            />
          </Svg>
        ) : (
          <View style={{ height: HEIGHT }} />
        )}
      </View>
      <View style={[styles.labels, { gap }]}>
        {months.map((month) => (
          <Text
            key={month.key}
            variant="caption"
            color={month.key === selectedKey ? 'text' : 'textMuted'}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.label}
          >
            {month.label}
          </Text>
        ))}
      </View>
      {/* Uma área de toque por mês, da altura do gráfico com o nome: barras baixas também são fáceis de tocar. */}
      <View style={[StyleSheet.absoluteFill, styles.labels, { gap }]}>
        {months.map((month) => (
          <Pressable
            key={month.key}
            accessibilityRole="button"
            accessibilityLabel={`${month.label} ${formatCents(month.cents)}`}
            accessibilityHint={
              month.key === selectedKey
                ? 'Oculta a comparação com o mês anterior'
                : 'Mostra os gastos do mês comparados com o mês anterior'
            }
            accessibilityState={{ selected: month.key === selectedKey }}
            onPress={() => onSelect(month.key)}
            style={styles.flex}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  labels: { flexDirection: 'row' },
  label: { flex: 1, textAlign: 'center' },
  flex: { flex: 1 },
});
