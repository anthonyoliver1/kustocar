import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { MoneyText } from '@/components/ui/MoneyText';
import { Text } from '@/components/ui/Text';
import { dueStatusText, dueWhenText, type DueItem } from '@/domain/dueItems';
import { formatCents, formatShortDate } from '@/domain/format';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type DueCardProps = {
  item: DueItem;
  vehicleName: string;
  odometerKm: number;
  today: Date;
  onPay: () => void;
  onPostpone: () => void;
};

/** Card de Vencimentos: título, veículo e prazo, valor e selo; parcelas do IPVA; ações nos atrasados e próximos. */
export function DueCard({ item, vehicleName, odometerKm, today, onPay, onPostpone }: DueCardProps) {
  const urgent = item.group !== 'later';

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="label">{item.title}</Text>
          <Text variant="caption" color="textMuted">
            {vehicleName} · {dueWhenText(item, odometerKm, today)}
          </Text>
        </View>
        <View style={styles.trailing}>
          {item.amountCents !== null ? (
            <MoneyText cents={item.amountCents} variant="label" />
          ) : null}
          <Badge
            tone={urgent ? 'warning' : 'neutral'}
            label={dueStatusText(item, odometerKm, today)}
          />
        </View>
      </View>

      {item.installments ? <Installments item={item} /> : null}

      {urgent ? (
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label="Marcar como pago" onPress={onPay} />
          </View>
          <Button label="Adiar" variant="secondary" onPress={onPostpone} />
        </View>
      ) : null}
    </Card>
  );
}

function Installments({ item }: { item: DueItem }) {
  const { colors } = useTheme();

  return (
    <View style={styles.grid}>
      {item.installments!.map((parcel, index) => {
        const current = parcel.id === item.current.id;
        const paid = parcel.status === 'pago';
        return (
          <View
            key={parcel.id}
            accessible
            style={[
              styles.parcel,
              current
                ? { borderColor: colors.warning, borderWidth: 1.5 }
                : {
                    backgroundColor: colors.surface2,
                    borderColor: colors.surface2,
                    borderWidth: 1.5,
                  },
            ]}
          >
            {/* Na coluna estreita da tela larga (iPhone Duo), o texto encolhe em vez de quebrar a linha. */}
            <Text
              variant="caption"
              color="textMuted"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {index + 1}ª{parcel.dueDate ? ` · ${formatShortDate(parcel.dueDate)}` : ''}
            </Text>
            <Text
              variant="label"
              color={paid ? 'textMuted' : 'text'}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {paid ? 'Paga' : parcel.amountCents !== null ? formatCents(parcel.amountCents) : '—'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  flex: { flex: 1, gap: spacing.xs },
  trailing: { alignItems: 'flex-end', gap: spacing.xs },
  grid: { flexDirection: 'row', gap: spacing.sm },
  parcel: {
    flex: 1,
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.field,
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
