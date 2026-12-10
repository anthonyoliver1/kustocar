import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { digitsToNumber } from '@/domain/input';

type HiddenDigitsInputProps = {
  ref: Ref<ComponentRef<typeof TextInput>>;
  /** Valor atual, formatado ou não: só os dígitos contam. */
  value: string;
  onChangeDigits: (digits: string) => void;
  maxDigits: number;
  onFocus: () => void;
  onBlur: () => void;
};

/**
 * Campo escondido que recebe a digitação de um número; o valor formatado é exibido à parte, por
 * quem o usa. Formatar o próprio TextInput reescreve o texto a cada tecla: nos testes no iOS com
 * essa técnica, dígitos se perderam e trocaram de lugar. Recebe o foco por código, para o cursor
 * ficar no fim.
 */
export function HiddenDigitsInput({
  ref,
  value,
  onChangeDigits,
  maxDigits,
  onFocus,
  onBlur,
}: HiddenDigitsInputProps) {
  const number = digitsToNumber(value);

  return (
    <TextInput
      ref={ref}
      value={number === null ? '' : String(number)}
      onChangeText={onChangeDigits}
      onFocus={onFocus}
      onBlur={onBlur}
      keyboardType="number-pad"
      maxLength={maxDigits}
      caretHidden
      contextMenuHidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.input}
    />
  );
}

const styles = StyleSheet.create({
  input: { position: 'absolute', bottom: 0, width: 1, height: 1, opacity: 0 },
});
