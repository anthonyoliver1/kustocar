import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { formatCents } from '@/domain/format';
import { digitsToNumber } from '@/domain/input';
import { spacing } from '@/theme/tokens';

type MoneyFieldProps = {
  label: string;
  cents: number;
  onChange: (cents: number) => void;
  error?: string;
  /** Só mostra o valor, sem digitação (ex.: total calculado pela soma dos itens). */
  readOnly?: boolean;
  /** Texto de apoio abaixo do valor. */
  helper?: string;
};

/**
 * Valor em destaque. Digita-se só números e os centavos preenchem da direita (3-8-9-0-0 → R$ 389,00).
 * O campo de digitação fica escondido e recebe o foco por código, para o cursor ficar sempre no fim.
 */
export function MoneyField({
  label,
  cents,
  onChange,
  error,
  readOnly = false,
  helper,
}: MoneyFieldProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const formatted = formatCents(cents);

  return (
    <View style={styles.container}>
      <Text variant="label" color="textMuted">
        {label}
      </Text>
      <Pressable
        accessibilityRole={readOnly ? 'text' : 'button'}
        accessibilityLabel={`${label}: ${formatted}`}
        accessibilityHint={error ?? helper ?? (readOnly ? undefined : 'Toque para digitar o valor')}
        disabled={readOnly}
        onPress={() => inputRef.current?.focus()}
        style={styles.display}
      >
        <View style={styles.value}>
          <Text variant="heading" color="textMuted">
            R$
          </Text>
          <Text variant="money" style={styles.amount}>
            {formatted.replace(/^R\$\s*/, '')}
          </Text>
        </View>
      </Pressable>
      {readOnly ? null : (
        <TextInput
          ref={inputRef}
          value={cents > 0 ? String(cents) : ''}
          onChangeText={(typed) => onChange(digitsToNumber(typed) ?? 0)}
          keyboardType="number-pad"
          maxLength={10}
          caretHidden
          contextMenuHidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.hiddenInput}
        />
      )}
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

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
  display: { minHeight: 56, minWidth: 200, alignItems: 'center', justifyContent: 'center' },
  value: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  amount: { fontSize: 48, lineHeight: 56 },
  hiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
