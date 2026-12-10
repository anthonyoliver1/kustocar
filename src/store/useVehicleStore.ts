import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { kvStorage } from './storage';

type VehicleState = {
  activeVehicleId: number | null;
  setActiveVehicleId: (id: number | null) => void;
};

export const useVehicleStore = create<VehicleState>()(
  persist(
    (set) => ({
      activeVehicleId: null,
      setActiveVehicleId: (activeVehicleId) => set({ activeVehicleId }),
    }),
    {
      name: 'vehicle',
      storage: kvStorage,
    },
  ),
);
