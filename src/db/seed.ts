// Dados de exemplo para desenvolvimento. Só roda em __DEV__ e com o banco vazio.
import { addDays, format, subDays } from 'date-fns';

import { useVehicleStore } from '@/store/useVehicleStore';

import { db } from './client';
import { createExpense } from './repositories/expenses';
import { createFueling } from './repositories/fuelings';
import { createReminder } from './repositories/reminders';
import { createVehicle } from './repositories/vehicles';
import { vehicles } from './schema';

const dateTime = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm");
const day = (date: Date) => format(date, 'yyyy-MM-dd');

export function seedIfEmpty() {
  if (db.select({ id: vehicles.id }).from(vehicles).limit(1).get()) {
    return;
  }

  const today = new Date();

  const carId = createVehicle({
    type: 'carro',
    brand: 'Volkswagen',
    model: 'Polo Highline',
    yearManufacture: 2022,
    yearModel: 2023,
    plate: 'RIO2A23',
    nickname: 'Polo',
    fuelsAccepted: ['gasolina_comum', 'etanol'],
    tankCapacityL: 52,
    odometerKm: 30000,
    renavam: '01234567890',
    ipvaPayment: 'parcelado',
    insurer: 'Porto Seguro',
    policyEndDate: day(addDays(today, 40)),
    remindersEnabled: true,
  });

  const motoId = createVehicle({
    type: 'moto',
    brand: 'Honda',
    model: 'CG 160 Fan',
    yearManufacture: 2021,
    yearModel: 2021,
    plate: 'SPX4B21',
    fuelsAccepted: ['gasolina_comum', 'etanol'],
    tankCapacityL: 14,
    odometerKm: 18000,
    ipvaPayment: 'cota_unica',
    remindersEnabled: true,
  });

  // Abastecimentos do carro a cada ~10 dias; o de índice 4 é parcial e o de índice 7 é mistura.
  for (let i = 0; i < 12; i++) {
    const date = subDays(today, 115 - i * 10);
    const odometerKm = 30000 + (i + 1) * 420;
    const partial = i === 4;
    const mixed = i === 7;
    const lines = mixed
      ? [
          { fuelType: 'gasolina_comum' as const, quantity: 20, pricePerUnitMilli: 6290 },
          { fuelType: 'etanol' as const, quantity: 15, pricePerUnitMilli: 4190 },
        ]
      : [
          {
            fuelType: 'gasolina_comum' as const,
            quantity: partial ? 15 : 34 + (i % 3),
            pricePerUnitMilli: 6190 + i * 10,
          },
        ];
    const amountCents = lines.reduce(
      (sum, line) => sum + Math.round((line.quantity * line.pricePerUnitMilli) / 10),
      0,
    );
    createFueling({
      category: 'combustivel',
      expense: {
        vehicleId: carId,
        description: 'Abastecimento',
        amountCents,
        date: dateTime(date),
        odometerKm,
        place: 'Posto Shell Av. Brasil',
        paymentMethod: 'credito',
      },
      fullTank: !partial,
      discountCents: 0,
      lines,
      location: null,
    });
  }

  createExpense(
    {
      vehicleId: carId,
      category: 'manutencao',
      description: 'Revisão dos 30.000 km',
      amountCents: 89000,
      date: dateTime(subDays(today, 50)),
      odometerKm: 32100,
      place: 'Concessionária VW',
      paymentMethod: 'debito',
    },
    [
      { description: 'Óleo e filtro', amountCents: 42000 },
      { description: 'Filtro de ar', amountCents: 9000 },
      { description: 'Mão de obra', amountCents: 38000 },
    ],
  );
  createExpense({
    vehicleId: carId,
    category: 'lavagem',
    description: 'Lavagem completa',
    amountCents: 6000,
    date: dateTime(subDays(today, 3)),
    paymentMethod: 'pix',
  });
  createExpense({
    vehicleId: carId,
    category: 'estacionamento',
    description: 'Shopping',
    amountCents: 1800,
    date: dateTime(subDays(today, 1)),
    paymentMethod: 'credito',
  });
  createExpense({
    vehicleId: carId,
    category: 'pedagio',
    description: 'Viagem para a serra',
    amountCents: 2460,
    date: dateTime(subDays(today, 20)),
    paymentMethod: 'app_posto',
  });

  createExpense({
    vehicleId: motoId,
    category: 'combustivel',
    description: 'Abastecimento',
    amountCents: 6200,
    date: dateTime(subDays(today, 6)),
    odometerKm: 18350,
    paymentMethod: 'pix',
  });

  for (let installment = 1; installment <= 3; installment++) {
    createReminder({
      vehicleId: carId,
      kind: 'ipva',
      title: `IPVA ${today.getFullYear() + 1} · parcela ${installment}/3`,
      dueDate: day(addDays(today, 10 + (installment - 1) * 30)),
      amountCents: 61000,
      installments: 3,
    });
  }
  createReminder({
    vehicleId: carId,
    kind: 'seguro',
    title: 'Renovar seguro',
    dueDate: day(addDays(today, 40)),
  });
  createReminder({
    vehicleId: carId,
    kind: 'revisao',
    title: 'Revisão dos 40.000 km',
    dueOdometerKm: 40000,
  });
  createReminder({
    vehicleId: motoId,
    kind: 'licenciamento',
    title: 'Licenciamento',
    dueDate: day(subDays(today, 5)),
    amountCents: 16000,
  });

  useVehicleStore.getState().setActiveVehicleId(carId);
}
