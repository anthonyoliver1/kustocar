import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconTile } from '@/components/ui/IconTile';
import { Text } from '@/components/ui/Text';
import { welcomePages } from '@/components/welcome/welcomePages';
import { vehiclesQuery } from '@/db/repositories/vehicles';
import { useSettingsStore } from '@/store/useSettingsStore';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Boas-vindas: páginas deslizáveis com as funcionalidades principais. Abre sozinha na primeira
 * vez e pode ser revista em Ajustes › Sobre. Sem veículo, o último botão leva ao cadastro.
 */
export default function WelcomeScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const setWelcomeSeen = useSettingsStore((state) => state.setWelcomeSeen);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  // Lido uma vez: decide o texto do último botão.
  const [hasVehicle] = useState(() => vehiclesQuery().all().length > 0);

  const last = welcomePages.length - 1;
  const isLast = index === last;

  const goTo = (page: number) => {
    scrollRef.current?.scrollTo({ x: page * width, animated: true });
    setIndex(page);
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));

  const finish = (register: boolean) => {
    setWelcomeSeen(true);
    if (register) router.replace('/vehicle/new');
    else router.back();
  };

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={styles.top}>
        {isLast ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pular apresentação"
            hitSlop={12}
            onPress={() => finish(false)}
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
          >
            <Text variant="label" color="primary">
              Pular
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.pages}
      >
        {welcomePages.map((page) => (
          <View key={page.key} style={[styles.page, { width }]}>
            {page.icon ? (
              <IconTile icon={page.icon} color={page.color} background="surface" size={120} />
            ) : (
              <Image
                source={require('../../assets/icon/icon.png')}
                accessibilityLabel="Ícone do KustoCar"
                style={styles.appIcon}
              />
            )}
            <Text variant="title" style={styles.center}>
              {page.title}
            </Text>
            <Text color="textMuted" style={[styles.center, styles.text]}>
              {page.text}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={`Página ${index + 1} de ${welcomePages.length}`}
        >
          {welcomePages.map((page, dot) => (
            <View
              key={page.key}
              style={[
                styles.dot,
                { backgroundColor: dot === index ? colors.primary : colors.border },
                dot === index && styles.dotActive,
              ]}
            />
          ))}
        </View>
        {isLast ? (
          <Button
            label={hasVehicle ? 'Começar' : 'Cadastrar meu veículo'}
            icon={hasVehicle ? undefined : 'add'}
            onPress={() => finish(!hasVehicle)}
          />
        ) : (
          <Button label="Continuar" onPress={() => goTo(index + 1)} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: {
    height: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  skip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.xs },
  pressed: { opacity: 0.6 },
  pages: { flex: 1 },
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
  },
  appIcon: { width: 120, height: 120, borderRadius: radius.card * 1.5 },
  center: { textAlign: 'center' },
  text: { maxWidth: 340 },
  bottom: { gap: spacing.lg, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
});
