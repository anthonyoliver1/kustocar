import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fonts, minTouchSize, radius, spacing, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

type TextFieldProps = TextInputProps & {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  helper?: string;
  error?: string;
  /**
   * grouped: rótulo pequeno e campo sem borda, para usar dentro de um FieldGroup.
   * underline: número grande sublinhado (litros e preço no Abastecimento).
   */
  variant?: 'boxed' | 'grouped' | 'underline';
};

export function TextField({
  label,
  helper,
  error,
  variant = 'boxed',
  style,
  ...inputProps
}: TextFieldProps) {
  const { colors } = useTheme();
  const grouped = variant === 'grouped';
  const underline = variant === 'underline';

  return (
    <View style={grouped ? textFieldStyles.groupedField : textFieldStyles.field}>
      {grouped || underline ? (
        <Text variant="caption" color={error ? 'danger' : 'textMuted'}>
          {label}
        </Text>
      ) : (
        <Text variant="label">{label}</Text>
      )}
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? helper}
        placeholderTextColor={colors.textMuted}
        style={[
          grouped
            ? textFieldStyles.groupedInput
            : underline
              ? textFieldStyles.underlineInput
              : textFieldStyles.input,
          underline ? textFieldStyles.underlineText : typography.body,
          grouped
            ? { color: colors.text }
            : underline
              ? {
                  color: colors.text,
                  borderBottomColor: error ? colors.danger : colors.border,
                }
              : {
                  color: colors.text,
                  backgroundColor: colors.surface,
                  borderColor: error ? colors.danger : colors.border,
                },
          style,
        ]}
        {...inputProps}
      />
      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" color="textMuted">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

/** Também usados pelo DigitsField, para os dois campos ficarem iguais. */
export const textFieldStyles = StyleSheet.create({
  field: { gap: spacing.xs },
  groupedField: { gap: spacing.xs, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  groupedInput: { minHeight: 28, paddingVertical: spacing.xs, paddingHorizontal: 0 },
  underlineInput: {
    minHeight: 40,
    paddingVertical: spacing.xs,
    paddingHorizontal: 0,
    borderBottomWidth: 1.5,
  },
  underlineText: { fontFamily: fonts.groteskSemiBold, fontSize: 20, lineHeight: 26 },
  input: {
    minHeight: minTouchSize + 4,
    borderRadius: radius.field,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
