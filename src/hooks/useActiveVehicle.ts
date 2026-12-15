import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { vehiclesQuery } from '@/db/repositories/vehicles';
import { useVehicleStore } from '@/store/useVehicleStore';

/** Veículos cadastrados e o ativo (o escolhido, ou o primeiro se nenhum estiver escolhido). */
export function useActiveVehicle() {
  const { data: vehicles } = useLiveQuery(vehiclesQuery());
  const activeVehicleId = useVehicleStore((state) => state.activeVehicleId);
  const activeVehicle =
    vehicles.find((vehicle) => vehicle.id === activeVehicleId) ?? vehicles[0] ?? null;
  return { vehicles, activeVehicle };
}
