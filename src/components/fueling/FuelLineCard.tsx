import { Controller, type Control } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { FormPriceField } from '@/components/form/FormDigitsField';
import { FormTextField } from '@/components/form/FormTextField';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import type { EnergyType } from '@/db/schema';
import type { EnergyKind } from '@/domain/fueling';
import { fuelLabels } from '@/domain/labels';
import type { FuelingFormInput, FuelingFormOutput, FuelingMode } from '@/forms/fuelingForm';
import { spacing, type ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type FuelLineCardProps = {
  control: Control<FuelingFormInput, unknown, FuelingFormOutput>;
  index: number;
  mode: FuelingMode;
  /** Abastecimento ou recarga: a recarga não mostra a escolha de combustível. */
  energy: EnergyKind;
  fuels: readonly EnergyType[];
  unit: 'L' | 'm³' | 'kWh';
  color: ColorToken;
  /** Terceira coluna: "Subtotal" no modo quantidade, ou a quantidade no modo valor pago. */
  derived: { label: string; value: string };
  /** Variação em relação ao último preço do mesmo combustível. */
  priceNote: string | null;
  onRemove?: () => void;
};

const quantityLabels = { L: 'Litros', 'm³': 'Volume (m³)', kWh: 'kWh' } as const;
const unitWords = { L: 'litro', 'm³': 'm³', kWh: 'kWh' } as const;

/** Uma linha do abastecimento (ou da recarga): tipo, quantidade (ou valor pago) e preço. */
export function FuelLineCard({
  control,
  index,
  mode,
  energy,
  fuels,
  unit,
  color,
  derived,
  priceNote,
  onRemove,
}: FuelLineCardProps) {
  const { colors } = useTheme();
  const unitWord = unitWords[unit];

  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: colors[color] }]} />
        <Text variant="label" color="textMuted" style={styles.flex}>
          {energy === 'charge' ? 'Energia elétrica' : `Combustível ${index + 1}`}
        </Text>
        {onRemove ? (
          <IconButton
            icon="close"
            accessibilityLabel={`Remover combustível ${index + 1}`}
            onPress={onRemove}
          />
        ) : null}
      </View>

      {energy === 'fuel' ? (
        <Controller
          control={control}
          name={`lines.${index}.fuelType`}
          render={({ field }) => (
            <View style={styles.chips}>
              {fuels.map((fuel) => (
                <Chip
                  key={fuel}
                  label={fuelLabels[fuel]}
                  selected={field.value === fuel}
                  onPress={() => field.onChange(fuel)}
                />
              ))}
            </View>
          )}
        />
      ) : null}

      <View style={styles.row}>
        <View style={styles.flex}>
          {mode === 'liters' ? (
            <FormTextField
              variant="underline"
              control={control}
              name={`lines.${index}.quantity`}
              label={quantityLabels[unit]}
              keyboardType="decimal-pad"
            />
          ) : (
            <FormPriceField
              variant="underline"
              control={control}
              name={`lines.${index}.amount`}
              label="Valor pago (R$)"
            />
          )}
        </View>
        <View style={styles.flex}>
          <FormPriceField
            variant="underline"
            control={control}
            name={`lines.${index}.price`}
            label={`R$ / ${unitWord}`}
          />
        </View>
        <View style={styles.derived}>
          <Text variant="caption" color="textMuted">
            {derived.label}
          </Text>
          <Text variant="label" numberOfLines={1} adjustsFontSizeToFit style={styles.derivedValue}>
            {derived.value}
          </Text>
        </View>
      </View>

      <Text variant="caption" color="textMuted">
        {priceNote ?? `Preço por ${unitWord} ${energy === 'charge' ? 'no carregador' : 'na bomba'}`}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 3 },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  derived: { flex: 1, alignItems: 'flex-end', gap: spacing.xs },
  derivedValue: { fontSize: 16, lineHeight: 26, paddingVertical: spacing.xs },
});
