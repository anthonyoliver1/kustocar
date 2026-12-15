import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { VehicleTile } from '@/components/vehicles/VehicleTile';
import { powertrainLabels, vehicleName } from '@/domain/labels';
import { useActiveVehicle } from '@/hooks/useActiveVehicle';
import { useVehicleStore } from '@/store/useVehicleStore';
import { minTouchSize, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Folha nativa (formSheet) aberta pelo seletor do Início: lista os veículos e troca o ativo
 * com um toque. Cadastro, edição e remoção continuam na aba Veículos.
 */
export default function VehiclePickerScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { vehicles, activeVehicle } = useActiveVehicle();
  const setActiveVehicleId = useVehicleStore((state) => state.setActiveVehicleId);

  // No iOS o fitToContents já soma a área segura de baixo; no Android a folha não soma.
  const bottomInset = Platform.OS === 'ios' ? 0 : insets.bottom;

  const choose = (id: number) => {
    setActiveVehicleId(id);
    router.back();
  };

  const manage = () => {
    router.back();
    router.navigate('/vehicles');
  };

  return (
    <View style={[styles.sheet, { paddingBottom: bottomInset + spacing.lg }]}>
      <Text variant="heading" style={styles.title}>
        Trocar veículo
      </Text>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        accessibilityRole="radiogroup"
      >
        {vehicles.map((vehicle) => {
          const selected = vehicle.id === activeVehicle?.id;
          return (
            <Pressable
              key={vehicle.id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${vehicleName(vehicle)}, ${vehicle.yearModel}, placa ${vehicle.plate}`}
              onPress={() => choose(vehicle.id)}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: selected ? colors.primarySoft : colors.surface },
                pressed && styles.pressed,
              ]}
            >
              <VehicleTile
                vehicle={vehicle}
                background={selected ? 'surface' : 'primarySoft'}
                size={44}
              />
              <View style={styles.texts}>
                <Text variant="label" numberOfLines={1}>
                  {vehicleName(vehicle)}
                </Text>
                <Text variant="caption" color="textMuted" numberOfLines={1}>
                  {vehicle.yearModel} · {vehicle.plate} · {powertrainLabels[vehicle.powertrain]}
                </Text>
              </View>
              {selected ? <Icon name="check_circle" size={24} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <Button
        label="Gerenciar veículos"
        icon="directions_car"
        variant="secondary"
        onPress={manage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: spacing.lg, paddingTop: spacing.xl, paddingHorizontal: spacing.lg },
  title: { textAlign: 'center' },
  list: { flexGrow: 0 },
  listContent: { gap: spacing.sm },
  row: {
    minHeight: minTouchSize + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
  },
  texts: { flex: 1, gap: 2 },
  pressed: { opacity: 0.6 },
});
