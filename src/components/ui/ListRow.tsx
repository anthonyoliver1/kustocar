import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { minTouchSize, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Icon } from './Icon';
import { Text } from './Text';

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Conteúdo antes do título, como um IconTile. */
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  /** Linha escolhida numa lista com detalhe ao lado (tela larga). */
  selected?: boolean;
  /** Seta no fim da linha. Padrão: aparece quando há onPress. */
  chevron?: boolean;
};

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  selected,
  chevron = !!onPress,
}: ListRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected === undefined ? undefined : { selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {leading}
      <View style={styles.texts}>
        <Text>{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {chevron ? <Icon name="chevron_right" size={24} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouchSize + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  texts: { flex: 1, gap: 2 },
  pressed: { opacity: 0.6 },
});
