import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import type { ThemeMode } from '@/store/useSettingsStore';
import { colors, radius, spacing, type ColorScheme } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type ThemeCardProps = {
  mode: ThemeMode;
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** Opção de tema com uma miniatura da tela; "Automático" mostra metade clara e metade escura. */
export function ThemeCard({ mode, label, selected, onPress }: ThemeCardProps) {
  const { colors: current } = useTheme();
  const halves: ColorScheme[] = mode === 'auto' ? ['light', 'dark'] : [mode];

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`Tema ${label}`}
      onPress={onPress}
      style={[
        styles.card,
        { backgroundColor: current.surface },
        selected
          ? { borderColor: current.primary, borderWidth: 2 }
          : { borderColor: current.border, borderWidth: 1 },
      ]}
    >
      <View style={[styles.preview, { borderColor: current.border }]}>
        {halves.map((scheme) => (
          <View key={scheme} style={[styles.half, { backgroundColor: colors[scheme].bg }]}>
            <View style={[styles.ink, { backgroundColor: colors[scheme].text }]} />
            <View
              style={[
                styles.block,
                {
                  backgroundColor: colors[scheme][scheme === 'dark' ? 'surface2' : 'surface'],
                },
              ]}
            />
            <View
              style={[
                styles.block,
                {
                  backgroundColor: colors[scheme][scheme === 'dark' ? 'surface2' : 'surface'],
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.label}>
        <View
          style={[
            styles.radio,
            { backgroundColor: current.surface },
            selected
              ? { borderColor: current.primary, borderWidth: 5 }
              : { borderColor: current.textMuted, borderWidth: 1.5 },
          ]}
        />
        <Text
          variant={selected ? 'label' : 'body'}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.labelText}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: radius.button,
    padding: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  preview: {
    height: 72,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  half: { flex: 1, gap: 5, paddingVertical: spacing.sm, paddingHorizontal: 6 },
  ink: { height: 6, width: '70%', borderRadius: 3 },
  block: { height: 14, borderRadius: 4 },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  labelText: { flexShrink: 1 },
  radio: { width: 16, height: 16, borderRadius: 8 },
});
