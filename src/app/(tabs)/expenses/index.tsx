import { useLiveQuery } from "drizzle-orm/expo-sqlite";
import { router, Stack } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  SectionList,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";

import { CategoryTile } from "@/components/expenses/CategoryTile";
import {
  ExpenseDetailContent,
  useExpenseActions,
} from "@/components/expenses/ExpenseDetail";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { ListRow } from "@/components/ui/ListRow";
import { MoneyText } from "@/components/ui/MoneyText";
import { Screen } from "@/components/ui/Screen";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Text } from "@/components/ui/Text";
import { allExpensesQuery } from "@/db/repositories/expenses";
import { fuelingByExpenseQuery } from "@/db/repositories/fuelings";
import { vehiclesQuery } from "@/db/repositories/vehicles";
import { expenseCategories, type Expense } from "@/db/schema";
import {
  emptyExpenseFilter,
  filterExpenses,
  groupByMonth,
  type ExpenseFilter,
} from "@/domain/expenseList";
import { formatCents, formatShortDate } from "@/domain/format";
import { categoryLabels, vehicleName } from "@/domain/labels";
import { categoriesFor } from "@/domain/powertrain";
import { useIsWide } from "@/hooks/useLayout";
import { minTouchSize, radius, spacing, typography } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";
import { ScreenAction } from "@/components/navigation/ScreenAction";

export default function DespesasScreen() {
  const { colors } = useTheme();
  const { data: expenses } = useLiveQuery(allExpensesQuery());
  const { data: vehicles } = useLiveQuery(vehiclesQuery());
  const [filter, setFilter] = useState<ExpenseFilter>(emptyExpenseFilter);
  const wide = useIsWide();
  const { width, height } = useWindowDimensions();
  // Tela larga: a despesa escolhida aparece ao lado da lista. Sem escolha (ou fora do filtro), a primeira.
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const names = new Map(
    vehicles.map((vehicle) => [vehicle.id, vehicleName(vehicle)]),
  );
  // Combustível e Recarga só aparecem se algum veículo usa (ou se já há despesas nelas).
  const categories = expenseCategories.filter(
    (category) =>
      vehicles.some((vehicle) =>
        categoriesFor(vehicle.powertrain).includes(category),
      ) || expenses.some((expense) => expense.category === category),
  );
  const shown = filterExpenses(expenses, filter);
  const sections = groupByMonth(shown).map((group) => ({
    ...group,
    data: group.items,
  }));
  const selected =
    shown.find((expense) => expense.id === selectedId) ?? shown[0];
  const totalCents = shown.reduce(
    (sum, expense) => sum + expense.amountCents,
    0,
  );
  const filtering =
    filter.vehicleId !== null ||
    filter.category !== null ||
    filter.query.trim() !== "";
  const update = (patch: Partial<ExpenseFilter>) =>
    setFilter((current) => ({ ...current, ...patch }));

  const header = (
    <View style={styles.header}>
      <View style={[styles.search, { backgroundColor: colors.surface2 }]}>
        <Icon name="search" size={20} color={colors.textMuted} />
        <TextInput
          accessibilityLabel="Buscar despesas"
          value={filter.query}
          onChangeText={(query) => update({ query })}
          placeholder="Buscar por descrição ou local"
          placeholderTextColor={colors.textMuted}
          clearButtonMode="while-editing"
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.searchInput, typography.body, { color: colors.text }]}
        />
      </View>

      {vehicles.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
          accessibilityLabel="Filtrar por veículo"
        >
          <Chip
            label="Todos"
            selected={filter.vehicleId === null}
            onPress={() => update({ vehicleId: null })}
          />
          {vehicles.map((vehicle) => (
            <Chip
              key={vehicle.id}
              label={vehicleName(vehicle)}
              selected={filter.vehicleId === vehicle.id}
              onPress={() => update({ vehicleId: vehicle.id })}
            />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chips}
        accessibilityLabel="Filtrar por categoria"
      >
        <Chip
          label="Todas"
          selected={filter.category === null}
          onPress={() => update({ category: null })}
        />
        {categories.map((category) => (
          <Chip
            key={category}
            label={categoryLabels[category]}
            selected={filter.category === category}
            onPress={() => update({ category })}
          />
        ))}
      </ScrollView>

      <Card>
        <View style={styles.summary}>
          <View style={styles.flex}>
            <Text variant="caption" color="textMuted">
              Total
            </Text>
            <Text variant="caption" color="textMuted">
              {shown.length} {shown.length === 1 ? "lançamento" : "lançamentos"}
            </Text>
          </View>
          <MoneyText
            cents={totalCents}
            variant="heading"
            style={styles.total}
          />
        </View>
      </Card>
    </View>
  );

  const empty = filtering ? (
    <EmptyState
      icon="search_off"
      title="Nenhuma despesa encontrada"
      description="Tente outro termo ou limpe os filtros."
      action={{
        label: "Limpar filtros",
        variant: "secondary",
        onPress: () => setFilter(emptyExpenseFilter),
      }}
    />
  ) : (
    <EmptyState
      icon="receipt_long"
      title="Nenhuma despesa lançada"
      description="Abastecimentos, manutenções e outros gastos aparecem aqui, separados por mês."
      action={
        vehicles.length > 0
          ? {
              label: "Nova despesa",
              icon: "add",
              onPress: () => router.push("/expense/new"),
            }
          : undefined
      }
    />
  );

  const list = (
    <SectionList
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.content, wide && styles.listWide]}
      sections={sections}
      keyExtractor={(expense) => String(expense.id)}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      renderSectionHeader={({ section }) => (
        <View style={styles.monthHeader}>
          <View style={styles.flex}>
            <SectionTitle>{section.label}</SectionTitle>
          </View>
          <Text variant="label" color="textMuted">
            {formatCents(section.totalCents)}
          </Text>
        </View>
      )}
      renderSectionFooter={() => <View style={styles.sectionGap} />}
      renderItem={({ item, index, section }) => (
        <ExpenseItem
          expense={item}
          vehicleName={names.get(item.vehicleId) ?? ""}
          first={index === 0}
          last={index === section.data.length - 1}
          selected={wide ? item.id === selected?.id : undefined}
          onPress={
            wide
              ? () => setSelectedId(item.id)
              : () =>
                  router.push({
                    pathname: "/expense/[id]",
                    params: { id: String(item.id) },
                  })
          }
        />
      )}
    />
  );

  const action =
    vehicles.length > 0 ? (
      <ScreenAction
        icon="add"
        iosIcon="plus"
        label="Nova despesa"
        onPress={() => router.push("/expense/new")}
      />
    ) : null;

  if (!wide)
    return (
      <Screen>
        {list}
        {action}
      </Screen>
    );

  // Tela larga: lista e detalhe lado a lado; na horizontal o detalhe fica um pouco mais largo.
  const landscape = width > height;
  return (
    <Screen>
      {/* Com duas rolagens lado a lado, o título grande do iOS não acompanha a lista: fica o pequeno. */}
      <Stack.Screen options={{ headerLargeTitleEnabled: false }} />
      <View style={styles.split}>
        <View
          style={[
            { flex: landscape ? 0.8 : 1, borderRightColor: colors.border },
            styles.listPane,
          ]}
        >
          {list}
        </View>
        <View style={{ flex: landscape ? 1.2 : 1 }}>
          {selected ? (
            <ExpensePanel
              key={selected.id}
              expense={selected}
              onSelect={setSelectedId}
            />
          ) : null}
        </View>
      </View>
      {action}
    </Screen>
  );
}

