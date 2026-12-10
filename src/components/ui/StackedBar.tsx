import { StyleSheet, View } from 'react-native';

import { radius, type ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Segment = { value: number; color: ColorToken };

type StackedBarProps = {
  segments: readonly Segment[];
  accessibilityLabel: string;
};

export function StackedBar({ segments, accessibilityLabel }: StackedBarProps) {
  const { colors } = useTheme();
  const visible = segments.filter((segment) => segment.value > 0);

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: colors.surface2 }]}
    >
      {visible.map((segment, index) => (
        <View key={index} style={{ flex: segment.value, backgroundColor: colors[segment.color] }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 12,
    flexDirection: 'row',
    gap: 2,
    borderRadius: radius.chip,
    overflow: 'hidden',
  },
});
