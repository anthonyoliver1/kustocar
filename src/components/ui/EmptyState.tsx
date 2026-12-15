import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import type { IconName } from '@/components/ui/Icon';
import { IconTile } from '@/components/ui/IconTile';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/theme/tokens';

type EmptyStateAction = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  /** primary chama para criar algo; secondary para ações de apoio (ex.: limpar filtros). */
  variant?: 'primary' | 'secondary';
};

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  /** compact: dentro de cards (ícone menor, título menor e menos espaço). */
  size?: 'regular' | 'compact';
  style?: StyleProp<ViewStyle>;
};

/**
 * Estado vazio de uma tela ou lista: ícone num quadrado, título, explicação curta e,
 * se fizer sentido, um botão com o próximo passo. Sem card em volta, para ocupar o espaço livre.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  size = 'regular',
  style,
}: EmptyStateProps) {
  const compact = size === 'compact';

  return (
    <View style={[styles.container, compact && styles.compact, style]} accessibilityRole="summary">
      <IconTile icon={icon} color="primary" background="primarySoft" size={compact ? 48 : 72} />
      <View style={styles.texts}>
        <Text variant={compact ? 'label' : 'heading'} style={styles.center}>
          {title}
        </Text>
        {description ? (
          <Text variant={compact ? 'caption' : 'body'} color="textMuted" style={styles.center}>
            {description}
          </Text>
        ) : null}
      </View>
      {action ? (
        <Button
          label={action.label}
          icon={action.icon}
          variant={action.variant ?? 'primary'}
          onPress={action.onPress}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  compact: { gap: spacing.md, paddingVertical: spacing.lg, paddingHorizontal: spacing.md },
  texts: { alignItems: 'center', gap: spacing.xs, maxWidth: 320 },
  center: { textAlign: 'center' },
});
