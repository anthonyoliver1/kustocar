import { format } from 'date-fns';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { expenseQuery } from '@/db/repositories/expenses';
import {
  createFueling,
  fuelingByExpenseQuery,
  fuelingLinesQuery,
  updateFueling,
  type NewFueling,
} from '@/db/repositories/fuelings';
import { vehicleQuery } from '@/db/repositories/vehicles';
import { toCoordinates } from '@/domain/location';
import { energyCategories, energyOptions, type EnergyKind } from '@/domain/fueling';
import { usesCharging, usesFuel } from '@/domain/powertrain';
import { cleanUnusedImages } from '@/files/images';
import { duplicateFuelingValues, emptyFuelLine, fuelingToFormValues } from '@/forms/fuelingForm';
import { useActiveVehicle } from '@/hooks/useActiveVehicle';
import { fuelTypes, type Vehicle } from '@/db/schema';
import { saveWithKmNotices } from '@/notifications/reminderNotifications';
import { spacing } from '@/theme/tokens';

import { energyCopy } from './energyCopy';
import { FuelingForm, type FuelingSave } from './FuelingForm';

const supports = (energy: EnergyKind, vehicle: Vehicle) =>
  energy === 'charge' ? usesCharging(vehicle.powertrain) : usesFuel(vehicle.powertrain);

function toNewFueling(
  energy: EnergyKind,
  { values, lines, totalCents, discountCents }: FuelingSave,
): NewFueling {
  return {
    category: energyCategories[energy],
    expense: {
      vehicleId: values.vehicleId,
      description: energyCopy[energy].description,
      amountCents: totalCents,
      date: values.date,
      odometerKm: values.odometerKm,
      place: values.place,
      paymentMethod: values.paymentMethod,
      notes: values.notes,
      receiptUri: values.receiptUri,
    },
    fullTank: values.fullTank,
    discountCents,
    lines,
    location: toCoordinates(
      values.useLocation ? values.latitude : null,
      values.useLocation ? values.longitude : null,
    ),
  };
}

/** Abastecimento a duplicar (id da despesa), lido uma vez: o formulário só usa os valores iniciais. */
function useDuplicateSource(expenseId: number | undefined) {
  const [source] = useState(() => {
    if (expenseId === undefined) return null;
    const expense = expenseQuery(expenseId).get();
    const fueling = fuelingByExpenseQuery(expenseId).get();
    if (!expense || !fueling) return null;
    return { expense, fueling, lines: fuelingLinesQuery(fueling.id).all() };
  });
  return source;
}

/**
 * Modal de novo abastecimento ou nova recarga: só aparecem os veículos que usam essa energia.
 * Começa no veículo de `vehicleId` ou, sem ele, no ativo. Com `duplicateOf` (id da despesa),
 * começa com os dados daquele abastecimento, e o veículo dele só é usado se o ativo não usa essa
 * energia.
 */
export function NewFuelingScreen({
  energy,
  duplicateOf,
  vehicleId,
}: {
  energy: EnergyKind;
  duplicateOf?: number;
  vehicleId?: number;
}) {
  const { vehicles, activeVehicle } = useActiveVehicle();
  const source = useDuplicateSource(duplicateOf);
  const candidates = vehicles.filter((vehicle) => supports(energy, vehicle));
  const candidate = (id: number | undefined) => candidates.find((vehicle) => vehicle.id === id);
  const initial =
    candidate(vehicleId) ??
    candidate(activeVehicle?.id) ??
    candidate(source?.expense.vehicleId) ??
    candidates[0];
  const fuels = energyOptions(energy, initial?.fuelsAccepted ?? [], fuelTypes);
  const now = format(new Date(), "yyyy-MM-dd'T'HH:mm");

  const save = (result: FuelingSave) => {
    saveWithKmNotices(result.values.vehicleId, () => createFueling(toNewFueling(energy, result)));
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <IconButton icon="close" accessibilityLabel="Fechar" onPress={() => router.back()} />
          ),
        }}
      />
      {initial ? (
        <FuelingForm
          mode="create"
          energy={energy}
          vehicles={candidates}
          defaultValues={
            source
              ? duplicateFuelingValues(
                  source.expense,
                  source.fueling,
                  source.lines,
                  initial,
                  fuels,
                  now,
                )
              : {
                  vehicleId: initial.id,
                  odometerKm: String(initial.odometerKm),
                  mode: 'liters',
                  lines: [emptyFuelLine(fuels[0] ?? 'gasolina_comum')],
                  date: now,
                  place: '',
                  paymentMethod: null,
                  discount: '',
                  fullTank: true,
                  notes: '',
                  receiptUri: null,
                  useLocation: false,
                  latitude: null,
                  longitude: null,
                }
          }
          onSave={save}
        />
      ) : (
        <EmptyState
          icon={energy === 'charge' ? 'ev_station' : 'local_gas_station'}
          title="Nenhum veículo para isso"
          description={energyCopy[energy].noVehicle}
          action={{
            label: 'Cadastrar veículo',
            icon: 'add',
            onPress: () => router.replace('/vehicle/new'),
          }}
        />
      )}
    </Screen>
  );
}

/** Edita um abastecimento ou uma recarga; o id é o da despesa. */
export function EditFuelingScreen({
  energy,
  expenseId,
}: {
  energy: EnergyKind;
  expenseId: number;
}) {
  // Lido uma vez ao abrir: o formulário só usa os valores iniciais.
  const [loaded] = useState(() => {
    const expense = expenseQuery(expenseId).get();
    const fueling = fuelingByExpenseQuery(expenseId).get();
    if (!expense || !fueling) return null;
    const vehicle = vehicleQuery(expense.vehicleId).get();
    if (!vehicle) return null;
    const lines = fuelingLinesQuery(fueling.id).all();
    return { vehicle, defaultValues: fuelingToFormValues(expense, fueling, lines) };
  });

  const save = (result: FuelingSave) => {
    saveWithKmNotices(result.values.vehicleId, () =>
      updateFueling(expenseId, toNewFueling(energy, result)),
    );
    cleanUnusedImages();
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <IconButton icon="close" accessibilityLabel="Cancelar" onPress={() => router.back()} />
          ),
        }}
      />
      {loaded ? (
        <FuelingForm
          mode="edit"
          energy={energy}
          vehicles={[loaded.vehicle]}
          editingExpenseId={expenseId}
          defaultValues={loaded.defaultValues}
          onSave={save}
        />
      ) : (
        <View style={styles.content}>
          <Text color="textMuted">{energyCopy[energy].notFound}</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
});
