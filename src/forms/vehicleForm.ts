import { z } from 'zod';

import { fuelTypes, ipvaPayments, powertrains, vehicleTypes, type Vehicle } from '@/db/schema';
import { formatInputKm, formatInputNumber } from '@/domain/format';
import { parseDecimal } from '@/domain/input';
import { usesCharging, usesFuel } from '@/domain/powertrain';

import { optionalText, requiredInteger } from './fields';

/** Placa antiga (ABC1234) ou Mercosul (ABC1D23). */
const PLATE = /^[A-Z]{3}\d[A-Z0-9]\d{2}$/;
const MIN_YEAR = 1900;

const year = (message: string) =>
  requiredInteger(message).refine(
    (value) => value >= MIN_YEAR && value <= new Date().getFullYear() + 1,
    {
      message,
    },
  );

export const vehicleFormSchema = z
  .object({
    photoUri: z.string().nullable(),
    type: z.enum(vehicleTypes),
    brand: z.string().trim().min(1, 'Informe a marca.'),
    model: z.string().trim().min(1, 'Informe o modelo.'),
    yearManufacture: year('Ano de fabricação inválido.'),
    yearModel: year('Ano do modelo inválido.'),
    plate: z.string().trim().toUpperCase().regex(PLATE, 'Placa inválida. Use ABC1234 ou ABC1D23.'),
    nickname: optionalText,
    powertrain: z.enum(powertrains),
    fuelsAccepted: z.array(z.enum(fuelTypes)),
    tankCapacityL: z.string(),
    batteryCapacityKwh: z.string(),
    odometerKm: requiredInteger('Informe o odômetro atual.'),
    renavam: optionalText.refine((value) => value === null || /^\d{11}$/.test(value), {
      message: 'O RENAVAM tem 11 dígitos.',
    }),
    ipvaPayment: z.enum(ipvaPayments),
    insurer: optionalText,
    policyEndDate: z.string().nullable(),
    remindersEnabled: z.boolean(),
    ipvaDueDate: z.string().nullable(),
    licensingDueDate: z.string().nullable(),
  })
  .refine(
    (values) =>
      values.yearModel >= values.yearManufacture && values.yearModel <= values.yearManufacture + 1,
    {
      path: ['yearModel'],
      message: 'O ano do modelo é o de fabricação ou o seguinte.',
    },
  )
  .superRefine(
    (values, ctx) => {
      const positive = (text: string) => (parseDecimal(text) ?? 0) > 0;
      if (usesFuel(values.powertrain)) {
        if (values.fuelsAccepted.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['fuelsAccepted'],
            message: 'Escolha ao menos um combustível.',
          });
        }
        if (!positive(values.tankCapacityL)) {
          ctx.addIssue({
            code: 'custom',
            path: ['tankCapacityL'],
            message: 'Informe a capacidade do tanque.',
          });
        }
      }
      // Bateria: obrigatória no elétrico; no plug-in é opcional, mas se preenchida precisa ser válida.
      const battery = values.batteryCapacityKwh.trim();
      if (values.powertrain === 'eletrico' && !positive(battery)) {
        ctx.addIssue({
          code: 'custom',
          path: ['batteryCapacityKwh'],
          message: 'Informe a capacidade da bateria.',
        });
      }
      if (values.powertrain === 'hibrido_plugin' && battery !== '' && !positive(battery)) {
        ctx.addIssue({
          code: 'custom',
          path: ['batteryCapacityKwh'],
          message: 'Capacidade inválida.',
        });
      }
    },
    // Roda mesmo com erro em outros campos, para tanque e combustível aparecerem junto com os demais.
    { when: (payload) => typeof payload.value === 'object' && payload.value !== null },
  )
  .transform(({ fuelsAccepted, tankCapacityL, batteryCapacityKwh, ...values }) => ({
    ...values,
    // Elétrico não tem combustível nem tanque; quem não recarrega não guarda bateria.
    fuelsAccepted: usesFuel(values.powertrain) ? fuelsAccepted : [],
    tankCapacityL: usesFuel(values.powertrain) ? (parseDecimal(tankCapacityL) ?? 0) : 0,
    batteryCapacityKwh: usesCharging(values.powertrain) ? parseDecimal(batteryCapacityKwh) : null,
  }));

export type VehicleFormInput = z.input<typeof vehicleFormSchema>;
export type VehicleFormOutput = z.output<typeof vehicleFormSchema>;

export const emptyVehicleForm: VehicleFormInput = {
  photoUri: null,
  type: 'carro',
  brand: '',
  model: '',
  yearManufacture: '',
  yearModel: '',
  plate: '',
  nickname: '',
  powertrain: 'combustao',
  fuelsAccepted: [],
  tankCapacityL: '',
  batteryCapacityKwh: '',
  odometerKm: '',
  renavam: '',
  ipvaPayment: 'cota_unica',
  insurer: '',
  policyEndDate: null,
  remindersEnabled: true,
  ipvaDueDate: null,
  licensingDueDate: null,
};

/** Valores do formulário a partir de um veículo salvo (modo edição). */
export function vehicleToFormValues(vehicle: Vehicle): VehicleFormInput {
  return {
    photoUri: vehicle.photoUri,
    type: vehicle.type,
    brand: vehicle.brand,
    model: vehicle.model,
    yearManufacture: String(vehicle.yearManufacture),
    yearModel: String(vehicle.yearModel),
    plate: vehicle.plate,
    nickname: vehicle.nickname ?? '',
    powertrain: vehicle.powertrain,
    fuelsAccepted: vehicle.fuelsAccepted,
    tankCapacityL: vehicle.tankCapacityL > 0 ? formatInputNumber(vehicle.tankCapacityL, 2) : '',
    batteryCapacityKwh:
      vehicle.batteryCapacityKwh === null ? '' : formatInputNumber(vehicle.batteryCapacityKwh, 2),
    odometerKm: formatInputKm(vehicle.odometerKm),
    renavam: vehicle.renavam ?? '',
    ipvaPayment: vehicle.ipvaPayment,
    insurer: vehicle.insurer ?? '',
    policyEndDate: vehicle.policyEndDate,
    remindersEnabled: vehicle.remindersEnabled,
    ipvaDueDate: null,
    licensingDueDate: null,
  };
}
