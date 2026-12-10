import { Alert } from 'react-native';

import { formatKm } from '@/domain/format';
import { ODOMETER_JUMP_CONFIRM_KM } from '@/domain/odometer';

/** Pede confirmação quando o odômetro salta mais de 2.000 km desde o último registro. */
export function confirmOdometerJump(km: number): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'Confirmar odômetro',
      `São ${formatKm(km)} desde o último registro, mais que ${formatKm(ODOMETER_JUMP_CONFIRM_KM)}. Está correto?`,
      [
        { text: 'Corrigir', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Confirmar', onPress: () => resolve(true) },
      ],
    );
  });
}
