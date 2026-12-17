import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, Platform } from 'react-native';

import migrations from '../../drizzle/migrations';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { generateRecurringExpenses } from '@/db/repositories/expenses';
import { seedIfEmpty } from '@/db/seed';
import { cleanUnusedImages } from '@/files/images';
import { useOrientationPolicy } from '@/hooks/useLayout';
import {
  syncReminderNotifications,
  useReminderNotificationTaps,
} from '@/notifications/reminderNotifications';
import { useSettingsStore } from '@/store/useSettingsStore';
import { fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { scheme, colors } = useTheme();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const migration = useMigrations(db, migrations);
  const [fontsLoaded, fontsError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  // Faz a UI nativa (abas, cabeçalho, teclado) seguir o tema escolhido em Ajustes.
  useEffect(() => {
    Appearance.setColorScheme(themeMode);
  }, [themeMode]);

  const fontsReady = fontsLoaded || fontsError !== null;
  const dbReady = migration.success || migration.error !== undefined;
  // Só com o banco pronto e a Stack na tela: o toque no aviso consulta o lembrete e navega.
  useReminderNotificationTaps(fontsReady && migration.success);
  useOrientationPolicy();

  useEffect(() => {
    if (!migration.success) return;
    if (__DEV__) seedIfEmpty();
    // Lança as repetições vencidas das despesas recorrentes.
    generateRecurringExpenses();
    // Ao abrir, reagenda os avisos (o dia mudou, algum pode ter passado).
    void syncReminderNotifications();
    // Imagens de formulários cancelados ou de registros apagados ficam sem uso.
    cleanUnusedImages();
  }, [migration.success]);

  useEffect(() => {
    if (fontsReady && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsReady, dbReady]);

  if (!fontsReady || !dbReady) {
    return null;
  }

  if (migration.error) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <Text>Não foi possível preparar o banco de dados: {migration.error.message}</Text>
      </Screen>
    );
  }

  const baseTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    dark: scheme === 'dark',
    colors: {
      primary: colors.primary,
      background: colors.bg,
      card: colors.bg,
      text: colors.text,
      border: colors.border,
      notification: colors.warning,
    },
    fonts: {
      regular: {
        fontFamily: fonts.interRegular,
        fontWeight: '400' as const,
      },
      medium: {
        fontFamily: fonts.interMedium,
        fontWeight: '500' as const,
      },
      bold: {
        fontFamily: fonts.groteskSemiBold,
        fontWeight: '600' as const,
      },
      heavy: {
        fontFamily: fonts.groteskBold,
        fontWeight: '700' as const,
      },
    },
  };

  return (
    <ThemeProvider value={{ ...baseTheme, ...navigationTheme }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="about" options={{ title: 'Sobre o app' }} />
        <Stack.Screen
          name="welcome"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="vehicle-picker"
          options={{
            headerShown: false,
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            // O iOS já arredonda pelo sistema; no Android usamos o raio padrão do Material 3 (28dp).
            sheetCornerRadius: Platform.OS === 'android' ? 28 : undefined,
            contentStyle: { backgroundColor: colors.bg },
          }}
        />
        <Stack.Screen
          name="versions"
          options={{
            headerShown: false,
            presentation: 'formSheet',
            // A lista cresce a cada versão: abre em 60% e pode subir até a tela toda.
            sheetAllowedDetents: [0.6, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: Platform.OS === 'android' ? 28 : undefined,
            contentStyle: { backgroundColor: colors.bg },
          }}
        />
        <Stack.Screen
          name="expense/new"
          options={{ title: 'Nova despesa', presentation: 'modal' }}
        />
        <Stack.Screen name="expense/[id]" options={{ title: 'Despesa' }} />
        <Stack.Screen
          name="expense/edit/[id]"
          options={{ title: 'Editar despesa', presentation: 'modal' }}
        />
        <Stack.Screen
          name="fueling/new"
          options={{ title: 'Abastecimento', presentation: 'modal' }}
        />
        <Stack.Screen
          name="fueling/edit/[id]"
          options={{ title: 'Editar abastecimento', presentation: 'modal' }}
        />
        <Stack.Screen name="charging/new" options={{ title: 'Recarga', presentation: 'modal' }} />
        <Stack.Screen
          name="charging/edit/[id]"
          options={{ title: 'Editar recarga', presentation: 'modal' }}
        />
        <Stack.Screen
          name="vehicle/new"
          options={{ title: 'Novo veículo', presentation: 'modal' }}
        />
        <Stack.Screen
          name="vehicle/edit/[id]"
          options={{ title: 'Editar veículo', presentation: 'modal' }}
        />
        <Stack.Screen
          name="reminder/postpone/[id]"
          options={{ title: 'Adiar vencimento', presentation: 'modal' }}
        />
      </Stack>
    </ThemeProvider>
  );
}
