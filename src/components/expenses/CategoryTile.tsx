import { IconTile } from '@/components/ui/IconTile';
import { categoryIcons } from '@/components/ui/icons';
import type { ExpenseCategory } from '@/db/schema';
import { categoryGroup, groupColors } from '@/domain/categories';

/** Ícone da categoria da despesa, na cor do grupo; combustível em fundo azul-claro. */
export function CategoryTile({ category, size }: { category: ExpenseCategory; size?: number }) {
  return (
    <IconTile
      icon={categoryIcons[category]}
      color={groupColors[categoryGroup(category)]}
      background={category === 'combustivel' ? 'primarySoft' : 'surface2'}
      size={size}
    />
  );
}
