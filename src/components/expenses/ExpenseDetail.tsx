import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { Alert, Image, StyleSheet, View } from 'react-native';

import { CategoryTile } from '@/components/expenses/CategoryTile';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconTile } from '@/components/ui/IconTile';
import { reminderIcons } from '@/components/ui/icons';
import { ListRow } from '@/components/ui/ListRow';
import { MoneyText } from '@/components/ui/MoneyText';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Text } from '@/components/ui/Text';
import { deleteExpense, expenseItemsQuery, expenseReminderQuery } from '@/db/repositories/expenses';
import { fuelingLinesQuery } from '@/db/repositories/fuelings';
import { vehicleQuery } from '@/db/repositories/vehicles';
import type { Expense, Fueling } from '@/db/schema';
import {
  formatCents,
  formatDateTime,
  formatKm,
  formatPriceMilli,
  formatQuantity,
} from '@/domain/format';
import { lineAmountCents, quantityUnit } from '@/domain/fueling';
import { categoryLabels, fuelLabels, paymentLabels, vehicleName } from '@/domain/labels';
import { reminderDueText } from '@/domain/reminders';
import { cleanUnusedImages, currentImageUri } from '@/files/images';
import { radius, spacing } from '@/theme/tokens';

type ExpenseActionsOptions = {
  /** Depois de excluir: a rota volta; o painel da tela larga escolhe outra despesa. */
  onDeleted: () => void;
};

/** Editar, excluir e duplicar uma despesa, iguais no detalhe em tela cheia e no painel da tela larga. */
export function useExpenseActions(
  expense: Expense | undefined,
  fueling: Fueling | undefined,
  { onDeleted }: ExpenseActionsOptions,
) {
  const edit = () => {
    if (!expense) return;
    // Abastecimento e recarga abrem os próprios formulários; as demais despesas, o formulário comum.
    const pathname = !fueling
      ? '/expense/edit/[id]'
      : expense.category === 'recarga'
        ? '/charging/edit/[id]'
        : '/fueling/edit/[id]';
    router.push({ pathname, params: { id: String(expense.id) } });
  };

  const remove = () => {
    if (!expense) return;
    Alert.alert('Excluir despesa?', 'Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteExpense(expense.id);
          cleanUnusedImages();
          onDeleted();
        },
      },
    ]);
  };

  const duplicate = () => {
    if (!expense) return;
    // Abre o formulário já preenchido, para conferir (e escolher o veículo) antes de salvar.
    // Abastecimento e recarga usam os próprios: uma cópia sem odômetro interromperia o cálculo
    // de consumo do ciclo seguinte.
    const pathname = !fueling
      ? '/expense/new'
      : expense.category === 'recarga'
        ? '/charging/new'
        : '/fueling/new';
    router.push({ pathname, params: { duplicateOf: String(expense.id) } });
  };

  return { edit, remove, duplicate };
}

/** Conteúdo do detalhe: valor, dados, abastecimento, itens, observações, comprovante e lembrete. */
export function ExpenseDetailContent({
  expense,
  fueling,
}: {
  expense: Expense;
  fueling: Fueling | undefined;
}) {
  const { data: vehicles } = useLiveQuery(vehicleQuery(expense.vehicleId), [expense.vehicleId]);
  const { data: items } = useLiveQuery(expenseItemsQuery(expense.id), [expense.id]);
  const { data: reminders } = useLiveQuery(expenseReminderQuery(expense.id), [expense.id]);
  const vehicle = vehicles[0];
  const reminder = reminders[0];

  return (
    <>
      <View style={styles.hero}>
        <CategoryTile category={expense.category} size={56} />
        <Text variant="heading" style={styles.center}>
          {expense.description}
        </Text>
        <MoneyText cents={expense.amountCents} style={styles.amount} />
        <View>
          <Badge label={categoryLabels[expense.category]} />
        </View>
      </View>

      <Card divided>
        {vehicle ? (
          <InfoRow label="Veículo" value={`${vehicleName(vehicle)} · ${vehicle.plate}`} />
        ) : null}
        <InfoRow label="Data" value={formatDateTime(expense.date)} />
        {expense.odometerKm !== null ? (
          <InfoRow label="Odômetro" value={formatKm(expense.odometerKm)} />
        ) : null}
        {expense.place ? <InfoRow label="Local" value={expense.place} /> : null}
        {expense.paymentMethod ? (
          <InfoRow label="Pagamento" value={paymentLabels[expense.paymentMethod]} />
        ) : null}
      </Card>

      {fueling ? (
        <FuelingSection fueling={fueling} charge={expense.category === 'recarga'} />
      ) : null}

      {items.length > 0 ? (
        <>
          <SectionTitle>Itens</SectionTitle>
          <Card divided>
            {items.map((item) => (
              <ListRow
                key={item.id}
                title={item.description}
                trailing={<MoneyText cents={item.amountCents} variant="label" />}
              />
            ))}
            <ListRow
              title="Total"
              trailing={
                <MoneyText
                  cents={items.reduce((sum, item) => sum + item.amountCents, 0)}
                  variant="label"
                />
              }
            />
          </Card>
        </>
      ) : null}

      {expense.notes ? (
        <>
          <SectionTitle>Observações</SectionTitle>
          <Card>
            <Text>{expense.notes}</Text>
          </Card>
        </>
      ) : null}

      {expense.receiptUri ? (
        <>
          <SectionTitle>Comprovante</SectionTitle>
          <Image
            source={{ uri: currentImageUri(expense.receiptUri) }}
            style={styles.receipt}
            accessibilityLabel="Comprovante"
          />
        </>
      ) : null}

      {reminder ? (
        <Card variant="accent">
          <View style={styles.reminder}>
            <IconTile icon={reminderIcons[reminder.kind]} color="primary" background="surface" />
            <View style={styles.reminderText}>
              <Text variant="label">Próximo lembrete: {reminder.title}</Text>
              <Text variant="caption" color="textMuted">
                {reminderDueText(reminder)}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}
    </>
  );
}

/** Linhas do abastecimento (ou da recarga), tanque cheio (ou carga completa) e desconto. */
function FuelingSection({ fueling, charge }: { fueling: Fueling; charge: boolean }) {
  const { data: lines } = useLiveQuery(fuelingLinesQuery(fueling.id), [fueling.id]);

  return (
    <>
      <SectionTitle>{charge ? 'Recarga' : 'Abastecimento'}</SectionTitle>
      <Card divided>
        {lines.map((line) => {
          const unit = quantityUnit(line.fuelType);
          return (
            <ListRow
              key={line.id}
              title={fuelLabels[line.fuelType]}
              subtitle={`${formatQuantity(line.quantity, unit)} × ${formatPriceMilli(line.pricePerUnitMilli)}`}
              trailing={<MoneyText cents={lineAmountCents(line)} variant="label" />}
            />
          );
        })}
        <InfoRow
          label={charge ? 'Carga completa' : 'Tanque cheio'}
          value={fueling.fullTank ? 'Sim' : 'Não'}
        />
        {fueling.discountCents > 0 ? (
          <InfoRow label="Desconto ou cashback" value={`− ${formatCents(fueling.discountCents)}`} />
        ) : null}
      </Card>
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <ListRow
      title={label}
      trailing={
        <Text variant="label" style={styles.value}>
          {value}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm },
  center: { textAlign: 'center' },
  amount: { fontSize: 40, lineHeight: 46 },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reminderText: { flex: 1, gap: 2 },
  value: { flexShrink: 1, textAlign: 'right' },
  receipt: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.card },
});
