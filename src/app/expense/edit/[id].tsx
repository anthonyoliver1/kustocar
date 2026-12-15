import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ExpenseForm } from '@/components/expenses/ExpenseForm';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import {
  expenseItemsQuery,
  expenseQuery,
  expenseReminderQuery,
  updateExpense,
} from '@/db/repositories/expenses';
import { vehicleQuery } from '@/db/repositories/vehicles';
import { nextReminderFor } from '@/domain/reminders';
import { cleanUnusedImages } from '@/files/images';
import { expenseToFormValues, type ExpenseFormOutput } from '@/forms/expenseForm';
import {
  saveWithKmNotices,
  syncReminderNotifications,
} from '@/notifications/reminderNotifications';

export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const expenseId = Number(id);
  // Lido uma vez ao abrir: o formulário só usa os valores iniciais.
  const [loaded] = useState(() => {
    const expense = expenseQuery(expenseId).get();
    if (!expense) return null;
    const vehicle = vehicleQuery(expense.vehicleId).get();
    if (!vehicle) return null;
    return {
      expense,
      vehicle,
      items: expenseItemsQuery(expenseId).all(),
      hasReminder: expenseReminderQuery(expenseId).get() !== undefined,
    };
  });

  const save = ({ nextReminder, items, ...data }: ExpenseFormOutput) => {
    if (!loaded) return;
    saveWithKmNotices(loaded.vehicle.id, () =>
      updateExpense(
        expenseId,
        data,
        items,
        nextReminder ? nextReminderFor(data, nextReminder, loaded.vehicle.odometerKm) : null,
      ),
    );
    // O comprovante pode ter sido trocado ou removido.
    cleanUnusedImages();
    if (nextReminder) void syncReminderNotifications();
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
        <ExpenseForm
          mode="edit"
          vehicles={[loaded.vehicle]}
          defaultValues={expenseToFormValues(loaded.expense, loaded.items)}
          hasReminder={loaded.hasReminder}
          editingExpenseId={expenseId}
          onSave={save}
        />
      ) : (
        <Text color="textMuted">Despesa não encontrada.</Text>
      )}
    </Screen>
  );
}
