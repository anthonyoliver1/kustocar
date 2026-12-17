import { sql } from 'drizzle-orm';
import { integer, real, sqliteTable, text, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core';

// Datas são texto em horário local: 'yyyy-MM-dd' (dia) ou "yyyy-MM-dd'T'HH:mm" (dia e hora).
// Valores em dinheiro são inteiros em centavos.

export const vehicleTypes = ['carro', 'moto', 'utilitario'] as const;
/** Motorização. Híbrido comum só abastece; plug-in abastece e recarrega; elétrico só recarrega. */
export const powertrains = ['combustao', 'hibrido', 'hibrido_plugin', 'eletrico'] as const;
export const ipvaPayments = ['cota_unica', 'parcelado'] as const;
export const fuelTypes = [
  'gasolina_comum',
  'gasolina_aditivada',
  'etanol',
  'etanol_aditivado',
  'diesel_s10',
  'gnv',
] as const;
/** O que entra numa linha de abastecimento: os combustíveis e a energia elétrica (kWh) da recarga. */
export const energyTypes = [...fuelTypes, 'eletricidade'] as const;
export const expenseCategories = [
  'combustivel',
  'recarga',
  'manutencao',
  'seguro',
  'ipva',
  'licenciamento',
  'multa',
  'estacionamento',
  'pedagio',
  'lavagem',
  'outros',
] as const;
export const paymentMethods = ['pix', 'credito', 'debito', 'dinheiro', 'app_posto'] as const;
/** Frequência de uma despesa recorrente. */
export const recurrences = ['mensal', 'trimestral', 'anual'] as const;
export const reminderKinds = ['ipva', 'licenciamento', 'seguro', 'revisao', 'outro'] as const;
export const reminderStatuses = ['pendente', 'pago', 'adiado'] as const;

export type VehicleType = (typeof vehicleTypes)[number];
export type Powertrain = (typeof powertrains)[number];
export type IpvaPayment = (typeof ipvaPayments)[number];
export type FuelType = (typeof fuelTypes)[number];
export type EnergyType = (typeof energyTypes)[number];
export type ExpenseCategory = (typeof expenseCategories)[number];
export type PaymentMethod = (typeof paymentMethods)[number];
export type Recurrence = (typeof recurrences)[number];
export type ReminderKind = (typeof reminderKinds)[number];
export type ReminderStatus = (typeof reminderStatuses)[number];

const createdAt = () => text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`);

export const vehicles = sqliteTable('vehicles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type', { enum: vehicleTypes }).notNull(),
  brand: text('brand').notNull(),
  model: text('model').notNull(),
  yearManufacture: integer('year_manufacture').notNull(),
  yearModel: integer('year_model').notNull(),
  plate: text('plate').notNull(),
  nickname: text('nickname'),
  photoUri: text('photo_uri'),
  powertrain: text('powertrain', { enum: powertrains }).notNull().default('combustao'),
  /** Vazio no elétrico. */
  fuelsAccepted: text('fuels_accepted', { mode: 'json' }).$type<FuelType[]>().notNull(),
  /** 0 no elétrico (sem tanque). */
  tankCapacityL: real('tank_capacity_l').notNull(),
  /** Bateria em kWh: obrigatória no elétrico, opcional no plug-in, null nos demais. */
  batteryCapacityKwh: real('battery_capacity_kwh'),
  odometerKm: integer('odometer_km').notNull(),
  renavam: text('renavam'),
  ipvaPayment: text('ipva_payment', { enum: ipvaPayments }).notNull(),
  insurer: text('insurer'),
  policyEndDate: text('policy_end_date'),
  remindersEnabled: integer('reminders_enabled', { mode: 'boolean' }).notNull(),
  createdAt: createdAt(),
});

export const expenses = sqliteTable('expenses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  vehicleId: integer('vehicle_id')
    .notNull()
    .references(() => vehicles.id, { onDelete: 'cascade' }),
  category: text('category', { enum: expenseCategories }).notNull(),
  description: text('description').notNull(),
  amountCents: integer('amount_cents').notNull(),
  date: text('date').notNull(),
  odometerKm: integer('odometer_km'),
  place: text('place'),
  paymentMethod: text('payment_method', { enum: paymentMethods }),
  notes: text('notes'),
  receiptUri: text('receipt_uri'),
  /** Despesa recorrente: repete nesta frequência a partir da data dela. Null nas avulsas e nas cópias geradas. */
  recurrence: text('recurrence', { enum: recurrences }),
  /** Data da última repetição já lançada; as próximas contam a partir dela, então apagar uma cópia não a recria. */
  recurrenceGeneratedUntil: text('recurrence_generated_until'),
  /** Cópia gerada por uma despesa recorrente; excluir a original só desfaz o vínculo. */
  recurringFromId: integer('recurring_from_id').references((): AnySQLiteColumn => expenses.id, {
    onDelete: 'set null',
  }),
  createdAt: createdAt(),
});

export const expenseItems = sqliteTable('expense_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  expenseId: integer('expense_id')
    .notNull()
    .references(() => expenses.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  amountCents: integer('amount_cents').notNull(),
});

export const fuelings = sqliteTable('fuelings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  expenseId: integer('expense_id')
    .notNull()
    .unique()
    .references(() => expenses.id, { onDelete: 'cascade' }),
  fullTank: integer('full_tank', { mode: 'boolean' }).notNull(),
  discountCents: integer('discount_cents').notNull().default(0),
  /** Onde foi abastecido, confirmado no mapa; null sem localização. */
  latitude: real('latitude'),
  longitude: real('longitude'),
});

export const fuelingLines = sqliteTable('fueling_lines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fuelingId: integer('fueling_id')
    .notNull()
    .references(() => fuelings.id, { onDelete: 'cascade' }),
  fuelType: text('fuel_type', { enum: energyTypes }).notNull(),
  /** Litros, m³ (GNV) ou kWh (eletricidade). */
  quantity: real('quantity').notNull(),
  /** Preço por litro (ou m³, ou kWh) em milésimos de real: R$ 6,299 → 6299. */
  pricePerUnitMilli: integer('price_per_unit_milli').notNull(),
});

export const reminders = sqliteTable('reminders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  vehicleId: integer('vehicle_id')
    .notNull()
    .references(() => vehicles.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: reminderKinds }).notNull(),
  title: text('title').notNull(),
  dueDate: text('due_date'),
  dueOdometerKm: integer('due_odometer_km'),
  amountCents: integer('amount_cents'),
  installments: integer('installments'),
  status: text('status', { enum: reminderStatuses }).notNull().default('pendente'),
  /** Dia em que foi marcado como pago ('yyyy-MM-dd'); null nos em aberto e nos pagos antes desta coluna. */
  paidAt: text('paid_at'),
  /** Despesa que gerou o lembrete ("Lembrar da próxima"). Excluir a despesa só desfaz o vínculo. */
  expenseId: integer('expense_id').references(() => expenses.id, { onDelete: 'set null' }),
  notificationId: text('notification_id'),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type NewVehicle = typeof vehicles.$inferInsert;
export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
export type ExpenseItem = typeof expenseItems.$inferSelect;
export type Fueling = typeof fuelings.$inferSelect;
export type FuelingLine = typeof fuelingLines.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
export type NewReminder = typeof reminders.$inferInsert;
