import { StyleSheet } from 'react-native';

import type { ColorToken } from '@/theme/tokens';

import { Text } from './Text';

type SectionTitleProps = {
  children: string;
  color?: ColorToken;
};

/** Título de seção em caixa alta, pequeno e discreto ("IDENTIFICAÇÃO", "ITENS"). */
export function SectionTitle({ children, color = 'textMuted' }: SectionTitleProps) {
  return (
    <Text variant="label" color={color} accessibilityRole="header" style={styles.title}>
      {children.toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: { letterSpacing: 0.5 },
});
