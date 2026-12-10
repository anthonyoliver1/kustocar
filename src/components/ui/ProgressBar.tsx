import { StyleSheet, View } from 'react-native';

import { radius, type ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type ProgressBarProps = {
  /** De 0 a 1. */
  value: number;
  color?: ColorToken;
  accessibilityLabel: string;
};

export function ProgressBar({ value, color = 'primary', accessibilityLabel }: ProgressBarProps) {
  const { colors } = useTheme();
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: colors.surface2 }]}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colors[color] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.chip, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.chip },
});
