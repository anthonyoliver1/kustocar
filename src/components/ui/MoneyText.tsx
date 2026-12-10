import { formatCents } from '@/domain/format';

import { Text, type TextProps } from './Text';

type MoneyTextProps = Omit<TextProps, 'children'> & {
  cents: number;
};

export function MoneyText({ cents, variant = 'money', ...rest }: MoneyTextProps) {
  return (
    <Text variant={variant} {...rest}>
      {formatCents(cents)}
    </Text>
  );
}
