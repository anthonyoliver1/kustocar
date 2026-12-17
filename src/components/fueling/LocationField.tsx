import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { useController, type Control } from 'react-hook-form';

import { FieldCell, FieldGroup } from '@/components/form/FieldGroup';
import { SwitchRow } from '@/components/form/SwitchRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { initialUseLocation, toCoordinates, type Coordinates } from '@/domain/location';
import type { FuelingFormInput, FuelingFormOutput } from '@/forms/fuelingForm';
import { useSettingsStore } from '@/store/useSettingsStore';
import { spacing } from '@/theme/tokens';

import { LocationMap } from './LocationMap';

type Status =
  | 'idle'
  | 'loading'
  | 'refining'
  | 'ready'
  | 'disabled'
  | 'denied'
  | 'blocked'
  | 'error';

/** Última posição do aparelho que vale para mostrar o pino na hora: recente e razoavelmente precisa. */
const QUICK_MAX_AGE_MS = 2 * 60 * 1000;
const QUICK_ACCURACY_M = 100;
/**
 * Espera pela posição precisa (GPS). Ao ar livre chega em segundos; sem sinal (dentro de casa) o
 * pedido pode não resolver, e a tela não fica presa esperando.
 */
const PRECISE_TIMEOUT_MS = 20_000;

/** A promessa, ou null se falhar ou passar do tempo. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise.catch(() => null), timeout]).finally(() => clearTimeout(timer));
}

/**
 * Localização do aparelho ligada. Desligada no Android, abre o diálogo do sistema para ligar; no iOS
 * só dá para avisar.
 */
async function ensureServicesEnabled(): Promise<boolean> {
  if (await Location.hasServicesEnabledAsync()) return true;
  if (Platform.OS !== 'android') return false;
  try {
    await Location.enableNetworkProviderAsync();
    return true;
  } catch {
    return false;
  }
}

function coordinatesOf(position: Location.LocationObject | null): Coordinates | null {
  return position ? toCoordinates(position.coords.latitude, position.coords.longitude) : null;
}

type LocationFieldProps = {
  control: Control<FuelingFormInput, unknown, FuelingFormOutput>;
  mode: 'create' | 'edit';
};

/**
 * "Usar localização": o ajuste (Desativado, Opcional ou Sempre) define como o botão começa, e a
 * pessoa liga e desliga à vontade. Pede a permissão ao ligar e mostra o mapa para a pessoa confirmar
 * ou ajustar o ponto antes de salvar.
 *
 * A leitura tem duas etapas: a última posição do aparelho, se for recente, põe o pino na hora; a
 * posição precisa (GPS, `Accuracy.High`) chega depois e refina o pino, a menos que a pessoa já tenha
 * tocado no mapa. A precisão `Balanced` não serve aqui: no Android ela não liga o GPS e erra na casa
 * de 100 m, o bastante para marcar o posto vizinho.
 */
