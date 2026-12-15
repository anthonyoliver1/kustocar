import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { VehicleForm } from '@/components/vehicles/VehicleForm';
import { vehicleRemindersQuery } from '@/db/repositories/reminders';
import { maxRecordedOdometer, updateVehicle, vehicleQuery } from '@/db/repositories/vehicles';
import { openDueDates, vehicleReminderChanges } from '@/domain/reminders';
import { cleanUnusedImages } from '@/files/images';
import { vehicleToFormValues, type VehicleFormOutput } from '@/forms/vehicleForm';
import {
  saveWithKmNotices,
  syncReminderNotifications,
} from '@/notifications/reminderNotifications';

export default function EditVehicleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  // Lido uma vez ao abrir: o formulário só usa os valores iniciais.
  const [vehicle] = useState(() => vehicleQuery(vehicleId).get());
  const [minOdometerKm] = useState(() => maxRecordedOdometer(vehicleId));
  // Vencimentos do veículo: os campos de IPVA e licenciamento começam com as datas em aberto.
  const [reminders] = useState(() => vehicleRemindersQuery(vehicleId).all());
  const [initialDates] = useState(() => ({
    ...openDueDates(reminders),
    policyEndDate: vehicle?.policyEndDate ?? null,
  }));

  const save = ({ ipvaDueDate, licensingDueDate, ...data }: VehicleFormOutput) => {
    const changes = vehicleReminderChanges({
      reminders,
      initial: initialDates,
      next: { ipvaDueDate, licensingDueDate, policyEndDate: data.policyEndDate },
      ipvaPayment: data.ipvaPayment,
    });
    saveWithKmNotices(vehicleId, () => updateVehicle(vehicleId, data, changes));
    cleanUnusedImages();
    void syncReminderNotifications();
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
      {vehicle ? (
        <VehicleForm
          mode="edit"
          defaultValues={{
            ...vehicleToFormValues(vehicle),
            ipvaDueDate: initialDates.ipvaDueDate,
            licensingDueDate: initialDates.licensingDueDate,
          }}
          minOdometerKm={minOdometerKm}
          onSave={save}
        />
      ) : (
        <Text color="textMuted">Veículo não encontrado.</Text>
      )}
    </Screen>
  );
}
