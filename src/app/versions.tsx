import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { appVersion } from '@/constants/appInfo';
import { releaseNotes } from '@/constants/releaseNotes';
import { formatFullDate } from '@/domain/format';
import { spacing } from '@/theme/tokens';

/**
 * Folha nativa (formSheet) aberta pela versão em Ajustes › Sobre: as versões publicadas, da mais
 * nova para a mais antiga, com resumo e destaques. A versão instalada leva o selo "Atual".
 */
export default function VersionsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}
    >
      <Text variant="heading" style={styles.title} accessibilityRole="header">
        Versões
      </Text>
      {releaseNotes.map((note) => {
        const current = note.version === appVersion;
        return (
          <Card key={note.version}>
            <View style={styles.header}>
              <View style={styles.headerTexts}>
                <Text variant="label">Versão {note.version}</Text>
                <Text variant="caption" color="textMuted">
                  {formatFullDate(note.date)}
                </Text>
              </View>
              {current ? <Badge tone="primary" label="Atual" /> : null}
            </View>
            <Text>{note.summary}</Text>
            <View style={styles.highlights}>
              {note.highlights.map((highlight) => (
                <View key={highlight} style={styles.highlight}>
                  <Text
                    color="textMuted"
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  >
                    •
                  </Text>
                  <Text color="textMuted" style={styles.highlightText}>
                    {highlight}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingTop: spacing.xl, paddingHorizontal: spacing.lg },
  title: { textAlign: 'center', marginBottom: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerTexts: { flex: 1, gap: 2 },
  highlights: { gap: spacing.xs },
  highlight: { flexDirection: 'row', gap: spacing.sm },
  highlightText: { flex: 1 },
});