export function LocationField({ control, mode }: LocationFieldProps) {
  const locationMode = useSettingsStore((state) => state.locationMode);
  const lastUseLocation = useSettingsStore((state) => state.lastUseLocation);
  const setLastUseLocation = useSettingsStore((state) => state.setLastUseLocation);
  const { field: use } = useController({ control, name: 'useLocation' });
  const { field: latitude } = useController({ control, name: 'latitude' });
  const { field: longitude } = useController({ control, name: 'longitude' });
  const coordinates = toCoordinates(latitude.value, longitude.value);
  // Ao abrir, o ajuste (e a última escolha, no Opcional) define se já captura a localização.
  const [initialOn] = useState(() =>
    initialUseLocation({
      mode: locationMode,
      lastChoice: lastUseLocation,
      editing: mode === 'edit',
      hasLocation: use.value && coordinates !== null,
    }),
  );
  const [status, setStatus] = useState<Status>(
    !initialOn ? 'idle' : coordinates === null ? 'loading' : 'ready',
  );
  // Cada leitura tem um número: uma resposta que chega depois de desligar, de sair da tela ou de uma
  // leitura mais nova é ignorada.
  const request = useRef(0);
  // A pessoa tocou no mapa: o ponto dela vale mais que a posição precisa que ainda vai chegar.
  const touched = useRef(false);

  const setCoordinates = (next: Coordinates | null) => {
    latitude.onChange(next?.latitude ?? null);
    longitude.onChange(next?.longitude ?? null);
  };

  const capture = async () => {
    const id = ++request.current;
    const current = () => id === request.current;
    touched.current = false;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!current()) return;
      if (!permission.granted) {
        use.onChange(false);
        // Sem permissão o botão não vale como "ligado": não volta ligado na próxima abertura.
        if (locationMode === 'optional') setLastUseLocation(false);
        setCoordinates(null);
        setStatus(permission.canAskAgain ? 'denied' : 'blocked');
        return;
      }

      const enabled = await ensureServicesEnabled();
      if (!current()) return;
      if (!enabled) {
        setStatus('disabled');
        return;
      }

      const quick = coordinatesOf(
        await Location.getLastKnownPositionAsync({
          maxAge: QUICK_MAX_AGE_MS,
          requiredAccuracy: QUICK_ACCURACY_M,
        }).catch(() => null),
      );
      if (!current()) return;
      if (quick) {
        setCoordinates(quick);
        setStatus('refining');
      }

      const precise = coordinatesOf(
        await withTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
          PRECISE_TIMEOUT_MS,
        ),
      );
      if (!current()) return;
      if (precise && !touched.current) setCoordinates(precise);
      setStatus(precise || quick || touched.current ? 'ready' : 'error');
    } catch {
      if (current()) setStatus('error');
    }
  };

  const start = () => {
    setStatus('loading');
    void capture();
  };

  useEffect(() => {
    use.onChange(initialOn);
    // O estado só muda depois de pedir a permissão e ler a posição (sistema), nunca de imediato.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initialOn && coordinates === null) void capture();
    // Ao sair da tela, uma leitura em andamento não mexe mais no formulário. No modo estrito do
    // React (desenvolvimento) o efeito roda duas vezes: a limpeza cancela a primeira leitura e a
    // segunda montagem começa outra.
    return () => {
      // É um contador, não um nó: a limpeza precisa do valor mais recente para invalidar a leitura.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      request.current++;
    };
    // Só na abertura.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tocar no mapa é a pessoa confirmando o ponto.
  const adjust = (next: Coordinates) => {
    touched.current = true;
    setCoordinates(next);
    if (status === 'refining') setStatus('ready');
  };

  const toggle = (on: boolean) => {
    use.onChange(on);
    if (locationMode === 'optional') setLastUseLocation(on);
    if (on) {
      start();
    } else {
      request.current++;
      setCoordinates(null);
      setStatus('idle');
    }
  };

  return (
    <View style={styles.container}>
      <FieldGroup>
        <FieldCell>
          <SwitchRow
            label="Usar localização"
            description="Registra onde você abasteceu"
            value={use.value}
            onChange={toggle}
          />
        </FieldCell>
      </FieldGroup>

      {use.value && status === 'loading' ? (
        <Text variant="caption" color="textMuted">
          Buscando a sua localização…
        </Text>
      ) : null}
      {use.value && coordinates ? (
        <>
          <LocationMap coordinates={coordinates} onChange={adjust} />
          <Text variant="caption" color="textMuted">
            {status === 'refining'
              ? 'Melhorando a precisão… Confirme se o ponto no mapa é o do posto. Toque no mapa para ajustar.'
              : 'Confirme se o ponto no mapa é o do posto. Toque no mapa para ajustar.'}
          </Text>
        </>
      ) : null}
      {use.value && status === 'disabled' ? (
        <>
          <Text variant="caption" color="textMuted">
            A localização do aparelho está desligada. Ligue-a para registrar o local, ou salve sem
            ele.
          </Text>
          <Button label="Tentar de novo" variant="secondary" onPress={start} />
        </>
      ) : null}
      {use.value && status === 'error' ? (
        <>
          <Text variant="caption" color="textMuted">
            Não foi possível obter a localização agora. Você pode salvar sem ela ou tentar de novo.
          </Text>
          <Button label="Tentar de novo" variant="secondary" onPress={start} />
        </>
      ) : null}
      {status === 'denied' ? (
        <Text variant="caption" color="textMuted">
          Sem permissão de localização, o abastecimento é salvo sem o local.
        </Text>
      ) : null}
      {status === 'blocked' ? (
        <>
          <Text variant="caption" color="textMuted">
            A permissão de localização está bloqueada. Libere-a nos ajustes do sistema para
            registrar o local.
          </Text>
          <Button
            label="Abrir ajustes do sistema"
            variant="secondary"
            onPress={() => void Linking.openSettings()}
          />
        </>
      ) : null}

      <Text variant="caption" color="textMuted">
        {'Defina como isso funciona em '}
        <Text
          variant="caption"
          color="primary"
          accessibilityRole="link"
          onPress={() => router.push('/settings')}
        >
          Ajustes › Localização
        </Text>
        .
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
});
