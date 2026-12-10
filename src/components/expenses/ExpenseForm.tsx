import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { router } from "expo-router";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { ScrollView, StyleSheet, View } from "react-native";

import { NextReminderFields } from "@/components/expenses/NextReminderFields";
import { confirmOdometerJump } from "@/components/form/confirmOdometerJump";
import { DateField } from "@/components/form/DateField";
import { FieldGroup, FieldRow } from "@/components/form/FieldGroup";
import { FormKmField, FormPriceField } from "@/components/form/FormDigitsField";
import { FormFooter } from "@/components/form/FormFooter";
import { FormTextField } from "@/components/form/FormTextField";
import { ImageField } from "@/components/form/ImageField";
import { MoneyField } from "@/components/form/MoneyField";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { IconTile } from "@/components/ui/IconTile";
import { ListRow } from "@/components/ui/ListRow";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Text } from "@/components/ui/Text";
import { odometerBefore } from "@/db/repositories/expenses";
import type { Vehicle } from "@/db/schema";
import { formatInputKm, formatKm } from "@/domain/format";
import { categoryLabels, vehicleName } from "@/domain/labels";
import { checkOdometer } from "@/domain/odometer";
import { categoriesFor, compatibleCategory } from "@/domain/powertrain";
import {
  emptyExpenseItem,
  expenseFormSchema,
  typedItemsTotalCents,
  type ExpenseFormInput,
  type ExpenseFormOutput,
} from "@/forms/expenseForm";
import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

const DATE_TIME = "yyyy-MM-dd'T'HH:mm";

type ExpenseFormProps = {
  mode: "create" | "edit";
  /** Na criação, os veículos que podem receber a despesa; na edição, só o dela. */
  vehicles: readonly Vehicle[];
  defaultValues: ExpenseFormInput;
  /** Edição: a despesa já tem lembrete ligado, então "Lembrar da próxima" não aparece. */
  hasReminder?: boolean;
  /** Edição: id da despesa, que fica de fora do "último registro" do odômetro. */
  editingExpenseId?: number;
  onSave: (values: ExpenseFormOutput) => void;
};

