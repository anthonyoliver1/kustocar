/**
 * Veículo que fica ativo depois de remover outro: o próximo da lista;
 * se o removido era o último, o anterior; sem outros veículos, nenhum.
 */
export function nextActiveAfterRemoval(
  vehicleIds: readonly number[],
  removedId: number,
): number | null {
  const index = vehicleIds.indexOf(removedId);
  if (index === -1) return vehicleIds[0] ?? null;
  return vehicleIds[index + 1] ?? vehicleIds[index - 1] ?? null;
}
