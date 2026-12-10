import { StyleSheet, View } from 'react-native';

import { radius, spacing, type ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

type BadgeTone = 'neutral' | 'primary' | 'warning' | 'success';

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
};

const toneColors: Record<BadgeTone, { background: ColorToken; text: ColorToken }> = {
  neutral: { background: 'surface2', text: 'textMuted' },
  primary: { background: 'primarySoft', text: 'primary' },
  warning: { background: 'warningSoft', text: 'warning' },
  success: { background: 'successSoft', text: 'success' },
};

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const { colors } = useTheme();
  const { background, text } = toneColors[tone];

  return (
    <View style={[styles.badge, { backgroundColor: colors[background] }]}>
      <Text variant="caption" color={text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
});
