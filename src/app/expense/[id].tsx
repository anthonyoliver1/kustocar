import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ExpenseDetailContent, useExpenseActions } from '@/components/expenses/ExpenseDetail';
import { FormFooter } from '@/components/form/FormFooter';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { expenseQuery } from '@/db/repositories/expenses';
import { fuelingByExpenseQuery } from '@/db/repositories/fuelings';
import { spacing } from '@/theme/tokens';

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const expenseId = Number(id);
  const { data: expenses } = useLiveQuery(expenseQuery(expenseId), [expenseId]);
  const { data: fuelings } = useLiveQuery(fuelingByExpenseQuery(expenseId), [expenseId]);
  const expense = expenses[0];
  const fueling = fuelings[0];
  const { edit, remove, duplicate } = useExpenseActions(expense, fueling, {
    onDeleted: () => router.back(),
  });

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () =>
            expense ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar despesa"
                onPress={edit}
                hitSlop={8}
                style={styles.headerAction}
              >
                <Text variant="label" color="primary">
                  Editar
                </Text>
              </Pressable>
            ) : null,
        }}
      />
      {expense ? (
        <View style={styles.screen}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={styles.content}
          >
            <ExpenseDetailContent expense={expense} fueling={fueling} />
          </ScrollView>
          <FormFooter>
            <Button label="Excluir" variant="outlineDestructive" onPress={remove} />
            <Button label="Duplicar despesa" onPress={duplicate} />
          </FormFooter>
        </View>
      ) : (
        <View style={styles.content}>
          <Text color="textMuted">Despesa não encontrada.</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  headerAction: { paddingHorizontal: spacing.sm },
});
