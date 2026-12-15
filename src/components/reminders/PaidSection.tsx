import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { MoneyText } from '@/components/ui/MoneyText';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Text } from '@/components/ui/Text';
import type { Reminder } from '@/db/schema';
import { paidWhenText, RECENT_PAID_DAYS } from '@/domain/dueItems';
import { minTouchSize, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type PaidReminder = Pick<
  Reminder,
  'id' | 'vehicleId' | 'title' | 'amountCents' | 'paidAt' | 'dueDate'
>;

type PaidSectionProps = {
  reminders: readonly PaidReminder[];
  vehicleName: (vehicleId: number) => string;
  today: Date;
  onReopen: (id: number) => void;
};

/** "Pagos recentemente" no fim de Vencimentos: fechado por padrão; cada linha pode voltar a ficar em aberto. */
export function PaidSection({ reminders, vehicleName, today, onReopen }: PaidSectionProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  if (reminders.length === 0) return null;

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint={`Pagos nos últimos ${RECENT_PAID_DAYS} dias`}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <SectionTitle>{`Pagos recentemente · ${reminders.length}`}</SectionTitle>
        <Icon name={open ? 'expand_less' : 'expand_more'} size={24} color={colors.textMuted} />
      </Pressable>

      {open ? (
        <Card divided>
          {reminders.map((reminder) => {
            const vehicle = vehicleName(reminder.vehicleId);
            const when = paidWhenText(reminder, today);
            return (
              <ListRow
                key={reminder.id}
                title={reminder.title}
                subtitle={vehicle ? `${vehicle} · ${when}` : when}
                trailing={
                  <View style={styles.trailing}>
                    {reminder.amountCents !== null ? (
                      <MoneyText cents={reminder.amountCents} variant="label" color="textMuted" />
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Reabrir ${reminder.title}`}
                      onPress={() => onReopen(reminder.id)}
                      hitSlop={spacing.xs}
                      style={({ pressed }) => [styles.reopen, pressed && styles.pressed]}
                    >
                      <Text variant="label" color="primary">
                        Reabrir
                      </Text>
                    </Pressable>
                  </View>
                }
              />
            );
          })}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, marginTop: spacing.md },
  header: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  reopen: { minHeight: minTouchSize, justifyContent: 'center', paddingHorizontal: spacing.xs },
  pressed: { opacity: 0.6 },
});
