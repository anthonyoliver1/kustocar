import { useRef, useState, type ComponentRef } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { Pressable, StyleSheet, View, type TextInput } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { HiddenDigitsInput } from '@/components/ui/HiddenDigitsInput';
import { IconTile } from '@/components/ui/IconTile';
import { Text } from '@/components/ui/Text';
import { formatKm } from '@/domain/format';
import { MAX_KM_DIGITS, maskKm } from '@/domain/input';
import type { FuelingFormInput, FuelingFormOutput } from '@/forms/fuelingForm';
import { fonts, minTouchSize, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type OdometerFieldProps = {
  control: Control<FuelingFormInput, unknown, FuelingFormOutput>;
  /** km desde o último abastecimento, mostrado como "+498 km rodados". */
  kmSincePrevious: number | null;
  helper: string;
};

const LABEL = 'Odômetro no painel agora';

/** Odômetro em destaque no Abastecimento: número grande com separador de milhar, "km" e lápis. */
export function OdometerField({ control, kmSincePrevious, helper }: OdometerFieldProps) {
  const { colors } = useTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const focus = () => inputRef.current?.focus();

  return (
    <Controller
      control={control}
      name="odometerKm"
      render={({ field, fieldState }) => {
        const km = maskKm(field.value ?? '');
        const error = fieldState.error?.message;
        return (
          <Card>
            <View style={styles.header}>
              <Text variant="label" style={styles.flex}>
                {LABEL}
              </Text>
              {kmSincePrevious !== null && kmSincePrevious > 0 ? (
                <Badge tone="primary" label={`+${formatKm(kmSincePrevious)} rodados`} />
              ) : null}
            </View>
            <View
              style={[
                styles.box,
                {
                  backgroundColor: colors.surface2,
                  borderColor: error ? colors.danger : colors.primary,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={km ? `${LABEL}: ${km} km` : `${LABEL} (km)`}
                accessibilityHint={error ?? helper}
                onPress={focus}
                style={styles.display}
              >
                <Text numberOfLines={1} style={styles.value}>
                  {km}
                </Text>
                {focused ? (
                  <View style={[styles.caret, { backgroundColor: colors.primary }]} />
                ) : null}
              </Pressable>
              <HiddenDigitsInput
                ref={(node) => {
                  inputRef.current = node;
                  field.ref(node);
                }}
                value={field.value ?? ''}
                onChangeDigits={(digits) => field.onChange(digits.replace(/\D/g, ''))}
                maxDigits={MAX_KM_DIGITS}
                onFocus={() => setFocused(true)}
                onBlur={() => {
                  setFocused(false);
                  field.onBlur();
                }}
              />
              <Text variant="label" color="textMuted">
                km
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Corrigir odômetro"
                onPress={focus}
              >
                <IconTile icon="edit" color="primary" background="surface" />
              </Pressable>
            </View>
            <Text variant="caption" color={error ? 'danger' : 'textMuted'}>
              {error ?? helper}
            </Text>
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  box: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    borderRadius: radius.field,
    borderWidth: 1.5,
  },
  display: { flex: 1, minHeight: minTouchSize, flexDirection: 'row', alignItems: 'center' },
  value: {
    fontFamily: fonts.groteskSemiBold,
    fontSize: 26,
    lineHeight: 32,
    paddingVertical: spacing.xs,
  },
  caret: { width: 2, height: 28, marginLeft: 1 },
});
