import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { minTouchSize, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type SettingsRowProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  disabled?: boolean;
  onPress: () => void;
};

/** Linha de Ajustes com ícone em destaque, título, descrição e seta. */
export function SettingsRow({
  icon,
  title,
  subtitle,
  disabled = false,
  onPress,
}: SettingsRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, (pressed || disabled) && styles.dimmed]}
    >
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <Icon name={icon} size={22} color={colors.primary} />
      </View>
      <View style={styles.texts}>
        <Text variant="label">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron_right" size={24} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouchSize + 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  dimmed: { opacity: 0.5 },
});
