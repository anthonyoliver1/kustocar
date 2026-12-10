import type {
  EnergyType,
  ExpenseCategory,
  PaymentMethod,
  Powertrain,
  ReminderKind,
  Vehicle,
  VehicleType,
} from '@/db/schema';

export const categoryLabels: Record<ExpenseCategory, string> = {
  combustivel: 'Combustível',
  recarga: 'Recarga',
  manutencao: 'Manutenção',
  seguro: 'Seguro',
  ipva: 'IPVA',
  licenciamento: 'Licenciamento',
  multa: 'Multa',
  estacionamento: 'Estacionamento',
  pedagio: 'Pedágio',
  lavagem: 'Lavagem',
  outros: 'Outros',
};

export const fuelLabels: Record<EnergyType, string> = {
  gasolina_comum: 'Gasolina comum',
  gasolina_aditivada: 'Gasolina aditivada',
  etanol: 'Etanol',
  etanol_aditivado: 'Etanol aditivado',
  diesel_s10: 'Diesel S10',
  gnv: 'GNV',
  eletricidade: 'Energia elétrica',
};

export const powertrainLabels: Record<Powertrain, string> = {
  combustao: 'Combustão',
  hibrido: 'Híbrido',
  hibrido_plugin: 'Híbrido plug-in',
  eletrico: 'Elétrico',
};

export const paymentLabels: Record<PaymentMethod, string> = {
  pix: 'Pix',
  credito: 'Crédito',
  debito: 'Débito',
  dinheiro: 'Dinheiro',
  app_posto: 'App do posto',
};

export const reminderKindLabels: Record<ReminderKind, string> = {
  ipva: 'IPVA',
  licenciamento: 'Licenciamento',
  seguro: 'Seguro',
  revisao: 'Revisão',
  outro: 'Outro',
};

export const vehicleTypeLabels: Record<VehicleType, string> = {
  carro: 'Carro',
  moto: 'Moto',
  utilitario: 'Utilitário',
};

/** Apelido, ou marca e modelo. */
export function vehicleName(vehicle: Pick<Vehicle, 'nickname' | 'brand' | 'model'>): string {
  return vehicle.nickname || `${vehicle.brand} ${vehicle.model}`;
}
