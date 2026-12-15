import { formatPercent } from '@/domain/format';

import { Badge } from './Badge';

/** Variação sobre o mês anterior: verde abaixo, laranja acima ("12% acima de out."). */
export function ChangeBadge({
  change,
  previousMonthShort,
}: {
  change: number;
  previousMonthShort: string;
}) {
  const rounded = Math.round(change);
  if (rounded === 0) return <Badge label={`Igual a ${previousMonthShort}`} />;
  return rounded < 0 ? (
    <Badge tone="success" label={`${formatPercent(change)} abaixo de ${previousMonthShort}`} />
  ) : (
    <Badge tone="warning" label={`${formatPercent(change)} acima de ${previousMonthShort}`} />
  );
}
