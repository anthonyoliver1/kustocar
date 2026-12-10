import type { ExpenseCategory, ReminderKind, VehicleType } from '@/db/schema';
import type { ColorToken } from '@/theme/tokens';

import type { IconName } from './Icon';

export const categoryIcons: Record<ExpenseCategory, IconName> = {
  combustivel: 'local_gas_station',
  recarga: 'ev_station',
  manutencao: 'build',
  seguro: 'shield',
  ipva: 'description',
  licenciamento: 'assignment',
  multa: 'gavel',
  estacionamento: 'local_parking',
  pedagio: 'toll',
  lavagem: 'local_car_wash',
  outros: 'more_horiz',
};

export const reminderIcons: Record<ReminderKind, IconName> = {
  ipva: 'description',
  licenciamento: 'assignment',
  seguro: 'shield',
  revisao: 'build',
  outro: 'event',
};

export const vehicleIcons: Record<VehicleType, IconName> = {
  carro: 'directions_car',
  moto: 'two_wheeler',
  utilitario: 'local_shipping',
};

/** Cor do ícone de cada tipo de vencimento, a mesma do grupo de categoria da despesa. */
export const reminderColors: Record<ReminderKind, ColorToken> = {
  ipva: 'catTaxes',
  licenciamento: 'catTaxes',
  seguro: 'catInsurance',
  revisao: 'catMaintenance',
  outro: 'catOther',
};
