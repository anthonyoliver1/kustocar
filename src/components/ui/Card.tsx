import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type CardProps = {
  children: ReactNode;
  /** accent: fundo azul-claro, para destaques como atalhos e o próximo lembrete. */
  variant?: 'primary' | 'secondary' | 'accent';
  /** Lista: itens colados, separados por uma linha fina (como as linhas de ListRow). */
  divided?: boolean;
  /** Destaca o cartão com a borda na cor primária (ex.: veículo ativo). */
  selected?: boolean;
};

export function Card({
  children,
  variant = 'primary',
  divided = false,
  selected = false,
}: CardProps) {
  const { colors } = useTheme();
  const backgroundColor =
    variant === 'primary'
      ? colors.surface
      : variant === 'secondary'
        ? colors.surface2
        : colors.primarySoft;
  // A borda mais grossa do selecionado não pode empurrar o conteúdo: o padding desconta a diferença.
  const border = selected
    ? {
        borderColor: colors.primary,
        borderWidth: 2,
        padding: spacing.lg - 2 + StyleSheet.hairlineWidth,
      }
    : { borderColor: variant === 'accent' ? colors.primarySoft : colors.border };

  if (divided) {
    const items = Children.toArray(children).filter(isValidElement);
    return (
      <View style={[styles.card, styles.list, { backgroundColor }, border]}>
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

  return <View style={[styles.card, { backgroundColor }, border]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
  },
  list: { gap: 0, paddingVertical: spacing.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
});
