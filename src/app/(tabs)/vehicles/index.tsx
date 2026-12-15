import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import { VehicleDetailPanel, VehicleListRow } from '@/components/vehicles/VehicleDetailPanel';
import { allExpensesQuery } from '@/db/repositories/expenses';
import { fuelingHistoryLinesQuery, fuelingHistoryQuery } from '@/db/repositories/fuelings';
import { remindersQuery } from '@/db/repositories/reminders';
import { deleteVehicle } from '@/db/repositories/vehicles';
import type { Vehicle } from '@/db/schema';
import { costPerKmCents } from '@/domain/costs';
import { dueItems } from '@/domain/dueItems';
import { vehicleConsumption } from '@/domain/fueling';
import { isInPeriod, kmInPeriod, monthToDate } from '@/domain/period';
import { vehicleName } from '@/domain/labels';
import { usesCharging, usesFuel } from '@/domain/powertrain';
import { vehicleStatus } from '@/domain/reminders';
import { nextActiveAfterRemoval } from '@/domain/vehicles';
import { cleanUnusedImages } from '@/files/images';
import { useActiveVehicle } from '@/hooks/useActiveVehicle';
import { useIsWide } from '@/hooks/useLayout';
import { syncReminderNotifications } from '@/notifications/reminderNotifications';
import { useVehicleStore } from '@/store/useVehicleStore';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** O que some junto com o veículo, conforme a motorização. */
function removedRecords(vehicle: Vehicle): string {
  if (!usesCharging(vehicle.powertrain)) return 'abastecimentos';
  return usesFuel(vehicle.powertrain) ? 'abastecimentos, recargas' : 'recargas';
}

export default function VeiculosScreen() {
  const today = useMemo(() => new Date(), []);
  const { vehicles, activeVehicle } = useActiveVehicle();
  const setActiveVehicleId = useVehicleStore((state) => state.setActiveVehicleId);
  const { data: expenses } = useLiveQuery(allExpensesQuery());
  const { data: fuelings } = useLiveQuery(fuelingHistoryQuery());
  const { data: lines } = useLiveQuery(fuelingHistoryLinesQuery());
  const { data: reminders } = useLiveQuery(remindersQuery());
  const { colors } = useTheme();
  const wide = useIsWide();
  const { width, height } = useWindowDimensions();
  // Tela larga: o veículo mostrado no painel. Começa no ativo; tocar na lista só escolhe, não ativa.
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const month = monthToDate(today);
  const monthCentsOf = (vehicle: Vehicle) =>
    expenses
      .filter((expense) => expense.vehicleId === vehicle.id && isInPeriod(expense.date, month))
      .reduce((sum, expense) => sum + expense.amountCents, 0);
  const consumptionOf = (vehicle: Vehicle) =>
    vehicleConsumption(
      vehicle.powertrain,
      fuelings.filter((fueling) => fueling.vehicleId === vehicle.id),
      lines,
    );
  const edit = (vehicle: Vehicle) =>
    router.push({ pathname: '/vehicle/edit/[id]', params: { id: String(vehicle.id) } });

  const remove = (vehicle: Vehicle) => {
    Alert.alert(
      `Remover ${vehicleName(vehicle)}?`,
      `As despesas, ${removedRecords(vehicle)} e vencimentos deste veículo também serão apagados. Isso não pode ser desfeito.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => {
            deleteVehicle(vehicle.id);
            cleanUnusedImages();
            void syncReminderNotifications();
            if (vehicle.id === activeVehicle?.id) {
              setActiveVehicleId(
                nextActiveAfterRemoval(
                  vehicles.map((item) => item.id),
                  vehicle.id,
                ),
              );
            }
          },
        },
      ],
    );
  };

  if (wide && vehicles.length > 0) {
    const selected =
      vehicles.find((vehicle) => vehicle.id === selectedId) ?? activeVehicle ?? vehicles[0];
    const selectedExpenses = expenses.filter((expense) => expense.vehicleId === selected.id);
    // Na horizontal o painel fica um pouco mais largo que a lista.
    const landscape = width > height;
    return (
      <Screen>
        {/* Com duas rolagens lado a lado, o título grande do iOS não acompanha a lista: fica o pequeno. */}
        <Stack.Screen options={{ headerLargeTitleEnabled: false }} />
        <View style={styles.split}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            style={[
              styles.listPane,
              { flex: landscape ? 0.8 : 1, borderRightColor: colors.border },
            ]}
            contentContainerStyle={styles.listContent}
          >
            {vehicles.map((vehicle) => (
              <VehicleListRow
                key={vehicle.id}
                vehicle={vehicle}
                active={vehicle.id === activeVehicle?.id}
                selected={vehicle.id === selected.id}
                onPress={() => setSelectedId(vehicle.id)}
              />
            ))}
            <Button
              label="Adicionar veículo"
              icon="add"
              variant="dashed"
              onPress={() => router.push('/vehicle/new')}
            />
          </ScrollView>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            style={{ flex: landscape ? 1.2 : 1 }}
            contentContainerStyle={styles.panel}
          >
            <VehicleDetailPanel
              vehicle={selected}
              active={selected.id === activeVehicle?.id}
              monthCents={monthCentsOf(selected)}
              consumption={consumptionOf(selected)}
              costPerKmCents={costPerKmCents(
                monthCentsOf(selected),
                kmInPeriod(selectedExpenses, month),
              )}
              dueItems={dueItems(
                reminders.filter((reminder) => reminder.vehicleId === selected.id),
                new Map([[selected.id, selected.odometerKm]]),
                today,
              )}
              today={today}
              onMakeActive={() => setActiveVehicleId(selected.id)}
              onEdit={() => edit(selected)}
              onRemove={() => remove(selected)}
            />
          </ScrollView>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        scrollEventThrottle={16}
      >
        {vehicles.length === 0 ? (
          <EmptyState
            icon="directions_car"
            title="Nenhum veículo cadastrado"
            description="Cadastre seu primeiro veículo para começar a lançar abastecimentos e despesas."
          />
        ) : (
          <Text color="textMuted">
            Toque em um veículo para torná-lo o ativo. Os lançamentos vão para ele.
          </Text>
        )}
        {vehicles.map((vehicle) => (
          <VehicleCard
            key={vehicle.id}
            vehicle={vehicle}
            active={vehicle.id === activeVehicle?.id}
            monthCents={monthCentsOf(vehicle)}
            consumption={consumptionOf(vehicle)}
            status={vehicleStatus(
              reminders.filter((reminder) => reminder.vehicleId === vehicle.id),
              vehicle.odometerKm,
              today,
            )}
            onPress={() => setActiveVehicleId(vehicle.id)}
            onEdit={() => edit(vehicle)}
            onRemove={() => remove(vehicle)}
          />
        ))}
        <Button
          label="Adicionar veículo"
          icon="add"
          variant="dashed"
          onPress={() => router.push('/vehicle/new')}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  split: { flex: 1, flexDirection: 'row' },
  listPane: { borderRightWidth: StyleSheet.hairlineWidth },
  listContent: {
    paddingVertical: spacing.lg,
    paddingLeft: spacing.xl,
    paddingRight: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl * 3,
  },
  panel: {
    paddingVertical: spacing.lg,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl * 3,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl * 3,
  },
});
