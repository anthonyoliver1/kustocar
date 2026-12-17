import { AppleMaps, GoogleMaps } from 'expo-maps';
import { Platform, StyleSheet, Text as NativeText, View } from 'react-native';

import type { Coordinates } from '@/domain/location';
import { radius } from '@/theme/tokens';

const ZOOM = 16;

type LocationMapProps = {
  coordinates: Coordinates;
  /** Toque no mapa: o pino vai para lá. */
  onChange: (coordinates: Coordinates) => void;
};

/** Mapa com o pino do abastecimento: Apple Maps no iOS e Google Maps no Android. */
export function LocationMap({ coordinates, onChange }: LocationMapProps) {
  const cameraPosition = { coordinates, zoom: ZOOM };
  const handleClick = (event: { coordinates: Partial<Coordinates> }) => {
    const { latitude, longitude } = event.coordinates;
    if (latitude !== undefined && longitude !== undefined) onChange({ latitude, longitude });
  };

  return (
    <View style={styles.container}>
      {Platform.OS === 'ios' ? (
        <AppleMaps.View
          style={styles.map}
          cameraPosition={cameraPosition}
          markers={[{ coordinates }]}
          // Sem isso, tocar num ponto de interesse abre a ficha do lugar em vez de mover o pino.
          properties={{ selectionEnabled: false }}
          onMapClick={handleClick}
        />
      ) : Platform.OS === 'android' ? (
        <GoogleMaps.View
          style={styles.map}
          cameraPosition={cameraPosition}
          markers={[{ coordinates }]}
          onMapClick={handleClick}
          // O toque num ponto de interesse (um posto, por exemplo) não chega como onMapClick.
          onPOIClick={handleClick}
        />
      ) : (
        <NativeText>Mapa disponível só no iOS e no Android.</NativeText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 220, borderRadius: radius.card, overflow: 'hidden' },
  map: { flex: 1 },
});
