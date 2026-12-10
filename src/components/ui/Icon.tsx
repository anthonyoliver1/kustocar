import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { Platform, type ColorValue } from 'react-native';

/** motorcycle.fill só existe do iOS 18 em diante; antes dele, a silhueta mais próxima é a da bicicleta. */
const hasMotorcycle = Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 18;

/**
 * Ícones do app: a chave é o Material Symbol (Android) e o valor é o SF Symbol (iOS).
 *
 * O app roda a partir do iOS 16.4, e um SF Symbol mais novo que o sistema fica em branco, sem erro
 * de tipo. Antes de incluir um, confira no app SF Symbols se ele existe no iOS 16.
 */
const iosSymbols = {
  add: 'plus',
  assignment: 'list.clipboard.fill',
  attach_file: 'paperclip',
  auto_awesome: 'sparkles',
  bar_chart: 'chart.bar.fill',
  build: 'wrench.and.screwdriver.fill',
  check: 'checkmark',
  check_circle: 'checkmark.circle.fill',
  chevron_right: 'chevron.right',
  close: 'xmark',
  description: 'doc.text.fill',
  directions_car: 'car.fill',
  edit: 'pencil',
  ev_station: 'bolt.car.fill',
  event: 'calendar',
  event_available: 'checkmark.circle',
  expand_less: 'chevron.up',
  expand_more: 'chevron.down',
  gavel: 'light.beacon.max.fill',
  info: 'info.circle',
  local_car_wash: 'bubbles.and.sparkles.fill',
  local_gas_station: 'fuelpump.fill',
  local_parking: 'parkingsign',
  local_shipping: 'box.truck.fill',
  more_horiz: 'ellipsis',
  notifications_active: 'bell.badge.fill',
  photo_camera: 'camera.fill',
  pie_chart: 'chart.pie.fill',
  receipt_long: 'list.bullet.rectangle.portrait.fill',
  search: 'magnifyingglass',
  search_off: 'text.magnifyingglass',
  settings: 'gearshape.fill',
  settings_backup_restore: 'clock.arrow.circlepath',
  shield: 'shield.fill',
  storage: 'externaldrive',
  table_chart: 'tablecells',
  toll: 'road.lanes',
  two_wheeler: hasMotorcycle ? 'motorcycle.fill' : 'bicycle',
} as const satisfies Partial<Record<AndroidSymbol, SFSymbol>>;

export type IconName = keyof typeof iosSymbols;

/**
 * iOS: o SF Symbol ocupa a caixa inteira, e o Material Symbol já tem folga no desenho. Os traços
 * simples ficavam grandes demais; aqui eles encolhem, e a margem mantém o mesmo espaço no layout.
 */
const iosScale: Partial<Record<IconName, number>> = {
  add: 0.8,
  check: 0.8,
  chevron_right: 0.6,
  close: 0.7,
  expand_less: 0.6,
  expand_more: 0.6,
};

type IconProps = {
  name: IconName;
  size: number;
  color: ColorValue;
};

/** Ícone nativo de cada plataforma: SF Symbol no iOS e Material Symbol no Android. */
export function Icon({ name, size, color }: IconProps) {
  const glyphSize = Platform.OS === 'ios' ? size * (iosScale[name] ?? 1) : size;

  return (
    <SymbolView
      name={{ ios: iosSymbols[name], android: name }}
      size={glyphSize}
      tintColor={color}
      style={{ margin: (size - glyphSize) / 2 }}
    />
  );
}
