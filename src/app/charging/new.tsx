import { useLocalSearchParams } from 'expo-router';

import { NewFuelingScreen } from '@/components/fueling/FuelingScreens';

/** Nova recarga; `duplicateOf` (id da despesa) começa com os dados de uma recarga salva; `vehicleId` escolhe o veículo inicial. */
export default function NewChargingRoute() {
  const { duplicateOf, vehicleId } = useLocalSearchParams<{
    duplicateOf?: string;
    vehicleId?: string;
  }>();
  return (
    <NewFuelingScreen
      energy="charge"
      duplicateOf={duplicateOf ? Number(duplicateOf) : undefined}
      vehicleId={vehicleId ? Number(vehicleId) : undefined}
    />
  );
}
