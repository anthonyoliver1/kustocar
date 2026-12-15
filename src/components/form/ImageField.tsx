import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { currentImageUri, saveImage } from '@/files/images';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type ImageFieldProps = {
  label: string;
  uri: string | null;
  onChange: (uri: string | null) => void;
  /** tile: quadrado tracejado de 76 pt com ícone de câmera (foto do veículo no Cadastro). */
  variant?: 'button' | 'tile';
};

/** Anexa uma imagem da câmera ou da galeria, guardada numa pasta do app. */
export function ImageField({ label, uri, onChange, variant = 'button' }: ImageFieldProps) {
  const { colors } = useTheme();
  const choose = () => {
    Alert.alert(label, undefined, [
      {
        text: 'Tirar foto',
        onPress: () => pick('camera').then((result) => result && onChange(result)),
      },
      {
        text: 'Escolher da galeria',
        onPress: () => pick('library').then((result) => result && onChange(result)),
      },
      ...(variant === 'tile' && uri
        ? [
            {
              text: 'Remover foto',
              style: 'destructive' as const,
              onPress: () => onChange(null),
            },
          ]
        : []),
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  if (variant === 'tile') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={choose}
        style={[styles.tile, { borderColor: colors.border, backgroundColor: colors.surface }]}
      >
        {uri ? (
          <Image source={{ uri: currentImageUri(uri) }} style={styles.tileImage} />
        ) : (
          <Icon name="photo_camera" size={26} color={colors.textMuted} />
        )}
      </Pressable>
    );
  }

  return (
    <View style={styles.field}>
      {uri ? (
        <>
          <Image
            source={{ uri: currentImageUri(uri) }}
            style={styles.preview}
            accessibilityLabel={label}
          />
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button label="Trocar" variant="secondary" onPress={choose} />
            </View>
            <View style={styles.flex}>
              <Button label="Remover" variant="ghost" onPress={() => onChange(null)} />
            </View>
          </View>
        </>
      ) : (
        <Button label={label} icon="attach_file" variant="dashed" onPress={choose} />
      )}
    </View>
  );
}

async function pick(source: 'camera' | 'library'): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Sem acesso à câmera', 'Permita o acesso à câmera nos ajustes do sistema.');
      return null;
    }
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  // O arquivo escolhido fica no cache; copiamos para os documentos do app para não sumir.
  return saveImage(asset.uri);
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.card },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  tile: {
    width: 76,
    height: 76,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tileImage: { width: '100%', height: '100%' },
});
