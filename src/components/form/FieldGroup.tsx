import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Bloco de campos do design: um cartão com os campos separados por linhas finas.
 * Use campos com `variant="grouped"`; outros conteúdos vão dentro de `FieldCell`.
 */
export function FieldGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const items = Children.toArray(children).filter(isValidElement);

  return (
    <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {items.map((child, index) => (
        <View
          key={child.key ?? index}
          style={index > 0 && [styles.divider, { borderTopColor: colors.border }]}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

/** Campos lado a lado na mesma linha do bloco, com uma linha vertical entre eles. */
export function FieldRow({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const items = Children.toArray(children).filter(isValidElement);

  return (
    <View style={styles.row}>
      {items.map((child, index) => (
        <View
          key={child.key ?? index}
          style={[
            styles.cell,
            index > 0 && {
              borderLeftWidth: StyleSheet.hairlineWidth,
              borderLeftColor: colors.border,
            },
          ]}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

/** Espaçamento de um item do bloco que não é campo (seletor, interruptor, chips). */
export function FieldCell({ children }: { children: ReactNode }) {
  return <View style={styles.padded}>{children}</View>;
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.card, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row' },
  cell: { flex: 1 },
  // Mesmo espaçamento dos campos com variant="grouped".
  padded: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, gap: spacing.sm },
});