/** Detalhe da despesa escolhida, ao lado da lista (tela larga). */
function ExpensePanel({
  expense,
  onSelect,
}: {
  expense: Expense;
  onSelect: (id: number | null) => void;
}) {
  const { data: fuelings } = useLiveQuery(fuelingByExpenseQuery(expense.id), [
    expense.id,
  ]);
  const fueling = fuelings[0];
  const { edit, remove, duplicate } = useExpenseActions(expense, fueling, {
    // Sem a despesa, o painel mostra a primeira da lista.
    onDeleted: () => onSelect(null),
  });

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.panelActions}>
        <Button label="Excluir" variant="outlineDestructive" onPress={remove} />
        <Button label="Duplicar" variant="secondary" onPress={duplicate} />
        <Button label="Editar" variant="secondary" onPress={edit} />
      </View>
      <ExpenseDetailContent expense={expense} fueling={fueling} />
    </ScrollView>
  );
}

/** Linha da lista; o primeiro e o último item fecham o cartão do mês (cantos e bordas). */
function ExpenseItem({
  expense,
  vehicleName,
  first,
  last,
  selected,
  onPress,
}: {
  expense: Expense;
  vehicleName: string;
  first: boolean;
  last: boolean;
  /** Só na tela larga: a linha cujo detalhe está ao lado. */
  selected: boolean | undefined;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.item,
        {
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: colors.border,
        },
        first && styles.itemFirst,
        last && styles.itemLast,
      ]}
    >
      <View
        style={!first && [styles.divider, { borderTopColor: colors.border }]}
      >
        <ListRow
          title={expense.description}
          subtitle={[formatShortDate(expense.date), vehicleName, expense.place]
            .filter(Boolean)
            .join(" · ")}
          leading={<CategoryTile category={expense.category} />}
          trailing={<MoneyText cents={expense.amountCents} variant="label" />}
          onPress={onPress}
          selected={selected}
          chevron={selected === undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl * 3,
  },
  listWide: {
    paddingLeft: spacing.xl,
  },
  split: {
    flex: 1,
    flexDirection: "row",
  },
  listPane: {
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  panel: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl * 3,
  },
  panelActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  flex: {
    flex: 1,
  },
  search: {
    minHeight: minTouchSize + 2,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.field,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
  },
  chipScroll: {
    marginHorizontal: -spacing.lg,
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  total: {
    fontSize: 26,
    lineHeight: 32,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
  },
  sectionGap: {
    height: spacing.lg,
  },
  item: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
  },
  itemFirst: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    paddingTop: spacing.xs,
  },
  itemLast: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    paddingBottom: spacing.xs,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
