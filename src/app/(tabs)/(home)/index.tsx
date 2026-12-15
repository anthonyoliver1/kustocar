import { subMonths } from 'date-fns';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { MonthSummaryCard } from '@/components/home/MonthSummaryCard';
import { RecentExpensesCard } from '@/components/home/RecentExpensesCard';
import { UpcomingRemindersCard } from '@/components/home/UpcomingRemindersCard';
import { Icon } from '@/components/ui/Icon';
import { ConsumptionText } from '@/components/vehicles/ConsumptionText';
import { VehicleTile } from '@/components/vehicles/VehicleTile';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { MoneyText } from '@/components/ui/MoneyText';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { expensesQuery } from '@/db/repositories/expenses';
import { fuelingHistoryLinesQuery, fuelingHistoryQuery } from '@/db/repositories/fuelings';
import { vehicleRemindersQuery } from '@/db/repositories/reminders';
import { vehiclesQuery } from '@/db/repositories/vehicles';
import type { Vehicle } from '@/db/schema';
import { totalsByGroup } from '@/domain/categories';
import { costPerKmCents } from '@/domain/costs';
import { formatKm, formatMonthName, formatMonthShort } from '@/domain/format';
import { vehicleConsumption } from '@/domain/fueling';
import { vehicleName } from '@/domain/labels';
import {
  isInPeriod,
  kmInPeriod,
  monthToDate,
  percentChange,
  samePeriodPreviousMonth,
} from '@/domain/period';
import { usesCharging, usesFuel } from '@/domain/powertrain';
import { upcomingReminders } from '@/domain/reminders';
import { useActiveVehicle } from '@/hooks/useActiveVehicle';
import { useIsWide } from '@/hooks/useLayout';
import { useSettingsStore } from '@/store/useSettingsStore';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const UPCOMING_LIMIT = 3;
const RECENT_LIMIT = 5;

export default function InicioScreen() {
  const { activeVehicle } = useActiveVehicle();
  const wide = useIsWide();

  // Boas-vindas na primeira abertura. Quem já usava o app (tem veículo) não vê sozinha;
  // dá para rever em Ajustes › Sobre.
  useEffect(() => {
    const { welcomeSeen, setWelcomeSeen } = useSettingsStore.getState();
    if (welcomeSeen) return;
    if (vehiclesQuery().all().length > 0) setWelcomeSeen(true);
    else router.push('/welcome');
  }, []);

  // Sem cabeçalho: o topo é o veículo ativo, e as ações ficam nos botões Abastecer/Recarregar e Nova despesa.
  return (
    <Screen edges={['top', 'left', 'right']}>
      {activeVehicle ? (
        <HomeContent vehicle={activeVehicle} wide={wide} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <NoVehicle />
        </ScrollView>
      )}
    </Screen>
  );
}

