import { StyleSheet, Switch, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { minTouchSize, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type SwitchRowProps = {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  /** Travado: mostra o valor, mas a pessoa não muda. */
  disabled?: boolean;
};

export function SwitchRow({ label, description, value, onChange, disabled }: SwitchRowProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text>{label}</Text>
        {description ? (
          <Text variant="caption" color="textMuted">
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
});
