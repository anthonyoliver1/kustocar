import { router, Stack } from 'expo-router';

import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { VehicleForm } from '@/components/vehicles/VehicleForm';
import { createVehicle } from '@/db/repositories/vehicles';
import { vehicleReminders } from '@/domain/reminders';
import { emptyVehicleForm, type VehicleFormOutput } from '@/forms/vehicleForm';
import { syncReminderNotifications } from '@/notifications/reminderNotifications';

export default function NewVehicleScreen() {
  const save = ({ ipvaDueDate, licensingDueDate, ...vehicle }: VehicleFormOutput) => {
    const drafts = vehicle.remindersEnabled
      ? vehicleReminders({
          ipvaPayment: vehicle.ipvaPayment,
          ipvaDueDate,
          licensingDueDate,
          policyEndDate: vehicle.policyEndDate,
        })
      : [];
    createVehicle(vehicle, drafts);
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
      <VehicleForm mode="create" defaultValues={emptyVehicleForm} onSave={save} />
    </Screen>
  );
}
