import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { minTouchSize, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

type SnackbarProps = {
  message: string;
  actionLabel: string;
  onAction: () => void;
  /** Chamado quando o tempo acaba. */
  onDismiss: () => void;
  /** Tempo na tela, em ms. */
  duration?: number;
};

/**
 * Aviso curto no pé da tela, com uma ação ("Desfazer"). Fica acima da barra de abas: o SafeAreaView
 * nativo mede a área livre da própria tela. Lido pelo leitor de tela ao aparecer. Some sozinho;
 * para trocar a mensagem, renderize com outra `key` (o tempo recomeça).
 */
export function Snackbar({
  message,
  actionLabel,
  onAction,
  onDismiss,
  duration = 6000,
}: SnackbarProps) {
  const { colors } = useTheme();

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${message}. ${actionLabel} disponível.`);
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
    // Só ao aparecer: onDismiss muda a cada render da tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={styles.overlay}>
      <View accessibilityLiveRegion="polite" style={[styles.bar, { backgroundColor: colors.text }]}>
        <Text color="bg" style={styles.message}>
          {message}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={spacing.sm}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text variant="label" color="primarySoft">
            {actionLabel}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.field,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.xs,
  },
  message: { flex: 1, paddingVertical: spacing.sm },
  action: { minHeight: minTouchSize, justifyContent: 'center', paddingHorizontal: spacing.md },
  pressed: { opacity: 0.6 },
});
