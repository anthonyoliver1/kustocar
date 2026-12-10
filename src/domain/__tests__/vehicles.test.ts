import { nextActiveAfterRemoval } from '../vehicles';

describe('nextActiveAfterRemoval', () => {
  it('passa para o próximo da lista', () => {
    expect(nextActiveAfterRemoval([1, 2, 3], 2)).toBe(3);
  });

  it('se era o último, volta para o anterior', () => {
    expect(nextActiveAfterRemoval([1, 2, 3], 3)).toBe(2);
  });

  it('sem outros veículos, nenhum fica ativo', () => {
    expect(nextActiveAfterRemoval([1], 1)).toBeNull();
  });
});
