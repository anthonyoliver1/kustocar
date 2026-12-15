import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { fonts } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { tabs } from './tabs';

/**
 * Abas nativas nas duas plataformas: UITabBar no iOS e a barra de navegação do Material no Android.
 * Ícones: SF Symbols no iOS e Material Symbols (expo-symbols) no Android.
 */
export function AppTabs() {
  const { colors } = useTheme();

  // As cores de fundo, indicador e rótulos só valem para o Android; o iOS segue o visual do sistema
  // (Liquid Glass) só com o azul do app no item selecionado.
  const androidStyle =
    Platform.OS === 'android'
      ? {
          backgroundColor: colors.surface,
          indicatorColor: colors.primarySoft,
          rippleColor: colors.primarySoft,
          iconColor: { default: colors.textMuted, selected: colors.text },
          labelStyle: {
            default: {
              fontFamily: fonts.interMedium,
              fontSize: 12,
              color: colors.textMuted,
            },
            selected: {
              fontFamily: fonts.interSemiBold,
              fontSize: 12,
              color: colors.text,
            },
          },
          labelVisibilityMode: 'labeled' as const,
        }
      : {};

  return (
    <NativeTabs tintColor={colors.primary} {...androidStyle}>
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.iosIcon} md={tab.androidIcon} />
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
