import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatPercent, formatPriceMilli } from '@/domain/format';
import { ethanolVsGasoline } from '@/domain/fueling';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type EthanolGasolineCardProps = {
  ethanolMilli: number | null;
  gasolineMilli: number | null;
};

/** A barra vai de 50% a 90% da gasolina; o limite de 70% fica no meio. */
const BAR_MIN = 0.5;
const BAR_RANGE = 0.4;

export function EthanolGasolineCard({ ethanolMilli, gasolineMilli }: EthanolGasolineCardProps) {
  const result =
    ethanolMilli && gasolineMilli ? ethanolVsGasoline(ethanolMilli, gasolineMilli) : null;

  return (
    <Card>
      <View style={styles.header}>
        <Text variant="label" style={styles.flex}>
          Etanol ou gasolina?
        </Text>
        {result ? (
          <Badge
            tone={result.ethanolPays ? 'success' : 'primary'}
            label={result.ethanolPays ? 'Etanol compensa' : 'Gasolina compensa'}
          />
        ) : null}
      </View>
      {result && ethanolMilli && gasolineMilli ? (
        <>
          <Gauge
            position={(result.ratio - BAR_MIN) / BAR_RANGE}
            accessibilityLabel={`Etanol custa ${formatPercent(result.ratio * 100)} da gasolina`}
          />
          <View style={styles.scale}>
            <Text variant="caption" color="textMuted">
              50%
            </Text>
            <Text variant="caption" color="textMuted">
              limite 70%
            </Text>
            <Text variant="caption" color="textMuted">
              90%
            </Text>
          </View>
          <Text variant="caption" color="textMuted">
            Etanol a {formatPriceMilli(ethanolMilli)} custa {formatPercent(result.ratio * 100)} da
            gasolina ({formatPriceMilli(gasolineMilli)}). Até 70%, o etanol rende mais por real.
          </Text>
        </>
      ) : (
        <Text variant="caption" color="textMuted">
          Informe os preços do etanol e da gasolina para comparar.
        </Text>
      )}
    </Card>
  );
}

/** Faixa de 50% a 90%: verde até o limite de 70% (meio), traço no limite e bolinha na proporção atual. */
function Gauge({ position, accessibilityLabel }: { position: number; accessibilityLabel: string }) {
  const { colors } = useTheme();
  const left = `${Math.round(Math.min(Math.max(position, 0), 1) * 100)}%` as const;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={styles.gauge}
    >
      <View style={[styles.track, { backgroundColor: colors.surface2 }]}>
        <View style={[styles.okZone, { backgroundColor: colors.successSoft }]} />
      </View>
      <View style={[styles.limit, { backgroundColor: colors.textMuted }]} />
      <View
        style={[styles.marker, { left, backgroundColor: colors.text, borderColor: colors.surface }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  gauge: { height: 18, justifyContent: 'center' },
  track: { height: 8, borderRadius: radius.chip, overflow: 'hidden' },
  okZone: { width: '50%', height: '100%' },
  limit: { position: 'absolute', left: '50%', width: 2, height: 18, marginLeft: -1 },
  marker: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    borderWidth: 3,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
});
