import { format } from 'date-fns';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DueCard } from '@/components/reminders/DueCard';
import { PaidSection } from '@/components/reminders/PaidSection';
import { Chip } from '@/components/ui/Chip';
import { Columns } from '@/components/ui/Columns';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Snackbar } from '@/components/ui/Snackbar';
import { Text } from '@/components/ui/Text';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { markReminderPaid, remindersQuery, reopenReminder } from '@/db/repositories/reminders';
import { vehiclesQuery } from '@/db/repositories/vehicles';
import type { Reminder } from '@/db/schema';
import { dueGroupLabels, dueItems, recentlyPaid, type DueItem } from '@/domain/dueItems';
import { vehicleName } from '@/domain/labels';
import { useIsWide } from '@/hooks/useLayout';
import { syncReminderNotifications } from '@/notifications/reminderNotifications';
import { spacing } from '@/theme/tokens';

export default function VencimentosScreen() {
  const wide = useIsWide();
  const today = useMemo(() => new Date(), []);
  const { data: vehicles } = useLiveQuery(vehiclesQuery());
  const { data: reminders } = useLiveQuery(remindersQuery());
  // O toque num aviso abre esta aba com o veículo do lembrete (vehicleId) e um openedAt novo.
  const params = useLocalSearchParams<{ vehicleId?: string; openedAt?: string }>();
  const filterFromParams = () => (params.vehicleId ? Number(params.vehicleId) : null);
  const [selected, setFilter] = useState<number | null>(filterFromParams);
  const [openedAt, setOpenedAt] = useState(params.openedAt);
  if (params.openedAt !== openedAt) {
    setOpenedAt(params.openedAt);
    setFilter(filterFromParams());
  }

  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  // Veículo removido (ou ainda carregando) não filtra.
  const filter = selected !== null && vehicleById.has(selected) ? selected : null;
  const odometers = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.odometerKm]));
  const visible = reminders.filter((reminder) => filter === null || reminder.vehicleId === filter);
  const items = dueItems(visible, odometers, today);
  const paid = recentlyPaid(visible, today);

  // Último "Marcar como pago", para o "Desfazer" do aviso no pé da tela.
  const [justPaid, setJustPaid] = useState<Pick<Reminder, 'id' | 'title' | 'status'> | null>(null);

  const pay = (reminder: Pick<Reminder, 'id' | 'title' | 'status'>) => {
    markReminderPaid(reminder.id, format(new Date(), 'yyyy-MM-dd'));
    void syncReminderNotifications();
    setJustPaid(reminder);
  };

  const reopen = (id: number, status: Reminder['status'] = 'pendente') => {
    reopenReminder(id, status === 'adiado' ? 'adiado' : 'pendente');
    void syncReminderNotifications();
  };

  const undoPay = () => {
    if (justPaid) reopen(justPaid.id, justPaid.status);
    setJustPaid(null);
  };

  const renderList = (list: DueItem[]) =>
    list.map((item, index) => {
      const vehicle = vehicleById.get(item.vehicleId);
      return (
        <Fragment key={item.key}>
          {index === 0 || list[index - 1].group !== item.group ? (
            <View style={styles.groupTitle}>
              <SectionTitle color={item.group === 'overdue' ? 'warning' : 'textMuted'}>
                {dueGroupLabels[item.group]}
              </SectionTitle>
            </View>
          ) : null}
          <DueCard
            item={item}
            vehicleName={vehicle ? vehicleName(vehicle) : ''}
            odometerKm={vehicle?.odometerKm ?? 0}
            today={today}
            onPay={() => pay(item.current)}
            onPostpone={() =>
              router.push({
                pathname: '/reminder/postpone/[id]',
                params: { id: String(item.current.id) },
              })
            }
          />
        </Fragment>
      );
    });

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, wide && styles.contentWide]}
      >
        <Text color="textMuted">IPVA, licenciamento, seguro e revisões de todos os veículos.</Text>

        {/* No celular os filtros rolam na horizontal; na tela larga quebram em linhas. */}
        {vehicles.length > 1 && wide ? (
          <View style={styles.filtersWrap} accessibilityLabel="Filtrar por veículo">
            <Chip label="Todos" selected={filter === null} onPress={() => setFilter(null)} />
            {vehicles.map((vehicle) => (
              <Chip
                key={vehicle.id}
                label={vehicleName(vehicle)}
                selected={filter === vehicle.id}
                onPress={() => setFilter(vehicle.id)}
              />
            ))}
          </View>
        ) : null}
        {vehicles.length > 1 && !wide ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filters}
            accessibilityLabel="Filtrar por veículo"
          >
            <Chip label="Todos" selected={filter === null} onPress={() => setFilter(null)} />
            {vehicles.map((vehicle) => (
              <Chip
                key={vehicle.id}
                label={vehicleName(vehicle)}
                selected={filter === vehicle.id}
                onPress={() => setFilter(vehicle.id)}
              />
            ))}
          </ScrollView>
        ) : null}

        {items.length === 0 ? (
          <EmptyState
            icon="event_available"
            title="Nenhum vencimento em aberto"
            description={
              filter === null
                ? 'IPVA, licenciamento, seguro e revisões aparecem aqui, com aviso antes de vencer.'
                : `${vehicleName(vehicleById.get(filter) ?? { nickname: null, brand: '', model: '' })} está em dia.`
            }
            action={
              filter === null
                ? undefined
                : {
                    label: 'Ver todos os veículos',
                    variant: 'secondary',
                    onPress: () => setFilter(null),
                  }
            }
          />
        ) : null}

        {/* Tela larga: atrasados e próximos 60 dias à esquerda; os mais adiante à direita. */}
        <Columns
          wide={wide}
          gap={0}
          left={
            <View style={styles.list}>
              {renderList(wide ? items.filter((item) => item.group !== 'later') : items)}
            </View>
          }
          right={
            wide ? (
              <View style={styles.list}>
                {renderList(items.filter((item) => item.group === 'later'))}
              </View>
            ) : null
          }
        />

        <PaidSection
          reminders={paid}
          vehicleName={(vehicleId) => {
            const vehicle = vehicleById.get(vehicleId);
            return vehicle ? vehicleName(vehicle) : '';
          }}
          today={today}
          onReopen={(id) => reopen(id)}
        />
      </ScrollView>

      {justPaid ? (
        <Snackbar
          key={justPaid.id}
          message={`${justPaid.title} marcado como pago`}
          actionLabel="Desfazer"
          onAction={undoPay}
          onDismiss={() => setJustPaid(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl * 3 },
  contentWide: { paddingHorizontal: spacing.xxl },
  filtersWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  filterScroll: { marginHorizontal: -spacing.lg },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  list: { gap: spacing.sm },
  groupTitle: { marginTop: spacing.md },
});
