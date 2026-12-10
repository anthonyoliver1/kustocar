import { useLocalSearchParams } from 'expo-router';

import { EditFuelingScreen } from '@/components/fueling/FuelingScreens';

/** Edita uma recarga; o id da rota é o da despesa. */
export default function EditChargingRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditFuelingScreen energy="charge" expenseId={Number(id)} />;
}
