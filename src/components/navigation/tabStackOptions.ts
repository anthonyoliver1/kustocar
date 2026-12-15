import type { NativeStackNavigationOptions } from 'expo-router';

import { isIOSBefore26 } from '@/constants/appInfo';
import { fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Telas das abas: no iOS, título grande à esquerda que encolhe ao rolar, como no design.
 *
 * Antes do iOS 26 (sem Liquid Glass) o cabeçalho ficava transparente sobre o conteúdo. Nessas
 * versões ele passa a ter o desfoque do sistema e o fundo translúcido do app, como no cunc. Do
 * iOS 26 em diante nada muda.
 */
export function useTabStackOptions(): NativeStackNavigationOptions {
  const { colors, scheme } = useTheme();

  return {
    headerLargeTitleEnabled: true,
    headerLargeTitleShadowVisible: false,
    headerLargeTitleStyle: {
      fontFamily: fonts.groteskBold,
    },
    ...(isIOSBefore26
      ? {
          headerTransparent: true,
          headerBlurEffect:
            scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight',
          headerStyle: { backgroundColor: colors.bgTranslucent },
        }
      : {}),
  };
}
