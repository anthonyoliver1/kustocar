import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { kvStorage } from './storage';

export type ThemeMode = 'auto' | 'light' | 'dark';

type SettingsState = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  /** Horário ("HH:mm") dos avisos de vencimento, 7 dias e 1 dia antes. */
  notificationTime: string;
  setNotificationTime: (time: string) => void;
  /** Boas-vindas já vistas (ou puladas): não abrem mais sozinhas. */
  welcomeSeen: boolean;
  setWelcomeSeen: (seen: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'auto',
      setThemeMode: (themeMode) => set({ themeMode }),
      notificationTime: '09:00',
      setNotificationTime: (notificationTime) => set({ notificationTime }),
      welcomeSeen: false,
      setWelcomeSeen: (welcomeSeen) => set({ welcomeSeen }),
    }),
    {
      name: 'settings',
      storage: kvStorage,
    },
  ),
);
