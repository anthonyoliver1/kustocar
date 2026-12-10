// O kv-store do expo-sqlite depende de módulo nativo; nos testes usamos um mapa em memória.
jest.mock('expo-sqlite/kv-store', () => {
  const data = new Map<string, string>();
  return {
    Storage: {
      getItemSync: (key: string) => data.get(key) ?? null,
      setItemSync: (key: string, value: string) => data.set(key, value),
      removeItemSync: (key: string) => data.delete(key),
    },
  };
});
