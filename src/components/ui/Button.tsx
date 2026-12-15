import { Pressable, StyleSheet } from 'react-native';

import { minTouchSize, radius, spacing, type ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

/** dashed: contorno tracejado, para "adicionar" e "anexar". */
/** outlineDestructive: contorno com texto de aviso, para excluir sem chamar tanta atenção. */
type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'destructive'
  | 'dashed'
  | 'outlineDestructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Ícone antes do texto. */
  icon?: IconName;
};

const variantColors: Record<ButtonVariant, { background: ColorToken | null; text: ColorToken }> = {
  primary: { background: 'primary', text: 'onPrimary' },
  secondary: { background: 'primarySoft', text: 'primary' },
  ghost: { background: null, text: 'primary' },
  destructive: { background: 'danger', text: 'onPrimary' },
  dashed: { background: null, text: 'primary' },
  outlineDestructive: { background: 'surface', text: 'warning' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  icon,
}: ButtonProps) {
  const { colors } = useTheme();
  const { background, text } = variantColors[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background ? colors[background] : 'transparent' },
        variant === 'dashed' && [styles.dashed, { borderColor: colors.border }],
        variant === 'outlineDestructive' && [styles.outlined, { borderColor: colors.border }],
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={colors[text]} /> : null}
      <Text variant="label" color={text} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: minTouchSize + 8,
    borderRadius: radius.button,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed' },
  outlined: { borderWidth: 1 },
  label: { textAlign: 'center' },
  dimmed: { opacity: 0.6 },
});
