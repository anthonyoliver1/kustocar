import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { MoneyText } from '@/components/ui/MoneyText';
import { Text } from '@/components/ui/Text';
import type { Vehicle } from '@/db/schema';
import { formatKm } from '@/domain/format';
import type { EnergyKind } from '@/domain/fueling';
import { powertrainLabels, vehicleName } from '@/domain/labels';
import type { VehicleStatus } from '@/domain/reminders';
import { spacing } from '@/theme/tokens';

import { ConsumptionText } from './ConsumptionText';
import { VehicleContextMenu, VehicleMenu } from './VehicleMenu';
import { VehicleTile } from './VehicleTile';

type VehicleCardProps = {
  vehicle: Vehicle;
  active: boolean;
  monthCents: number;
  /** km/l e km/kWh; o que a motorização não usa fica null. */
  consumption: Record<EnergyKind, number | null>;
  status: VehicleStatus;
  onPress: () => void;
  onEdit: () => void;
  onRemove: () => void;
};

export function VehicleCard({
  vehicle,
  active,
  monthCents,
  consumption,
  status,
  onPress,
  onEdit,
  onRemove,
}: VehicleCardProps) {
  const name = vehicleName(vehicle);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <VehicleContextMenu vehicleName={name} onEdit={onEdit} onRemove={onRemove}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityHint="Define como veículo ativo. Toque longo para editar ou remover."
        onPress={onPress}
        onLongPress={Platform.OS === 'android' ? () => setMenuOpen(true) : undefined}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card selected={active}>
          <View style={styles.header}>
            <VehicleTile
              vehicle={vehicle}
              color={active ? 'primary' : 'textMuted'}
              background={active ? 'primarySoft' : 'surface2'}
              size={52}
            />
            <View style={styles.flex}>
              <Text variant="heading">{name}</Text>
              <Text variant="caption" color="textMuted">
                {vehicle.yearManufacture}/{vehicle.yearModel} · {vehicle.plate}
                {vehicle.powertrain === 'combustao'
                  ? ''
                  : ` · ${powertrainLabels[vehicle.powertrain]}`}
              </Text>
            </View>
            <View style={styles.actions}>
              {/* A View deixa o selo centralizado na linha (o Badge se alinha ao topo por padrão). */}
              {active ? (
                <View>
                  <Badge tone="primary" label="Ativo" />
                </View>
              ) : null}
              <VehicleMenu
                vehicleName={name}
                onEdit={onEdit}
                onRemove={onRemove}
                expanded={menuOpen}
                onExpandedChange={setMenuOpen}
              />
            </View>
          </View>

          <View style={styles.stats}>
            <Stat label="Odômetro">
              <Text variant="label" numberOfLines={1} adjustsFontSizeToFit>
                {formatKm(vehicle.odometerKm)}
              </Text>
            </Stat>
            <Stat label="Este mês">
              <MoneyText
                cents={monthCents}
                variant="label"
                numberOfLines={1}
                adjustsFontSizeToFit
              />
            </Stat>
            <Stat label="Consumo">
              <ConsumptionText
                powertrain={vehicle.powertrain}
                consumption={consumption}
                variant="label"
              />
            </Stat>
          </View>

          <StatusBadge status={status} />
        </Card>
      </Pressable>
    </VehicleContextMenu>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.flex}>
      <Card variant="secondary">
        <Text variant="caption" color="textMuted">
          {label}
        </Text>
        {children}
      </Card>
    </View>
  );
}

function StatusBadge({ status }: { status: VehicleStatus }) {
  switch (status.kind) {
    case 'overdue':
      return <Badge tone="warning" label={`${status.title}: atrasado`} />;
    case 'soon':
      return (
        <Badge
          tone="warning"
          label={
            status.days === 0
              ? `${status.title}: vence hoje`
              : `${status.title}: em ${status.days} dias`
          }
        />
      );
    case 'ok':
      return <Badge tone="success" label="Em dia" />;
  }
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', gap: spacing.sm },
});
