import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, View, type TextInput } from 'react-native';

import { typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { HiddenDigitsInput } from './HiddenDigitsInput';
import { Text } from './Text';
import { textFieldStyles } from './TextField';

export type DigitsFieldProps = {
  ref?: Ref<Pick<ComponentRef<typeof TextInput>, 'focus'>>;
  label: string;
  /** Valor já formatado ("5,99", "48.320"). */
  value: string;
  onChangeText: (formatted: string) => void;
  onBlur?: () => void;
  /** Transforma os dígitos no valor formatado (ex.: maskMoney, maskKm). */
  format: (digits: string) => string;
  maxDigits: number;
  placeholder?: string;
  error?: string;
  variant: 'grouped' | 'underline';
};

/** Campo só de números que mostra o valor formatado; a digitação vai para o HiddenDigitsInput. */
export function DigitsField({
  ref,
  label,
  value,
  onChangeText,
  onBlur,
  format,
  maxDigits,
  placeholder,
  error,
  variant,
}: DigitsFieldProps) {
  const { colors } = useTheme();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const underline = variant === 'underline';
  const focus = () => inputRef.current?.focus();

  useImperativeHandle(ref, () => ({ focus }));

  return (
    <View style={underline ? textFieldStyles.field : textFieldStyles.groupedField}>
      <Text variant="caption" color={error ? 'danger' : 'textMuted'}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: ${value}` : label}
        accessibilityHint={error ?? 'Toque para digitar'}
        onPress={focus}
        style={[
          underline ? textFieldStyles.underlineInput : textFieldStyles.groupedInput,
          underline && { borderBottomColor: error ? colors.danger : colors.border },
          styles.display,
        ]}
      >
        <Text
          numberOfLines={1}
          color={value ? 'text' : 'textMuted'}
          style={underline ? textFieldStyles.underlineText : typography.body}
        >
          {value || (placeholder ?? '')}
        </Text>
        {focused ? <View style={[styles.caret, { backgroundColor: colors.primary }]} /> : null}
      </Pressable>
      <HiddenDigitsInput
        ref={inputRef}
        value={value}
        onChangeDigits={(digits) => onChangeText(format(digits))}
        maxDigits={maxDigits}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
      />
      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  display: { flexDirection: 'row', alignItems: 'center' },
  caret: { width: 2, height: 20, marginLeft: 1 },
});