function HomeContent({ vehicle, wide }: { vehicle: Vehicle; wide: boolean }) {
  const { colors } = useTheme();
  const today = useMemo(() => new Date(), []);
  const { data: expenses } = useLiveQuery(expensesQuery(vehicle.id), [vehicle.id]);
  const { data: reminders } = useLiveQuery(vehicleRemindersQuery(vehicle.id), [vehicle.id]);
  const { data: fuelings } = useLiveQuery(fuelingHistoryQuery());
  const { data: lines } = useLiveQuery(fuelingHistoryLinesQuery());

  const currentPeriod = monthToDate(today);
  const previousPeriod = samePeriodPreviousMonth(today);
  const monthExpenses = expenses.filter((expense) => isInPeriod(expense.date, currentPeriod));
  const totalCents = monthExpenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const previousCents = expenses
    .filter((expense) => isInPeriod(expense.date, previousPeriod))
    .reduce((sum, expense) => sum + expense.amountCents, 0);

  const consumption = vehicleConsumption(
    vehicle.powertrain,
    fuelings.filter((fueling) => fueling.vehicleId === vehicle.id),
    lines,
  );
  const canFuel = usesFuel(vehicle.powertrain);
  const canCharge = usesCharging(vehicle.powertrain);
  const newExpense = (
    <Button
      label="Nova despesa"
      icon="add"
      variant="secondary"
      onPress={() => router.push('/expense/new')}
    />
  );
  const costPerKm = costPerKmCents(totalCents, kmInPeriod(expenses, currentPeriod));

  const top = (
    <>
      <View style={styles.vehicleRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre uma folha para trocar o veículo ativo"
          onPress={() => router.push('/vehicle-picker')}
          style={({ pressed }) => [styles.vehicleLink, pressed && styles.pressed]}
        >
          <VehicleTile vehicle={vehicle} background="primarySoft" size={44} />
          <View style={styles.flex}>
            <View style={styles.nameRow}>
              <Text variant="heading" numberOfLines={1} style={styles.shrink}>
                {vehicleName(vehicle)}
              </Text>
              <Icon name="expand_more" size={22} color={colors.text} />
            </View>
            <Text variant="caption" color="textMuted">
              {vehicle.yearModel} · {vehicle.plate} · {formatKm(vehicle.odometerKm)}
            </Text>
          </View>
        </Pressable>
        <IconButton
          icon="settings"
          color="text"
          variant="outlined"
          accessibilityLabel="Ajustes"
          onPress={() => router.push('/settings')}
        />
      </View>

      {/* Plug-in tem as duas ações principais lado a lado e Nova despesa numa linha abaixo. */}
      <View style={styles.actionsBlock}>
        <View style={styles.actions}>
          {canFuel ? (
            <View style={styles.flex}>
              <Button
                label="Abastecer"
                icon="local_gas_station"
                onPress={() => router.push('/fueling/new')}
              />
            </View>
          ) : null}
          {canCharge ? (
            <View style={styles.flex}>
              <Button
                label="Recarregar"
                icon="ev_station"
                onPress={() => router.push('/charging/new')}
              />
            </View>
          ) : null}
          {canFuel && canCharge ? null : <View style={styles.flex}>{newExpense}</View>}
        </View>
        {canFuel && canCharge ? newExpense : null}
      </View>
    </>
  );

  const summary = (
    <>
      <MonthSummaryCard
        monthName={formatMonthName(today)}
        previousMonthShort={formatMonthShort(subMonths(today, 1))}
        totalCents={totalCents}
        groups={totalsByGroup(monthExpenses)}
        change={percentChange(totalCents, previousCents)}
      />

      <View style={styles.stats}>
        <View style={styles.flex}>
          <Card>
            <Text variant="caption" color="textMuted">
              Consumo médio
            </Text>
            <ConsumptionText
              powertrain={vehicle.powertrain}
              consumption={consumption}
              variant="heading"
            />
          </Card>
        </View>
        <View style={styles.flex}>
          <Card>
            <Text variant="caption" color="textMuted">
              Custo por km
            </Text>
            {costPerKm === null ? (
              <Text variant="heading">—</Text>
            ) : (
              <MoneyText cents={costPerKm} variant="heading" />
            )}
          </Card>
        </View>
      </View>
    </>
  );

  const lists = (
    <>
      <View style={styles.sectionHeader}>
        <Text variant="heading" style={styles.flex}>
          Próximos vencimentos
        </Text>
        <Button label="Ver todos" variant="ghost" onPress={() => router.navigate('/due-dates')} />
      </View>
      <UpcomingRemindersCard
        reminders={upcomingReminders(reminders, UPCOMING_LIMIT)}
        odometerKm={vehicle.odometerKm}
        today={today}
      />

      <Text variant="heading">Últimas despesas</Text>
      <RecentExpensesCard expenses={expenses.slice(0, RECENT_LIMIT)} />
    </>
  );

  // Tela larga: o topo (veículo e botões) fica fixo, e cada coluna rola por conta própria. À esquerda,
  // resumo do mês e números; à direita, vencimentos e despesas.
  if (wide) {
    return (
      <View style={styles.flex}>
        <View style={[styles.top, styles.contentWide]}>{top}</View>
        <View style={styles.columns}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.flex}
            contentContainerStyle={[styles.column, styles.columnLeft]}
          >
            {summary}
          </ScrollView>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.flex}
            contentContainerStyle={[styles.column, styles.columnRight]}
          >
            {lists}
          </ScrollView>
        </View>
      </View>
    );
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      {top}
      {summary}
      {lists}
    </ScrollView>
  );
}

function NoVehicle() {
  return (
    <EmptyState
      icon="directions_car"
      title="Nenhum veículo cadastrado"
      description="Cadastre um veículo para começar a lançar abastecimentos e despesas."
      action={{
        label: 'Cadastrar veículo',
        icon: 'add',
        onPress: () => router.push('/vehicle/new'),
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl * 3 },
  contentWide: { paddingHorizontal: spacing.xxl },
  top: { gap: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.lg },
  columns: { flex: 1, flexDirection: 'row' },
  column: { gap: spacing.lg, paddingBottom: spacing.xxxl * 3 },
  columnLeft: { paddingLeft: spacing.xxl, paddingRight: spacing.sm },
  columnRight: { paddingLeft: spacing.sm, paddingRight: spacing.xxl },
  flex: { flex: 1 },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  vehicleLink: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
  stats: { flexDirection: 'row', gap: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md },
  actionsBlock: { gap: spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: -spacing.md },
});
