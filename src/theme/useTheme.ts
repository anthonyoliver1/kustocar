import { useColorScheme } from 'react-native';

import { useSettingsStore } from '@/store/useSettingsStore';

import { colors, type ColorScheme, type Colors } from './tokens';

export type Theme = {
  scheme: ColorScheme;
  colors: Colors;
};

export function useTheme(): Theme {
  const themeMode = useSettingsStore((state) => state.themeMode);
  const systemScheme = useColorScheme();
  const scheme: ColorScheme =
    themeMode === 'auto' ? (systemScheme === 'dark' ? 'dark' : 'light') : themeMode;

  return { scheme, colors: colors[scheme] };
}
