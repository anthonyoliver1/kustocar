import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme/tokens';

type ColumnsProps = {
  /** Layout largo: as duas colunas ficam lado a lado. Fora dele, uma embaixo da outra. */
  wide: boolean;
  left: ReactNode;
  right: ReactNode;
  /** Espaço entre os blocos de cada coluna. */
  gap?: number;
  /** Espaço entre as duas colunas. */
  columnGap?: number;
};

/**
 * Duas colunas na tela larga (dobrável aberto, tablet). No celular, devolve os blocos em sequência,
 * sem envolver, para que sigam o espaçamento da tela como antes.
 */
export function Columns({
  wide,
  left,
  right,
  gap = spacing.lg,
  columnGap = spacing.lg,
}: ColumnsProps) {
  if (!wide) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }
  return (
    <View style={[styles.row, { gap: columnGap }]}>
      <View style={[styles.column, { gap }]}>{left}</View>
      <View style={[styles.column, { gap }]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { flex: 1, minWidth: 0 },
});
