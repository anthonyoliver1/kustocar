import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Rodapé fixo com as ações da tela, lado a lado e sempre visíveis. A última é a principal e ocupa
 * o espaço que sobra; as anteriores (ex.: Excluir) ficam do tamanho do texto.
 */
export function FormFooter({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: colors.bg,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
        },
      ]}
    >
      {Children.toArray(children).map((child, index, all) => (
        <View key={index} style={index === all.length - 1 && styles.main}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  main: { flex: 1 },
});
