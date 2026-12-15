import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Versão do app.json ("1.0.0"). */
export const appVersion = Constants.expoConfig?.version ?? '';

/** Sistema e versão: "iOS 26.1" ou "Android 16". */
export const platformName =
  Platform.OS === 'ios'
    ? `iOS ${Platform.Version}`
    : Platform.OS === 'android'
      ? `Android ${Platform.constants.Release}`
      : '';

/** iOS antes do 26: sem Liquid Glass, o cabeçalho das abas precisa de fundo próprio. */
export const isIOSBefore26 = Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 26;

export const PORTFOLIO_URL = 'https://by-anthony-oliveira.vercel.app';
