import { StyleSheet, View } from 'react-native';

import type { ColorToken } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Icon, type IconName } from './Icon';

type IconTileProps = {
  icon: IconName;
  color: ColorToken;
  background?: ColorToken;
  size?: number;
};

/** Quadrado arredondado com um ícone, usado no início das linhas de lista e nos cards. */
export function IconTile({ icon, color, background = 'surface2', size = 40 }: IconTileProps) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: colors[background],
        },
      ]}
    >
      <Icon name={icon} size={size / 2} color={colors[color]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
