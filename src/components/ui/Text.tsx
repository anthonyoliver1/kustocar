import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { typography, type ColorToken, type TypographyVariant } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type TextProps = RNTextProps & {
  variant?: TypographyVariant;
  color?: ColorToken;
};

export function Text({ variant = 'body', color = 'text', style, ...rest }: TextProps) {
  const { colors } = useTheme();

  return <RNText style={[typography[variant], { color: colors[color] }, style]} {...rest} />;
}
