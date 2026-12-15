import type { SFSymbolIcon } from 'expo-router/native-tabs';
import type { AndroidSymbol } from 'expo-symbols';

type Tab = {
  name: string;
  label: string;
  iosIcon: NonNullable<SFSymbolIcon['sf']>;
  /** Material Symbol (nome em snake_case, ex.: 'directions_car'). */
  androidIcon: AndroidSymbol;
};

export const tabs: readonly Tab[] = [
  { name: '(home)', label: 'Início', iosIcon: 'house.fill', androidIcon: 'home' },
  { name: 'vehicles', label: 'Veículos', iosIcon: 'car.fill', androidIcon: 'directions_car' },
  {
    name: 'expenses',
    label: 'Despesas',
    iosIcon: 'list.bullet.rectangle.portrait.fill',
    androidIcon: 'receipt_long',
  },
  { name: 'due-dates', label: 'Vencimentos', iosIcon: 'calendar', androidIcon: 'event' },
  { name: 'reports', label: 'Relatórios', iosIcon: 'chart.bar.fill', androidIcon: 'bar_chart' },
];
