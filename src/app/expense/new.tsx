import { format } from 'date-fns';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ExpenseForm } from '@/components/expenses/ExpenseForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { createExpense, expenseItemsQuery, expenseQuery } from '@/db/repositories/expenses';
import { nextReminderFor } from '@/domain/reminders';
import {
  duplicateExpenseValues,
  emptyExpenseForm,
  type ExpenseFormOutput,
} from '@/forms/expenseForm';
import { useActiveVehicle } from '@/hooks/useActiveVehicle';
import {
  saveWithKmNotices,
  syncReminderNotifications,
} from '@/notifications/reminderNotifications';

/**
 * Nova despesa, no veículo ativo (dá para trocar no formulário quando há mais de um). Com
 * `duplicateOf` (id da despesa), começa com os dados dela; nada é gravado antes de salvar.
 */
export default function NewExpenseScreen() {
  const { duplicateOf } = useLocalSearchParams<{ duplicateOf?: string }>();
  const { vehicles, activeVehicle } = useActiveVehicle();
  // Lido uma vez ao abrir: o formulário só usa os valores iniciais.
  const [source] = useState(() => {
    if (!duplicateOf) return null;
    const expense = expenseQuery(Number(duplicateOf)).get();
    return expense ? { expense, items: expenseItemsQuery(expense.id).all() } : null;
  });

  const save = ({ nextReminder, items, ...expense }: ExpenseFormOutput) => {
    const vehicle = vehicles.find((item) => item.id === expense.vehicleId);
    if (!vehicle) return;
    saveWithKmNotices(vehicle.id, () =>
      createExpense(
        // Pagamento e observações não estão no formulário: a cópia mantém os da original.
        {
          ...expense,
          paymentMethod: source?.expense.paymentMethod,
          notes: source?.expense.notes,
        },
        items,
        nextReminder ? nextReminderFor(expense, nextReminder, vehicle.odometerKm) : null,
      ),
    );
    if (nextReminder) void syncReminderNotifications();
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
      {activeVehicle ? (
        <ExpenseForm
          mode="create"
          vehicles={vehicles}
          defaultValues={
            source
              ? duplicateExpenseValues(
                  source.expense,
                  source.items,
                  activeVehicle,
                  format(new Date(), "yyyy-MM-dd'T'HH:mm"),
                )
              : emptyExpenseForm(activeVehicle.id)
          }
          onSave={save}
        />
      ) : (
        <EmptyState
          icon="directions_car"
          title="Nenhum veículo cadastrado"
          description="Cadastre um veículo antes de lançar despesas."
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
