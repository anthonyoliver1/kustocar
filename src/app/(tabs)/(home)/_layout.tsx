import { Stack } from 'expo-router';

import { useTabStackOptions } from '@/components/navigation/tabStackOptions';

export default function InicioLayout() {
  const screenOptions = useTabStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Início', headerShown: false }} />
    </Stack>
  );
}
