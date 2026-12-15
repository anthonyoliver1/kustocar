import { fireEvent, render, screen } from '@testing-library/react-native';
import mockSafeArea from 'react-native-safe-area-context/jest/mock';

import type { Vehicle } from '@/db/schema';

import { NewFuelingScreen } from '../FuelingScreens';

const mockActive = jest.fn();
const mockGet = (value: unknown) => ({ get: () => value, all: () => value });

jest.mock('react-native-safe-area-context', () => mockSafeArea);
// O expo-router inteiro não carrega no Jest (ESM); a tela só usa o botão de fechar e o router.
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, Stack: { Screen: () => null } }));
jest.mock('drizzle-orm/expo-sqlite', () => ({ useLiveQuery: () => ({ data: [] }) }));
jest.mock('@/hooks/useActiveVehicle', () => ({ useActiveVehicle: () => mockActive() }));
jest.mock('@/files/images', () => ({ saveImage: jest.fn(), cleanUnusedImages: jest.fn() }));
jest.mock('@/notifications/reminderNotifications', () => ({ saveWithKmNotices: jest.fn() }));
jest.mock('@/db/repositories/vehicles', () => ({ vehicleQuery: jest.fn() }));
jest.mock('@/db/repositories/expenses', () => ({
  expenseQuery: () =>
    mockGet({
      id: 7,
      vehicleId: 1,
      category: 'combustivel',
      date: '2026-10-01T08:00',
      odometerKm: 30420,
      place: 'Posto Shell',
      paymentMethod: 'credito',
      notes: null,
      receiptUri: null,
    }),
}));
jest.mock('@/db/repositories/fuelings', () => ({
  createFueling: jest.fn(),
  updateFueling: jest.fn(),
  fuelingByExpenseQuery: () => mockGet({ id: 3, expenseId: 7, fullTank: true, discountCents: 0 }),
  fuelingLinesQuery: () =>
    mockGet([{ id: 9, fuelingId: 3, fuelType: 'etanol', quantity: 40, pricePerUnitMilli: 4190 }]),
  fuelingHistoryQuery: jest.fn(),
  fuelingHistoryLinesQuery: jest.fn(),
}));

const vehicle = (values: Partial<Vehicle>) =>
  ({
    powertrain: 'combustao',
    tankCapacityL: 50,
    batteryCapacityKwh: null,
    ...values,
  }) as Vehicle;
const flex = vehicle({
  id: 1,
  nickname: 'Flex',
  odometerKm: 35040,
  fuelsAccepted: ['gasolina_comum', 'etanol'],
});
const flexMoto = vehicle({
  id: 2,
  nickname: 'Moto',
  odometerKm: 18350,
  fuelsAccepted: ['gasolina_comum', 'etanol'],
});
const gasoline = vehicle({
  id: 3,
  nickname: 'Antigo',
  odometerKm: 90000,
  fuelsAccepted: ['gasolina_comum'],
});
const electric = vehicle({
  id: 4,
  nickname: 'Elétrico',
  odometerKm: 5000,
  powertrain: 'eletrico',
  fuelsAccepted: [],
});

const vehicles = [flex, flexMoto, gasoline, electric];
const duplicate = async (activeVehicle: Vehicle) => {
  mockActive.mockReturnValue({ vehicles, activeVehicle });
  await render(<NewFuelingScreen energy="fuel" duplicateOf={7} />);
};
const chip = (name: string) => screen.getByRole('button', { name });

describe('duplicar abastecimento', () => {
  it('começa no veículo ativo, com o odômetro dele, e mantém o combustível aceito', async () => {
    await duplicate(flexMoto);
    expect(chip('Moto')).toBeSelected();
    expect(screen.getByText('18.350')).toBeOnTheScreen();
    expect(chip('Etanol')).toBeSelected();
    expect(screen.getByText('4,19')).toBeOnTheScreen();
  });

  it('se o ativo não abastece, começa no veículo da original', async () => {
    await duplicate(electric);
    expect(chip('Flex')).toBeSelected();
    expect(screen.queryByRole('button', { name: 'Elétrico' })).toBeNull();
  });

  it('ao trocar de veículo, mantém o combustível aceito', async () => {
    await duplicate(flexMoto);
    await fireEvent.press(chip('Flex'));
    expect(chip('Flex')).toBeSelected();
    expect(screen.getByText('35.040')).toBeOnTheScreen();
    expect(chip('Etanol')).toBeSelected();
    expect(screen.getByText('4,19')).toBeOnTheScreen();
  });

  it('ao trocar para quem não aceita o combustível, não leva o preço nem os litros', async () => {
    await duplicate(flex);
    await fireEvent.press(chip('Antigo'));
    expect(chip('Antigo')).toBeSelected();
    expect(chip('Gasolina comum')).toBeSelected();
    expect(screen.queryByText('4,19')).toBeNull();
    expect(screen.queryByDisplayValue('40')).toBeNull();

    // De volta ao flex, continua em branco: o preço do etanol não reaparece na gasolina.
    await fireEvent.press(chip('Flex'));
    expect(screen.queryByText('4,19')).toBeNull();
  });
});

describe('campo de preço', () => {
  it('mostra duas casas enquanto a pessoa digita', async () => {
    await duplicate(flex);
    await fireEvent.changeText(
      screen.getByDisplayValue('419', { includeHiddenElements: true }),
      '599',
    );
    expect(screen.getByText('5,99')).toBeOnTheScreen();
    expect(screen.queryByText('4,19')).toBeNull();
  });
});

describe('odômetro do abastecimento', () => {
  it('mostra o ponto de milhar sem reescrever o que foi digitado', async () => {
    await duplicate(flex);
    const hiddenInput = (digits: string) =>
      screen.getByDisplayValue(digits, { includeHiddenElements: true });

    await fireEvent.changeText(hiddenInput('35040'), '3');
    for (const typed of ['35', '351', '3512', '35120']) {
      await fireEvent.changeText(hiddenInput(typed.slice(0, -1)), typed);
      expect(hiddenInput(typed)).toBeOnTheScreen();
    }
    expect(screen.getByText('35.120')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Odômetro no painel agora: 35.120 km' }),
    ).toBeOnTheScreen();
  });
});
