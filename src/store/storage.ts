import { Storage } from 'expo-sqlite/kv-store';
import { createJSONStorage } from 'zustand/middleware';

// Persistência síncrona dos stores no kv-store do expo-sqlite (evita piscar o tema ao abrir).
export const kvStorage = createJSONStorage(() => ({
  getItem: (key) => Storage.getItemSync(key),
  setItem: (key, value) => Storage.setItemSync(key, value),
  removeItem: (key) => Storage.removeItemSync(key),
}));
