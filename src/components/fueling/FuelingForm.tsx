import { zodResolver } from '@hookform/resolvers/zod';
import { format, parseISO, set } from 'date-fns';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';

import { confirmOdometerJump } from '@/components/form/confirmOdometerJump';
import { DateField } from '@/components/form/DateField';
import { FieldCell, FieldGroup, FieldRow } from '@/components/form/FieldGroup';
import { FormFooter } from '@/components/form/FormFooter';
import { FormPriceField } from '@/components/form/FormDigitsField';
import { FormTextField } from '@/components/form/FormTextField';
import { ImageField } from '@/components/form/ImageField';
import { SwitchRow } from '@/components/form/SwitchRow';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { MoneyText } from '@/components/ui/MoneyText';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StackedBar } from '@/components/ui/StackedBar';
import { Text } from '@/components/ui/Text';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { fuelingHistoryLinesQuery, fuelingHistoryQuery } from '@/db/repositories/fuelings';
import { fuelTypes, paymentMethods, type Vehicle } from '@/db/schema';
import {
  formatCents,
  formatKm,
  formatPercent,
  formatPriceMilli,
  formatQuantity,
  formatShortDate,
} from '@/domain/format';
import {
  acceptsGasolineAndEthanol,
  comparisonPrices,
  energyCategories,
  energyOptions,
  fuelingPreview,
  lastPriceOf,
  lineAmountCents,
  mixtureSummary,
  priceVariation,
  quantityUnit,
  totalPaidCents,
  toFuelingRecords,
  type EnergyKind,
  type FuelLine,
} from '@/domain/fueling';
import { parseCents, parseMilli } from '@/domain/input';
import { fuelLabels, paymentLabels, vehicleName } from '@/domain/labels';
import { checkOdometer } from '@/domain/odometer';
import { useIsWide } from '@/hooks/useLayout';
import {
  emptyFuelLine,
  fuelingFormSchema,
  fuelLinesFromForm,
  linesForFuels,
  type FuelingFormInput,
  type FuelingFormOutput,
} from '@/forms/fuelingForm';
import { spacing, type ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { energyCopy } from './energyCopy';
import { EthanolGasolineCard } from './EthanolGasolineCard';
import { FuelingResultCard } from './FuelingResultCard';
import { FuelLineCard } from './FuelLineCard';
import { LocationField } from './LocationField';
import { OdometerField } from './OdometerField';

const DATE_TIME = "yyyy-MM-dd'T'HH:mm";
const LINE_COLORS: readonly ColorToken[] = ['catFuel', 'catMaintenance'];

export type FuelingSave = {
  values: FuelingFormOutput;
  lines: FuelLine[];
  totalCents: number;
  discountCents: number;
};

type FuelingFormProps = {
  mode: 'create' | 'edit';
  /** Abastecimento (combustível) ou recarga (energia elétrica). */
  energy: EnergyKind;
  defaultValues: FuelingFormInput;
  /** Veículos que a pessoa pode escolher (só no modo criação). */
  vehicles: readonly Vehicle[];
  /** Edição: despesa do abastecimento sendo editado (fica fora do histórico). */
  editingExpenseId?: number;
  onSave: (save: FuelingSave) => void;
};

export function FuelingForm({
  mode,
  energy,
  defaultValues,
  vehicles,
  editingExpenseId,
  onSave,
}: FuelingFormProps) {
  const { colors } = useTheme();
  const wide = useIsWide();
  const copy = energyCopy[energy];
  const modeOptions = [
    { value: 'liters', label: copy.quantityMode },
    { value: 'amount', label: 'Valor pago' },
  ] as const;
  const { control, handleSubmit, getValues, setError, setValue, formState } = useForm<
    FuelingFormInput,
    unknown,
    FuelingFormOutput
  >({ resolver: zodResolver(fuelingFormSchema), defaultValues });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'lines' });
  const form = useWatch({ control });

  const { data: allFuelings } = useLiveQuery(fuelingHistoryQuery());
  const { data: allLines } = useLiveQuery(fuelingHistoryLinesQuery());

  const vehicle = vehicles.find((item) => item.id === form.vehicleId) ?? null;
  const fuels = energyOptions(energy, vehicle?.fuelsAccepted ?? [], fuelTypes);

  // Histórico do veículo antes deste abastecimento (na edição, o próprio e os seguintes ficam de fora).
  // Abastecimentos e recargas têm históricos separados.
  const vehicleFuelings = allFuelings.filter(
    (item) => item.vehicleId === form.vehicleId && item.category === energyCategories[energy],
  );
  const editingIndex = vehicleFuelings.findIndex((item) => item.expenseId === editingExpenseId);
  const history = editingIndex === -1 ? vehicleFuelings : vehicleFuelings.slice(0, editingIndex);
  const historyLines: FuelLine[] = history.flatMap((item) =>
    allLines.filter((line) => line.fuelingId === item.fuelingId),
  );
  const previous = history.at(-1);

  const fuelingMode = form.mode ?? 'liters';
  const lines = fuelLinesFromForm(fuelingMode, (form.lines ?? []).map(withDefaults));
  const discountCents = parseCents(form.discount ?? '') ?? 0;
  const totalCents = totalPaidCents(lines, discountCents);
  const mixture = mixtureSummary(lines);
  const odometerKm = parseOdometer(form.odometerKm);
  const hasGnv = lines.some((line) => line.fuelType === 'gnv');

  const preview = fuelingPreview({
    history: toFuelingRecords(history, allLines),
    current: {
      odometerKm: odometerKm ?? 0,
      fullTank: form.fullTank ?? true,
      quantity: mixture.totalLiters,
      hasGnv,
    },
    totalCents,
    capacity:
      energy === 'charge'
        ? (vehicle?.batteryCapacityKwh ?? null)
        : (vehicle?.tankCapacityL ?? null),
  });
  const kmSincePrevious =
    odometerKm !== null && previous?.odometerKm != null ? odometerKm - previous.odometerKm : null;

  const chooseVehicle = (next: Vehicle) => {
    if (next.id === form.vehicleId) return;
    setValue('vehicleId', next.id);
    setValue('odometerKm', String(next.odometerKm));
    replace(
      linesForFuels(getValues('lines'), energyOptions(energy, next.fuelsAccepted, fuelTypes)),
    );
  };

  const save = async (values: FuelingFormOutput) => {
    const lastKm =
      mode === 'create' ? (vehicle?.odometerKm ?? null) : (previous?.odometerKm ?? null);
    if (lastKm !== null) {
      const check = checkOdometer(values.odometerKm, lastKm);
      if (check === 'below_last') {
        setError('odometerKm', {
          message: `Menor que o último registro (${formatKm(lastKm)}).`,
        });
        return;
      }
      if (
        check === 'needs_confirmation' &&
        !(await confirmOdometerJump(values.odometerKm - lastKm))
      )
        return;
    }
    onSave({
      values,
      lines: fuelLinesFromForm(values.mode, values.lines),
      totalCents,
      discountCents,
    });
  };

  const date = parseISO(form.date ?? defaultValues.date);

  // Blocos do formulário. No celular seguem uma coluna; na tela larga, os dados ficam à esquerda e o
  // resumo (total, mistura, etanol × gasolina e resultado) à direita.
  const entry = (
    <>
      {mode === 'create' && vehicles.length > 1 ? (
        <View style={styles.chips}>
          {vehicles.map((item) => (
            <Chip
              key={item.id}
              label={vehicleName(item)}
              selected={item.id === form.vehicleId}
              onPress={() => chooseVehicle(item)}
            />
          ))}
        </View>
      ) : vehicle ? (
        <Text variant="caption" color="textMuted" style={styles.center}>
          {vehicleName(vehicle)}
        </Text>
      ) : null}

      <OdometerField
        control={control}
        kmSincePrevious={kmSincePrevious}
        helper={
          previous?.odometerKm != null
            ? `Toque para corrigir com o km do painel. ${copy.last}: ${formatKm(previous.odometerKm)} em ${formatShortDate(previous.date)}.`
            : copy.first
        }
      />

      {/* Na coluna estreita da tela larga, o título fica acima do seletor para não quebrar. */}
      <View style={wide ? styles.sectionStacked : styles.sectionRow}>
        <View style={wide ? undefined : styles.flex}>
          <SectionTitle>{copy.section}</SectionTitle>
        </View>
        <View style={wide ? undefined : styles.modeSwitch}>
          <Controller
            control={control}
            name="mode"
            render={({ field }) => (
              <SegmentedControl
                options={modeOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </View>
      </View>

      {fields.map((field, index) => {
        const input = withDefaults(form.lines?.[index] ?? {});
        const line = fuelLinesFromForm(fuelingMode, [input])[0];
        const unit = quantityUnit(input.fuelType);
        const price = parseMilli(input.price);
        const variation = price
          ? priceVariation(price, lastPriceOf(historyLines, input.fuelType))
          : null;
        return (
          <FuelLineCard
            key={field.id}
            control={control}
            index={index}
            mode={fuelingMode}
            energy={energy}
            fuels={fuels}
            unit={unit}
            color={LINE_COLORS[index] ?? 'catFuel'}
            derived={
              fuelingMode === 'liters'
                ? {
                    label: 'Subtotal',
                    value: line ? formatCents(lineAmountCents(line)) : '—',
                  }
                : {
                    label: unit === 'm³' ? 'Volume' : unit === 'kWh' ? 'kWh' : 'Litros',
                    value: line ? formatQuantity(line.quantity, unit) : '—',
                  }
            }
            priceNote={variationText(variation, lastPriceOf(historyLines, input.fuelType), energy)}
            onRemove={fields.length > 1 ? () => remove(index) : undefined}
          />
        );
      })}

      {energy === 'fuel' && fields.length < 2 ? (
        <Button
          label="Adicionar outro combustível (mistura)"
          icon="add"
          variant="dashed"
          onPress={() =>
            append(
              emptyFuelLine(fuels.find((fuel) => fuel !== form.lines?.[0]?.fuelType) ?? fuels[0]!),
            )
          }
        />
      ) : null}
    </>
  );
  const mixBlock = (
    <>
      {lines.length > 1 ? (
        <View style={styles.mix}>
          <StackedBar
            accessibilityLabel="Proporção da mistura"
            segments={lines.map((line, index) => ({
              value: line.quantity,
              color: LINE_COLORS[index] ?? 'catFuel',
            }))}
          />
          <Text variant="caption" color="textMuted">
            {mixture.proportions
              .map(
                (item) =>
                  `${formatPercent(item.percent)} ${fuelLabels[item.fuelType].toLowerCase()}`,
              )
              .join(' · ')}
          </Text>
        </View>
      ) : null}
    </>
  );
  const comparison = (
    <>
      {energy === 'fuel' && vehicle && acceptsGasolineAndEthanol(vehicle.fuelsAccepted) ? (
        <EthanolGasolineCard {...comparisonPrices(lines, historyLines)} />
      ) : null}
    </>
  );
  const totalBlock = (
    <>
      <View style={styles.total}>
        <View style={styles.flex}>
          <Text variant="label" color="textMuted">
            Total pago
          </Text>
          <Text variant="caption" color="textMuted">
            {formatQuantity(
              mixture.totalLiters,
              energy === 'charge' ? 'kWh' : hasGnv && lines.length === 1 ? 'm³' : 'L',
            )}
          </Text>
        </View>
        <View style={styles.totalValue}>
          <MoneyText cents={totalCents} style={styles.totalAmount} />
          {discountCents > 0 ? (
            <Text variant="caption" color="success">
              − {formatCents(discountCents)} de desconto
            </Text>
          ) : null}
        </View>
      </View>
    </>
  );
  const detailsBlock = (
    <>
      <SectionTitle>Detalhes</SectionTitle>
      <FieldGroup>
        <FieldRow>
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <DateField
                variant="grouped"
                label="Data"
                value={date}
                onChange={(picked) =>
                  picked &&
                  field.onChange(
                    format(
                      set(date, {
                        year: picked.getFullYear(),
                        month: picked.getMonth(),
                        date: picked.getDate(),
                      }),
                      DATE_TIME,
                    ),
                  )
                }
              />
            )}
          />
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <DateField
                variant="grouped"
                label="Hora"
                mode="time"
                value={date}
                onChange={(picked) =>
                  picked &&
                  field.onChange(
                    format(
                      set(date, {
                        hours: picked.getHours(),
                        minutes: picked.getMinutes(),
                      }),
                      DATE_TIME,
                    ),
                  )
                }
              />
            )}
          />
        </FieldRow>
        <FormTextField
          variant="grouped"
          control={control}
          name="place"
          label={copy.place}
          autoCorrect={false}
        />
        <FieldCell>
          <Text variant="caption" color="textMuted">
            Pagamento
          </Text>
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <View style={styles.chips}>
                {paymentMethods.map((method) => (
                  <Chip
                    key={method}
                    label={paymentLabels[method]}
                    selected={field.value === method}
                    onPress={() => field.onChange(field.value === method ? null : method)}
                  />
                ))}
              </View>
            )}
          />
        </FieldCell>
        <FormPriceField
          variant="grouped"
          control={control}
          name="discount"
          label="Desconto ou cashback (R$, opcional)"
        />
        <FieldCell>
          <Controller
            control={control}
            name="fullTank"
            render={({ field }) => (
              <SwitchRow
                label={copy.full}
                description="Necessário para calcular o consumo"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </FieldCell>
      </FieldGroup>
    </>
  );
  const resultBlock = (
    <>
      <FuelingResultCard energy={energy} fullTank={form.fullTank ?? true} preview={preview} />
    </>
  );
  const notesBlock = (
    <>
      <FieldGroup>
        <FormTextField
          variant="grouped"
          control={control}
          name="notes"
          label="Observações (opcional)"
          placeholder="Ex.: calibrei os pneus"
          multiline
        />
      </FieldGroup>
      <Controller
        control={control}
        name="receiptUri"
        render={({ field }) => (
          <ImageField label={copy.photo} uri={field.value} onChange={field.onChange} />
        )}
      />
    </>
  );

  const locationBlock = <LocationField control={control} mode={mode} />;

  const footerBlock = (
    <FormFooter>
      <Button
        label={`${copy.save} · ${formatCents(totalCents)}`}
        onPress={handleSubmit(save)}
        disabled={formState.isSubmitting}
      />
    </FormFooter>
  );

  if (wide) {
    return (
      <View style={styles.screen}>
        <View style={styles.split}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            style={[styles.flex, styles.leftPane, { borderRightColor: colors.border }]}
            contentContainerStyle={[styles.content, styles.contentWide]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {entry}
            {detailsBlock}
            {notesBlock}
            {locationBlock}
          </ScrollView>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="automatic"
            style={styles.flex}
            contentContainerStyle={[styles.content, styles.contentWide]}
            keyboardShouldPersistTaps="handled"
          >
            <Card>
              {totalBlock}
              {mixBlock}
            </Card>
            {comparison}
            {resultBlock}
          </ScrollView>
        </View>
        {footerBlock}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {entry}
        {mixBlock}
        {comparison}
        {totalBlock}
        {detailsBlock}
        {resultBlock}
        {notesBlock}
        {locationBlock}
      </ScrollView>
      {footerBlock}
    </View>
  );
}

function withDefaults(line: Partial<FuelingFormInput['lines'][number]>) {
  return {
    fuelType: line.fuelType ?? 'gasolina_comum',
    quantity: line.quantity ?? '',
    amount: line.amount ?? '',
    price: line.price ?? '',
  };
}

function parseOdometer(text: string | undefined): number | null {
  const digits = (text ?? '').replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
}

function variationText(
  variation: ReturnType<typeof priceVariation>,
  lastPrice: number | null,
  energy: EnergyKind,
): string | null {
  if (!variation || lastPrice === null) return null;
  if (Math.abs(variation.diffPercent) < 0.5) return energyCopy[energy].samePrice;
  const direction = variation.diffPercent > 0 ? 'Subiu' : 'Caiu';
  return `${direction} ${formatPercent(variation.diffPercent)} ${energyCopy[energy].since} (${formatPriceMilli(lastPrice)})`;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  contentWide: { paddingHorizontal: spacing.xl },
  split: { flex: 1, flexDirection: 'row' },
  leftPane: { borderRightWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  mix: { gap: spacing.sm },
  total: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  totalValue: { alignItems: 'flex-end' },
  totalAmount: { fontSize: 32, lineHeight: 38 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sectionStacked: { gap: spacing.sm },
  modeSwitch: { width: 210 },
});
