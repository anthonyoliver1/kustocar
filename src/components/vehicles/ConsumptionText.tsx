import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import type { Powertrain } from '@/db/schema';
import { formatOneDecimal } from '@/domain/format';
import type { EnergyKind } from '@/domain/fueling';
import { usesCharging, usesFuel } from '@/domain/powertrain';

const units: Record<EnergyKind, string> = { fuel: 'km/l', charge: 'km/kWh' };

type ConsumptionTextProps = {
  powertrain: Powertrain;
  consumption: Record<EnergyKind, number | null>;
  variant: 'heading' | 'label';
};

/**
 * Consumo médio do veículo: km/l, km/kWh ou os dois (plug-in), um por linha.
 * O número fica no tamanho do texto e a unidade menor, em cinza.
 */
export function ConsumptionText({ powertrain, consumption, variant }: ConsumptionTextProps) {
  const kinds: EnergyKind[] = [
    ...(usesFuel(powertrain) ? (['fuel'] as const) : []),
    ...(usesCharging(powertrain) ? (['charge'] as const) : []),
  ];

  return (
    <View style={kinds.length > 1 && styles.stack}>
      {kinds.map((kind) => {
        const value = consumption[kind];
        return (
          <Text key={kind} variant={variant} numberOfLines={1} adjustsFontSizeToFit>
            {value === null ? '—' : formatOneDecimal(value)}
            {/* Sem valor, a unidade só aparece no plug-in, para saber qual das duas linhas falta. */}
            {value !== null || kinds.length > 1 ? (
              <Text variant="caption" color="textMuted">
                {` ${units[kind]}`}
              </Text>
            ) : null}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 2 },
});
