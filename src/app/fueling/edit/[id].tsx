import { useLocalSearchParams } from 'expo-router';

import { EditFuelingScreen } from '@/components/fueling/FuelingScreens';

/** Edita um abastecimento; o id da rota é o da despesa. */
export default function EditFuelingRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditFuelingScreen energy="fuel" expenseId={Number(id)} />;
}
