import { expenseCategories, type ExpenseCategory, type Powertrain } from '@/db/schema';

/** Abastece com combustível: todos menos o elétrico. */
export function usesFuel(powertrain: Powertrain): boolean {
  return powertrain !== 'eletrico';
}

/** Recarrega na tomada: híbrido plug-in e elétrico. */
export function usesCharging(powertrain: Powertrain): boolean {
  return powertrain === 'hibrido_plugin' || powertrain === 'eletrico';
}

/**
 * Categorias de despesa que fazem sentido para a motorização: Combustível só para quem abastece
 * e Recarga só para quem recarrega. As demais valem para todos.
 */
export function categoriesFor(powertrain: Powertrain): ExpenseCategory[] {
  return expenseCategories.filter(
    (category) =>
      (category !== 'combustivel' || usesFuel(powertrain)) &&
      (category !== 'recarga' || usesCharging(powertrain)),
  );
}

/** A própria categoria, se a motorização aceita; senão, Outros (ex.: Recarga numa moto a gasolina). */
export function compatibleCategory(
  category: ExpenseCategory,
  powertrain: Powertrain,
): ExpenseCategory {
  return categoriesFor(powertrain).includes(category) ? category : 'outros';
}
