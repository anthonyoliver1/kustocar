import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { formatFullDate, formatPriceMilli } from '@/domain/format';
import { fuelPriceSummaries, type FuelPricePoint } from '@/domain/fuelPrices';
import { fuelLabels } from '@/domain/labels';
import { quantityUnit } from '@/domain/fueling';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const COLLAPSED_ROWS = 5;

/** Preço pago por litro em cada compra, com o menor já destacado. Considera todo o histórico. */
export function FuelPriceHistory({ points }: { points: readonly FuelPricePoint[] }) {
  const { colors } = useTheme();
  const summaries = fuelPriceSummaries(points);
  const [chosen, setChosen] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const summary = summaries.find((item) => item.fuelType === chosen) ?? summaries[0];

  if (!summary) {
    return (
      <>
        <Text variant="heading">Preço do combustível</Text>
        <Card>
          <Text color="textMuted">
            Registre abastecimentos para acompanhar o preço pago por litro e ver o menor.
          </Text>
        </Card>
      </>
    );
  }

  const unit = quantityUnit(summary.fuelType);
  const { lowest, latest, highest, averageMilli, changeMilli, history } = summary;
  const rows = expanded ? history : history.slice(0, COLLAPSED_ROWS);

  return (
    <>
      <Text variant="heading">Preço do combustível</Text>
      {summaries.length > 1 ? (
        <View style={styles.chips} accessibilityLabel="Combustível">
          {summaries.map((item) => (
            <Chip
              key={item.fuelType}
              label={fuelLabels[item.fuelType]}
              selected={item.fuelType === summary.fuelType}
              onPress={() => {
                setChosen(item.fuelType);
                setExpanded(false);
              }}
            />
          ))}
        </View>
      ) : null}
      <Card variant="accent">
        <Text variant="caption" color="textMuted">
          {`Menor preço pago · ${fuelLabels[summary.fuelType]}`}
        </Text>
        <Text variant="heading">{`${formatPriceMilli(lowest.pricePerUnitMilli)}/${unit}`}</Text>
        <Text variant="caption" color="textMuted">
          {formatFullDate(lowest.date)}
          {lowest.place ? ` · ${lowest.place}` : ''}
        </Text>
      </Card>
      <View style={styles.stats}>
        <Stat
          label="Último"
          value={formatPriceMilli(latest.pricePerUnitMilli)}
          hint={
            changeMilli === null || changeMilli === 0
              ? undefined
              : `${changeMilli > 0 ? '+' : '−'}${formatPriceMilli(Math.abs(changeMilli))}`
          }
          hintColor={changeMilli !== null && changeMilli > 0 ? colors.danger : colors.success}
        />
        <Stat label="Média" value={formatPriceMilli(averageMilli)} />
        <Stat label="Maior" value={formatPriceMilli(highest.pricePerUnitMilli)} />
      </View>
      <Card divided>
        {rows.map((point, index) => (
          <View key={`${point.date}-${index}`} style={styles.row}>
            <View style={styles.flex}>
              <Text>{formatFullDate(point.date)}</Text>
              {point.place ? (
                <Text variant="caption" color="textMuted">
                  {point.place}
                </Text>
              ) : null}
            </View>
            <Text
              variant="label"
              style={
                point.pricePerUnitMilli === lowest.pricePerUnitMilli
                  ? { color: colors.success }
                  : undefined
              }
            >
              {`${formatPriceMilli(point.pricePerUnitMilli)}/${unit}`}
            </Text>
          </View>
        ))}
      </Card>
      {history.length > COLLAPSED_ROWS ? (
        <Button
          label={expanded ? 'Ver menos' : `Ver as ${history.length} compras`}
          variant="dashed"
          onPress={() => setExpanded((value) => !value)}
        />
      ) : null}
    </>
  );
}

function Stat({
  label,
  value,
  hint,
  hintColor,
}: {
  label: string;
  value: string;
  hint?: string;
  hintColor?: string;
}) {
  return (
    <View style={styles.flex}>
      <Card>
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        <Text variant="label">{value}</Text>
        {hint ? (
          <Text variant="caption" style={{ color: hintColor }}>
            {hint}
          </Text>
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
});
