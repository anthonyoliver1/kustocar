import { useState } from 'react';
import { Image } from 'react-native';

import { IconTile } from '@/components/ui/IconTile';
import { vehicleIcons } from '@/components/ui/icons';
import type { Vehicle } from '@/db/schema';
import { currentImageUri } from '@/files/images';
import type { ColorToken } from '@/theme/tokens';

type VehicleTileProps = {
  vehicle: Pick<Vehicle, 'type' | 'photoUri'>;
  /** Cores do ícone, usado quando não há foto ou ela não abre. */
  color?: ColorToken;
  background: ColorToken;
  size: number;
};

/**
 * Foto do veículo no formato do IconTile; sem foto, ou se ela não abrir, o ícone do tipo. É
 * decorativa: o nome do veículo está sempre ao lado.
 */
export function VehicleTile({ vehicle, color = 'primary', background, size }: VehicleTileProps) {
  // Guarda qual foto falhou: trocar a foto tenta abrir de novo.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const { photoUri } = vehicle;

  if (!photoUri || photoUri === failedUri) {
    return (
      <IconTile
        icon={vehicleIcons[vehicle.type]}
        color={color}
        background={background}
        size={size}
      />
    );
  }

  return (
    <Image
      source={{ uri: currentImageUri(photoUri) }}
      onError={() => setFailedUri(photoUri)}
      resizeMode="cover"
      // Android: reduz a foto ao decodificar; sem isso, uma foto grande ocupa muita memória.
      resizeMethod="resize"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="vehicle-photo"
      style={{ width: size, height: size, borderRadius: size * 0.3 }}
    />
  );
}
