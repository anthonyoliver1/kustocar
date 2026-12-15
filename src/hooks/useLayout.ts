import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { isLargeScreen, isWideWidth } from '@/domain/layout';

/** true quando a janela tem largura para o layout em duas colunas (dobrável aberto, tablet). */
export function useIsWide(): boolean {
  const { width } = useWindowDimensions();
  return isWideWidth(width);
}

/**
 * Android: libera a rotação só em tela grande e trava em retrato nas demais. Reage à janela, então
 * dobrar e desdobrar o aparelho troca a regra.
 *
 * iOS: não faz nada. O retrato dos iPhones vem do app.json ("orientation": "portrait"), e com o
 * iPhone Duo aberto o iOS 27 decide a orientação sozinho. Travar pelo JS prendia o Duo em retrato:
 * a trava pedida com ele fechado continuava valendo depois de aberto.
 */
export function useOrientationPolicy() {
  const { width, height } = useWindowDimensions();
  const large = isLargeScreen(width, height);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const request = large
      ? ScreenOrientation.unlockAsync()
      : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    request.catch((error: unknown) =>
      console.warn('Não foi possível ajustar a orientação.', error),
    );
  }, [large]);
}
