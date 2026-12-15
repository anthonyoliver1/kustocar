import { format, isBefore, parseISO, startOfDay } from 'date-fns';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DateField } from '@/components/form/DateField';
import { FormFooter } from '@/components/form/FormFooter';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { postponeReminder, reminderQuery } from '@/db/repositories/reminders';
import { reminderDueText } from '@/domain/reminders';
import { syncReminderNotifications } from '@/notifications/reminderNotifications';
import { spacing } from '@/theme/tokens';

export default function PostponeReminderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reminderId = Number(id);
  const { data } = useLiveQuery(reminderQuery(reminderId), [reminderId]);
  const reminder = data[0];
  const [date, setDate] = useState<Date | null>(null);
  const [error, setError] = useState<string>();

  const value = date ?? (reminder?.dueDate ? parseISO(reminder.dueDate) : new Date());

  const save = () => {
    if (isBefore(value, startOfDay(new Date()))) {
      setError('Escolha uma data a partir de hoje.');
      return;
    }
    postponeReminder(reminderId, format(value, 'yyyy-MM-dd'));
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
      {reminder ? (
        <View style={styles.screen}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={styles.content}
          >
            <Card>
              <Text variant="label">{reminder.title}</Text>
              <Text variant="caption" color="textMuted">
                {reminderDueText(reminder)}
              </Text>
            </Card>
            <Card>
              <DateField
                label="Nova data de vencimento"
                value={value}
                error={error}
                onChange={(next) => {
                  setError(undefined);
                  if (next) setDate(next);
                }}
              />
              {reminder.dueOdometerKm !== null ? (
                <Text variant="caption" color="textMuted">
                  O lembrete continua valendo também pelo km, o que vier primeiro.
                </Text>
              ) : null}
            </Card>
          </ScrollView>
          <FormFooter>
            <Button label="Adiar" onPress={save} />
          </FormFooter>
        </View>
      ) : (
        <Text color="textMuted" style={styles.content}>
          Lembrete não encontrado.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
});
