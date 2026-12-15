import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListRow } from '@/components/ui/ListRow';
import { MoneyText } from '@/components/ui/MoneyText';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Text } from '@/components/ui/Text';
import type { Vehicle } from '@/db/schema';
import { dueStatusText, dueWhenText, type DueItem } from '@/domain/dueItems';
import { formatKm } from '@/domain/format';
import type { EnergyKind } from '@/domain/fueling';
import { powertrainLabels, vehicleName } from '@/domain/labels';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { ConsumptionText } from './ConsumptionText';
import { VehicleTile } from './VehicleTile';

/** Ano, placa e motorização (exceto combustão), como no card do celular. */
function vehicleMeta(vehicle: Vehicle): string {
  const powertrain =
    vehicle.powertrain === 'combustao' ? '' : ` · ${powertrainLabels[vehicle.powertrain]}`;
  return `${vehicle.yearManufacture}/${vehicle.yearModel} · ${vehicle.plate}${powertrain}`;
}

type VehicleListRowProps = {
  vehicle: Vehicle;
  active: boolean;
  selected: boolean;
  onPress: () => void;
};

/** Linha da lista de veículos na tela larga: tocar mostra o veículo no painel ao lado. */
export function VehicleListRow({ vehicle, active, selected, onPress }: VehicleListRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityHint="Mostra o veículo ao lado"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
        },
        pressed && styles.pressed,
      ]}
    >
      <VehicleTile vehicle={vehicle} background="surface2" size={44} />
      <View style={styles.flex}>
        <View style={styles.nameRow}>
          <Text variant="label" style={styles.shrink}>
            {vehicleName(vehicle)}
          </Text>
          {active ? (
            <View>
              <Badge tone="primary" label="Ativo" />
            </View>
          ) : null}
        </View>
        <Text variant="caption" color="textMuted">
          {vehicleMeta(vehicle)}
        </Text>
      </View>
    </Pressable>
  );
}

type VehicleDetailPanelProps = {
  vehicle: Vehicle;
  active: boolean;
  monthCents: number;
  /** km/l e km/kWh; o que a motorização não usa fica null. */
  consumption: Record<EnergyKind, number | null>;
  costPerKmCents: number | null;
  /** Vencimentos em aberto do veículo, na ordem da tela Vencimentos. */
  dueItems: DueItem[];
  today: Date;
  onMakeActive: () => void;
  onEdit: () => void;
  onRemove: () => void;
};

/** Painel ao lado da lista (tela larga): ações, números do veículo e os vencimentos em aberto. */
export function VehicleDetailPanel({
  vehicle,
  active,
  monthCents,
  consumption,
  costPerKmCents,
  dueItems,
  today,
  onMakeActive,
  onEdit,
  onRemove,
}: VehicleDetailPanelProps) {
  return (
    <>
      <View style={styles.titleRow}>
        {vehicle.photoUri ? (
          <VehicleTile vehicle={vehicle} background="surface2" size={96} />
        ) : null}
        <View style={styles.titleBlock}>
          <Text variant="heading">{vehicleName(vehicle)}</Text>
          <Text variant="caption" color="textMuted">
            {vehicleMeta(vehicle)}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        {active ? null : <Button label="Tornar ativo" onPress={onMakeActive} />}
        <Button label="Editar" variant="secondary" onPress={onEdit} />
        <Button label="Remover" variant="outlineDestructive" onPress={onRemove} />
      </View>

      <View style={styles.stats}>
        <Stat label="Odômetro">
          <Text variant="heading">{formatKm(vehicle.odometerKm)}</Text>
        </Stat>
        <Stat label="Este mês">
          <MoneyText cents={monthCents} variant="heading" />
        </Stat>
      </View>
      <View style={styles.stats}>
        <Stat label="Consumo">
          <ConsumptionText
            powertrain={vehicle.powertrain}
            consumption={consumption}
            variant="heading"
          />
        </Stat>
        <Stat label="Custo por km">
          {costPerKmCents === null ? (
            <Text variant="heading">—</Text>
          ) : (
            <MoneyText cents={costPerKmCents} variant="heading" />
          )}
        </Stat>
      </View>

      <SectionTitle>Vencimentos</SectionTitle>
      <Card divided={dueItems.length > 0}>
        {dueItems.length === 0 ? (
          <Text color="textMuted">Nenhum vencimento em aberto.</Text>
        ) : (
          dueItems.map((item) => (
            <ListRow
              key={item.key}
              title={item.title}
              subtitle={dueWhenText(item, vehicle.odometerKm, today)}
              trailing={
                <View>
                  <Badge
                    tone={item.group === 'later' ? 'neutral' : 'warning'}
                    label={dueStatusText(item, vehicle.odometerKm, today)}
                  />
                </View>
              }
            />
          ))
        )}
      </Card>
    </>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.flex}>
      <Card>
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        {children}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
  },
  pressed: { opacity: 0.7 },
  flex: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  shrink: { flexShrink: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  titleBlock: { flex: 1, gap: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.md },
});
