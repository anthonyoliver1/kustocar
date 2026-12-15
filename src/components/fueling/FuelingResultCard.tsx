import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { MoneyText } from '@/components/ui/MoneyText';
import { Text } from '@/components/ui/Text';
import { formatConsumption, formatKm, formatPercent } from '@/domain/format';
import type { EnergyKind, fuelingPreview } from '@/domain/fueling';
import { spacing } from '@/theme/tokens';

import { energyCopy } from './energyCopy';

type FuelingResultCardProps = {
  energy: EnergyKind;
  /** Tanque cheio ou carga completa. */
  fullTank: boolean;
  preview: ReturnType<typeof fuelingPreview>;
};

/** Consumo, custo por km, autonomia e comparação com a média do abastecimento (ou recarga) em edição. */
export function FuelingResultCard({ energy, fullTank, preview }: FuelingResultCardProps) {
  if (!fullTank) {
    return (
      <Text variant="caption" color="textMuted">
        {energyCopy[energy].partial}
      </Text>
    );
  }

  return (
    <Card variant="secondary">
      <View style={styles.stats}>
        <Stat label="Consumo">
          <Text variant="heading" color="primary" numberOfLines={1} adjustsFontSizeToFit>
            {preview.consumption === null ? '—' : formatConsumption(preview.consumption, energy)}
          </Text>
        </Stat>
        <Stat label="Custo/km">
          {preview.costPerKmCents === null ? (
            <Text variant="heading">—</Text>
          ) : (
            <MoneyText cents={preview.costPerKmCents} variant="heading" />
          )}
        </Stat>
        <Stat label="Autonomia">
          <Text variant="heading">
            {preview.autonomyKm === null ? '—' : formatKm(Math.round(preview.autonomyKm))}
          </Text>
        </Stat>
      </View>
      <Text variant="caption">{comparisonText(preview, energy)}</Text>
    </Card>
  );
}

function comparisonText(
  { comparison, consumption, km }: ReturnType<typeof fuelingPreview>,
  energy: EnergyKind,
): string {
  if (consumption === null) return energyCopy[energy].noPrevious;
  if (!comparison) return energyCopy[energy].firstCycle;
  const average = formatConsumption(comparison.average, energy);
  const distance = km === null ? '' : ` em ${formatKm(km)} rodados`;
  if (Math.abs(comparison.diffPercent) < 1) return `Na sua média (${average})${distance}.`;
  const direction = comparison.diffPercent > 0 ? 'melhor' : 'pior';
  return `${formatPercent(comparison.diffPercent)} ${direction} que sua média (${average})${distance}.`;
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.stat}>
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, gap: 2 },
});
