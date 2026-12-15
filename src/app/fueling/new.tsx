import { useLocalSearchParams } from 'expo-router';

import { NewFuelingScreen } from '@/components/fueling/FuelingScreens';

/** Novo abastecimento; `duplicateOf` (id da despesa) começa com os dados de um abastecimento salvo; `vehicleId` escolhe o veículo inicial. */
export default function NewFuelingRoute() {
  const { duplicateOf, vehicleId } = useLocalSearchParams<{
    duplicateOf?: string;
    vehicleId?: string;
  }>();
  return (
    <NewFuelingScreen
      energy="fuel"
      duplicateOf={duplicateOf ? Number(duplicateOf) : undefined}
      vehicleId={vehicleId ? Number(vehicleId) : undefined}
    />
  );
}
