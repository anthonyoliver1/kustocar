import { zodResolver } from '@hookform/resolvers/zod';
import { format, parseISO } from 'date-fns';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DateField } from '@/components/form/DateField';
import { FieldCell, FieldGroup, FieldRow } from '@/components/form/FieldGroup';
import { FormKmField } from '@/components/form/FormDigitsField';
import { FormFooter } from '@/components/form/FormFooter';
import { FormTextField } from '@/components/form/FormTextField';
import { ImageField } from '@/components/form/ImageField';
import { SwitchRow } from '@/components/form/SwitchRow';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { fuelTypes, vehicleTypes, type Powertrain } from '@/db/schema';
import { formatKm } from '@/domain/format';
import { fuelLabels, vehicleTypeLabels } from '@/domain/labels';
import { checkOdometer } from '@/domain/odometer';
import { usesCharging, usesFuel } from '@/domain/powertrain';
import {
  vehicleFormSchema,
  type VehicleFormInput,
  type VehicleFormOutput,
} from '@/forms/vehicleForm';
import { spacing } from '@/theme/tokens';

const typeOptions = vehicleTypes.map((value) => ({ value, label: vehicleTypeLabels[value] }));
/** Plug-in é um detalhe do híbrido: o seletor mostra três opções e o switch decide o plug-in. */
const powertrainOptions = [
  { value: 'combustao', label: 'Combustão' },
  { value: 'hibrido', label: 'Híbrido' },
  { value: 'eletrico', label: 'Elétrico' },
] as const;
type PowertrainOption = (typeof powertrainOptions)[number]['value'];
const toOption = (powertrain: Powertrain): PowertrainOption =>
  powertrain === 'hibrido_plugin' ? 'hibrido' : powertrain;

const ipvaOptions = [
  { value: 'cota_unica', label: 'Cota única' },
  { value: 'parcelado', label: 'Parcelado' },
] as const;

const toDay = (date: Date | null) => (date ? format(date, 'yyyy-MM-dd') : null);
const fromDay = (day: string | null) => (day ? parseISO(day) : null);

type VehicleFormProps = {
  mode: 'create' | 'edit';
  defaultValues: VehicleFormInput;
  /** Edição: maior odômetro já registrado nas despesas; o veículo não pode ficar abaixo dele. */
  minOdometerKm?: number | null;
  onSave: (values: VehicleFormOutput) => void;
};

