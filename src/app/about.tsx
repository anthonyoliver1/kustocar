import { ScrollView, StyleSheet } from 'react-native';

import { AboutContent } from '@/components/settings/AboutContent';
import { Screen } from '@/components/ui/Screen';
import { spacing } from '@/theme/tokens';

export default function AboutScreen() {
  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        <AboutContent />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xxl,
  },
});
