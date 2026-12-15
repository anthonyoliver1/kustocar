import { router } from 'expo-router';

import { CategoryTile } from '@/components/expenses/CategoryTile';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow } from '@/components/ui/ListRow';
import { MoneyText } from '@/components/ui/MoneyText';
import type { Expense } from '@/db/schema';
import { formatShortDate } from '@/domain/format';
import { categoryLabels } from '@/domain/labels';

export function RecentExpensesCard({ expenses }: { expenses: Expense[] }) {
  return (
    <Card divided={expenses.length > 0}>
      {expenses.length === 0 ? (
        <EmptyState
          size="compact"
          icon="receipt_long"
          title="Nenhuma despesa lançada"
          description="As últimas despesas deste veículo aparecem aqui."
        />
      ) : (
        expenses.map((expense) => (
          <ListRow
            key={expense.id}
            title={expense.description}
            leading={<CategoryTile category={expense.category} />}
            subtitle={[
              formatShortDate(expense.date),
              categoryLabels[expense.category],
              expense.place,
            ]
              .filter(Boolean)
              .join(' · ')}
            trailing={<MoneyText cents={expense.amountCents} variant="label" />}
            onPress={() =>
              router.push({
                pathname: '/expense/[id]',
                params: { id: String(expense.id) },
              })
            }
          />
        ))
      )}
    </Card>
  );
}