/** Formulário do Cadastro de veículo, usado para criar e para editar. */
export function VehicleForm({
  mode,
  defaultValues,
  minOdometerKm = null,
  onSave,
}: VehicleFormProps) {
  const { control, handleSubmit, setError, formState } = useForm<
    VehicleFormInput,
    unknown,
    VehicleFormOutput
  >({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues,
  });
  const remindersEnabled = useWatch({ control, name: 'remindersEnabled' });
  const ipvaPayment = useWatch({ control, name: 'ipvaPayment' });
  const powertrain = useWatch({ control, name: 'powertrain' });

  const save = (values: VehicleFormOutput) => {
    if (
      minOdometerKm !== null &&
      checkOdometer(values.odometerKm, minOdometerKm) === 'below_last'
    ) {
      setError('odometerKm', {
        message: `Menor que o último registro (${formatKm(minOdometerKm)}).`,
      });
      return;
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
        <View style={styles.top}>
          <Controller
            control={control}
            name="photoUri"
            render={({ field }) => (
              <ImageField
                variant="tile"
                label="Foto do veículo"
                uri={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <View style={styles.type}>
            <Text variant="caption" color="textMuted">
              Tipo
            </Text>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <SegmentedControl
                  options={typeOptions}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </View>
        </View>

        <SectionTitle>Identificação</SectionTitle>
        <FieldGroup>
          <FieldRow>
            <FormTextField
              variant="grouped"
              control={control}
              name="brand"
              label="Marca"
              placeholder="Ex.: Honda"
              autoCapitalize="words"
              autoCorrect={false}
            />
            <FormTextField
              variant="grouped"
              control={control}
              name="model"
              label="Modelo"
              placeholder="Ex.: Civic EXL"
              autoCapitalize="words"
              autoCorrect={false}
            />
          </FieldRow>
          <FieldRow>
            <FormTextField
              variant="grouped"
              control={control}
              name="yearManufacture"
              label="Ano fab."
              placeholder="2019"
              keyboardType="number-pad"
              maxLength={4}
            />
            <FormTextField
              variant="grouped"
              control={control}
              name="yearModel"
              label="Ano modelo"
              placeholder="2020"
              keyboardType="number-pad"
              maxLength={4}
            />
            <FormTextField
              variant="grouped"
              control={control}
              name="plate"
              label="Placa"
              placeholder="ABC1D23"
              format={(text) => text.toUpperCase()}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
            />
          </FieldRow>
          <FormTextField
            variant="grouped"
            control={control}
            name="nickname"
            label="Apelido (opcional)"
            placeholder="Ex.: Carro do trabalho"
          />
        </FieldGroup>

        <SectionTitle>{usesFuel(powertrain) ? 'Combustível e uso' : 'Bateria e uso'}</SectionTitle>
        <Controller
          control={control}
          name="powertrain"
          render={({ field }) => (
            <FieldGroup>
              <FieldCell>
                <Text variant="caption" color="textMuted">
                  Motorização
                </Text>
                <SegmentedControl
                  options={powertrainOptions}
                  value={toOption(field.value)}
                  onChange={(option) => field.onChange(option)}
                />
              </FieldCell>
              {toOption(field.value) === 'hibrido' ? (
                <FieldCell>
                  <SwitchRow
                    label="Plug-in"
                    description="Recarrega na tomada, além de abastecer"
                    value={field.value === 'hibrido_plugin'}
                    onChange={(plugIn) => field.onChange(plugIn ? 'hibrido_plugin' : 'hibrido')}
                  />
                </FieldCell>
              ) : null}
            </FieldGroup>
          )}
        />
        {usesFuel(powertrain) ? (
          <Controller
            control={control}
            name="fuelsAccepted"
            render={({ field, fieldState }) => (
              <View style={styles.fieldGap}>
                <View style={styles.chips} accessibilityLabel="Combustíveis aceitos">
                  {fuelTypes.map((fuel) => {
                    const selected = field.value.includes(fuel);
                    return (
                      <Chip
                        key={fuel}
                        label={fuelLabels[fuel]}
                        selected={selected}
                        checkmark
                        onPress={() =>
                          field.onChange(
                            selected
                              ? field.value.filter((item) => item !== fuel)
                              : [...field.value, fuel],
                          )
                        }
                      />
                    );
                  })}
                </View>
                {fieldState.error ? (
                  <Text variant="caption" color="danger">
                    {fieldState.error.message}
                  </Text>
                ) : null}
              </View>
            )}
          />
        ) : null}
        <FieldGroup>
          <FieldRow>
            {usesFuel(powertrain) ? (
              <FormTextField
                variant="grouped"
                control={control}
                name="tankCapacityL"
                label="Tanque (litros)"
                placeholder="47"
                keyboardType="decimal-pad"
              />
            ) : null}
            {usesCharging(powertrain) ? (
              <FormTextField
                variant="grouped"
                control={control}
                name="batteryCapacityKwh"
                label={powertrain === 'eletrico' ? 'Bateria (kWh)' : 'Bateria (kWh, opcional)'}
                placeholder={powertrain === 'eletrico' ? '60' : '18'}
                keyboardType="decimal-pad"
              />
            ) : null}
            <FormKmField
              variant="grouped"
              control={control}
              name="odometerKm"
              label="Odômetro atual (km)"
              placeholder="48.320"
            />
          </FieldRow>
        </FieldGroup>

        <SectionTitle>Documentos e seguro</SectionTitle>
        <FieldGroup>
          <FormTextField
            variant="grouped"
            control={control}
            name="renavam"
            label="RENAVAM (opcional)"
            placeholder="11 dígitos"
            keyboardType="number-pad"
            maxLength={11}
          />
          <FieldCell>
            <Text variant="caption" color="textMuted">
              Como você paga o IPVA
            </Text>
            <Controller
              control={control}
              name="ipvaPayment"
              render={({ field }) => (
                <SegmentedControl
                  options={ipvaOptions}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FieldCell>
          <FieldRow>
            <FormTextField
              variant="grouped"
              control={control}
              name="insurer"
              label="Seguradora"
              placeholder="Opcional"
              autoCapitalize="words"
              autoCorrect={false}
            />
            <Controller
              control={control}
              name="policyEndDate"
              render={({ field }) => (
                <DateField
                  variant="grouped"
                  label="Fim da apólice"
                  value={fromDay(field.value)}
                  onChange={(date) => field.onChange(toDay(date))}
                  optional
                />
              )}
            />
          </FieldRow>
          <FieldCell>
            <Controller
              control={control}
              name="remindersEnabled"
              render={({ field }) => (
                <SwitchRow
                  label={
                    mode === 'create' ? 'Criar lembretes de vencimento' : 'Lembretes de vencimento'
                  }
                  description={
                    mode === 'create'
                      ? 'Seguro no fim da apólice; IPVA e licenciamento nas datas abaixo'
                      : 'Avisar sobre os vencimentos deste veículo'
                  }
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FieldCell>
          {/* No cadastro, as datas só criam lembretes com o switch ligado; na edição elas mostram e
              ajustam os vencimentos em aberto, e o switch só liga ou desliga os avisos. */}
          {mode === 'edit' || remindersEnabled ? (
            <FieldRow>
              <Controller
                control={control}
                name="ipvaDueDate"
                render={({ field }) => (
                  <DateField
                    variant="grouped"
                    label={
                      ipvaPayment !== 'parcelado'
                        ? 'Vencimento do IPVA'
                        : mode === 'edit'
                          ? 'IPVA (próxima parcela)'
                          : 'IPVA (1ª parcela)'
                    }
                    value={fromDay(field.value)}
                    onChange={(date) => field.onChange(toDay(date))}
                    // Na edição, campo vazio não apaga o vencimento, então não há "Limpar data".
                    optional={mode === 'create'}
                  />
                )}
              />
              <Controller
                control={control}
                name="licensingDueDate"
                render={({ field }) => (
                  <DateField
                    variant="grouped"
                    label="Licenciamento"
                    value={fromDay(field.value)}
                    onChange={(date) => field.onChange(toDay(date))}
                    // Na edição, campo vazio não apaga o vencimento, então não há "Limpar data".
                    optional={mode === 'create'}
                  />
                )}
              />
            </FieldRow>
          ) : null}
        </FieldGroup>
      </ScrollView>
      <FormFooter>
        <Button
          label={mode === 'create' ? 'Salvar veículo' : 'Salvar alterações'}
          onPress={handleSubmit(save)}
          disabled={formState.isSubmitting}
        />
      </FormFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fieldGap: { gap: spacing.xs },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  type: { flex: 1, gap: spacing.sm },
});