/** Formulário da despesa, usado para criar (modal Nova despesa) e para editar. */
export function ExpenseForm({
  mode,
  vehicles,
  defaultValues,
  hasReminder = false,
  editingExpenseId,
  onSave,
}: ExpenseFormProps) {
  const { colors } = useTheme();
  const { control, handleSubmit, setError, clearErrors, setValue, formState } =
    useForm<ExpenseFormInput, unknown, ExpenseFormOutput>({
      resolver: zodResolver(expenseFormSchema),
      defaultValues,
    });
  const vehicleId = useWatch({ control, name: "vehicleId" });
  const category = useWatch({ control, name: "category" });
  const {
    fields: itemFields,
    append: addItem,
    remove: removeItem,
  } = useFieldArray({ control, name: "items" });
  const items = useWatch({ control, name: "items" });
  // Com itens, o valor da despesa é a soma deles e deixa de ser digitado.
  const hasItems = itemFields.length > 0;
  const vehicle = vehicles.find((item) => item.id === vehicleId);
  if (!vehicle) return null;

  // Combustível e Recarga conforme a motorização; na edição a categoria salva continua na lista.
  const allowed = categoriesFor(vehicle.powertrain);
  const categories =
    mode === "create" || allowed.includes(defaultValues.category)
      ? allowed
      : [defaultValues.category, ...allowed];

  const chooseVehicle = (next: Vehicle) => {
    if (next.id === vehicle.id) return;
    setValue("vehicleId", next.id);
    setValue("category", compatibleCategory(category, next.powertrain));
    // O km digitado era do outro veículo: salvo neste, poderia subir o odômetro dele.
    setValue("odometerKm", "");
    clearErrors("odometerKm");
  };

  const save = async (values: ExpenseFormOutput) => {
    const { odometerKm } = values;
    // Na edição, só valida o odômetro se ele mudou.
    const changed =
      mode === "create" ||
      String(odometerKm ?? "") !== defaultValues.odometerKm.replace(/\D/g, "");
    // Na criação, o último registro é o odômetro do veículo. Na edição, o da própria despesa entra
    // nele, então vale o maior das outras despesas anteriores: assim um km errado pode ser corrigido.
    const lastKm =
      editingExpenseId === undefined
        ? vehicle.odometerKm
        : odometerBefore(vehicle.id, values.date, editingExpenseId);
    if (odometerKm !== null && changed && lastKm !== null) {
      const check = checkOdometer(odometerKm, lastKm);
      if (check === "below_last") {
        setError("odometerKm", {
          message: `Menor que o último registro (${formatKm(lastKm)}).`,
        });
        return;
      }
      if (
        check === "needs_confirmation" &&
        !(await confirmOdometerJump(odometerKm - lastKm))
      ) {
        return;
      }
    }
    onSave(values);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {mode === "create" && vehicles.length > 1 ? (
          <>
            <Text variant="label" color="textMuted">
              Veículo
            </Text>
            <View style={styles.chips}>
              {vehicles.map((item) => (
                <Chip
                  key={item.id}
                  label={vehicleName(item)}
                  selected={item.id === vehicle.id}
                  onPress={() => chooseVehicle(item)}
                />
              ))}
            </View>
          </>
        ) : (
          <Text variant="caption" color="textMuted" style={styles.center}>
            {vehicleName(vehicle)}
          </Text>
        )}
        <Controller
          control={control}
          name="amountCents"
          render={({ field, fieldState }) =>
            hasItems ? (
              <MoneyField
                label="Valor"
                cents={typedItemsTotalCents(items)}
                onChange={field.onChange}
                readOnly
                helper="Soma dos itens"
              />
            ) : (
              <MoneyField
                label="Valor"
                cents={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )
          }
        />

        <Text variant="label" color="textMuted">
          Categoria
        </Text>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <View style={styles.chips}>
              {categories.map((item) => (
                <Chip
                  key={item}
                  label={categoryLabels[item]}
                  selected={field.value === item}
                  onPress={() => field.onChange(item)}
                />
              ))}
            </View>
          )}
        />

        {mode === "create" && category === "combustivel" ? (
          <Card variant="accent">
            <ListRow
              title="Registrar como abastecimento"
              subtitle="Litros, preço e tanque cheio para calcular o consumo"
              leading={
                <IconTile
                  icon="local_gas_station"
                  color="primary"
                  background="surface"
                />
              }
              onPress={() =>
                router.replace({
                  pathname: "/fueling/new",
                  params: { vehicleId: String(vehicle.id) },
                })
              }
            />
          </Card>
        ) : null}
        {mode === "create" && category === "recarga" ? (
          <Card variant="accent">
            <ListRow
              title="Registrar como recarga"
              subtitle="kWh, preço e carga completa para calcular o consumo"
              leading={
                <IconTile
                  icon="ev_station"
                  color="primary"
                  background="surface"
                />
              }
              onPress={() =>
                router.replace({
                  pathname: "/charging/new",
                  params: { vehicleId: String(vehicle.id) },
                })
              }
            />
          </Card>
        ) : null}

        <FieldGroup>
          <FormTextField
            variant="grouped"
            control={control}
            name="description"
            label="Descrição"
            placeholder="Ex.: Troca de óleo"
          />
          <FieldRow>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <DateField
                  variant="grouped"
                  label="Data"
                  value={parseISO(field.value)}
                  onChange={(date) =>
                    date && field.onChange(format(date, DATE_TIME))
                  }
                />
              )}
            />
            <FormKmField
              variant="grouped"
              control={control}
              name="odometerKm"
              label="Odômetro (km, opcional)"
              placeholder={formatInputKm(vehicle.odometerKm)}
            />
          </FieldRow>
          <FormTextField
            variant="grouped"
            control={control}
            name="place"
            label="Local / fornecedor (opcional)"
          />
        </FieldGroup>

        {hasReminder ? null : (
          <NextReminderFields control={control} vehicle={vehicle} />
        )}

        <View style={styles.items}>
          <SectionTitle>Itens (opcional)</SectionTitle>
          {hasItems ? (
            <FieldGroup>
              {itemFields.map((item, index) => (
                <View key={item.id} style={styles.itemRow}>
                  <View style={styles.itemDescription}>
                    <FormTextField
                      variant="grouped"
                      control={control}
                      name={`items.${index}.description`}
                      label={`Item ${index + 1}`}
                      placeholder="Ex.: Filtro de óleo"
                    />
                  </View>
                  <View
                    style={[
                      styles.itemAmount,
                      { borderLeftColor: colors.border },
                    ]}
                  >
                    <FormPriceField
                      variant="grouped"
                      control={control}
                      name={`items.${index}.amount`}
                      label="Valor (R$)"
                    />
                  </View>
                  <IconButton
                    icon="close"
                    color="textMuted"
                    accessibilityLabel={`Remover item ${index + 1}`}
                    onPress={() => removeItem(index)}
                  />
                </View>
              ))}
            </FieldGroup>
          ) : (
            <Text variant="caption" color="textMuted">
              Detalhe peças e serviços. Com itens, o valor da despesa é a soma
              deles.
            </Text>
          )}
          <Button
            label="Adicionar item"
            icon="add"
            variant="dashed"
            onPress={() => addItem(emptyExpenseItem())}
          />
        </View>

        <Controller
          control={control}
          name="receiptUri"
          render={({ field }) => (
            <ImageField
              label="Anexar nota fiscal ou recibo"
              uri={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </ScrollView>
      <FormFooter>
        <Button
          label={mode === "create" ? "Salvar despesa" : "Salvar alterações"}
          onPress={handleSubmit(save)}
          disabled={formState.isSubmitting}
        />
      </FormFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  center: {
    textAlign: "center",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  items: {
    gap: spacing.sm,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  itemDescription: {
    flex: 3,
  },
  itemAmount: {
    flex: 2,
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
});
