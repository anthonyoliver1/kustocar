import { z } from 'zod';

import {
  energyTypes,
  expenseCategories,
  fuelTypes,
  ipvaPayments,
  paymentMethods,
  powertrains,
  recurrences,
  reminderKinds,
  reminderStatuses,
  vehicleTypes,
} from '@/db/schema';

export const BACKUP_FORMAT = 'kustocar-backup';
export const BACKUP_VERSION = 1;

const id = z.number().int().positive();
const text = z.string().nullable();
const integer = z.number().int();

const vehicleSchema = z.object({
  id,
  type: z.enum(vehicleTypes),
  brand: z.string(),
  model: z.string(),
  yearManufacture: integer,
  yearModel: integer,
  plate: z.string(),
  nickname: text,
  photoUri: text,
  // Backups de antes da motorização não têm estes campos: viram combustão, sem bateria.
  powertrain: z.enum(powertrains).default('combustao'),
  fuelsAccepted: z.array(z.enum(fuelTypes)),
  tankCapacityL: z.number(),
  batteryCapacityKwh: z.number().nullable().default(null),
  odometerKm: integer,
  renavam: text,
  ipvaPayment: z.enum(ipvaPayments),
  insurer: text,
  policyEndDate: text,
  remindersEnabled: z.boolean(),
  createdAt: z.string(),
});

const expenseSchema = z.object({
  id,
  vehicleId: id,
  category: z.enum(expenseCategories),
  description: z.string(),
  amountCents: integer,
  date: z.string(),
  odometerKm: integer.nullable(),
  place: text,
  paymentMethod: z.enum(paymentMethods).nullable(),
  notes: text,
  receiptUri: text,
  // Backups antigos não têm estes campos.
  recurrence: z.enum(recurrences).nullable().default(null),
  recurringFromId: id.nullable().default(null),
  recurrenceGeneratedUntil: z.string().nullable().default(null),
  createdAt: z.string(),
});

const expenseItemSchema = z.object({
  id,
  expenseId: id,
  description: z.string(),
  amountCents: integer,
});

const fuelingSchema = z.object({
  id,
  expenseId: id,
  fullTank: z.boolean(),
  discountCents: integer,
  // Backups antigos não têm a localização.
  latitude: z.number().nullable().default(null),
  longitude: z.number().nullable().default(null),
});

const fuelingLineSchema = z.object({
  id,
  fuelingId: id,
  fuelType: z.enum(energyTypes),
  quantity: z.number(),
  pricePerUnitMilli: integer,
});

const reminderSchema = z.object({
  id,
  vehicleId: id,
  kind: z.enum(reminderKinds),
  title: z.string(),
  dueDate: text,
  dueOdometerKm: integer.nullable(),
  amountCents: integer.nullable(),
  installments: integer.nullable(),
  status: z.enum(reminderStatuses),
  /** Ausente nos backups feitos antes da data de pagamento existir. */
  paidAt: text.default(null),
  expenseId: id.nullable(),
  notificationId: text,
});

/** Nome de arquivo simples: sem pastas nem "..", para gravar só dentro da pasta de imagens do app. */
const imageNameSchema = z
  .string()
  .regex(/^[^/\\\0]+$/)
  .refine((name) => name !== '.' && name !== '..');

/**
 * Base64 padrão, como `File.base64()` gera: A–Z, a–z, 0–9, "+" e "/", em blocos de 4, com até dois
 * "=" no fim. Sem isso o Android grava lixo calado e a foto volta quebrada (o iOS recusa).
 * Feito com um laço, não regex: uma foto tem megabytes de texto e o motor de regex do Hermes
 * pode estourar a pilha com repetição sobre entradas grandes.
 */
export function isBase64(text: string): boolean {
  if (text.length % 4 !== 0) return false;
  const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
  for (let index = 0; index < text.length - padding; index++) {
    const code = text.charCodeAt(index);
    const valid =
      (code >= 65 && code <= 90) || // A–Z
      (code >= 97 && code <= 122) || // a–z
      (code >= 48 && code <= 57) || // 0–9
      code === 43 || // +
      code === 47; // /
    if (!valid) return false;
  }
  return true;
}

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.string(),
  vehicles: z.array(vehicleSchema),
  expenses: z.array(expenseSchema),
  expenseItems: z.array(expenseItemSchema),
  fuelings: z.array(fuelingSchema),
  fuelingLines: z.array(fuelingLineSchema),
  reminders: z.array(reminderSchema),
  /** Fotos dos veículos e comprovantes em base64, pelo nome do arquivo. */
  images: z.record(imageNameSchema, z.string().refine(isBase64, 'Imagem que não é base64.')),
});

export type Backup = z.infer<typeof backupSchema>;
export type BackupData = Omit<Backup, 'format' | 'version' | 'exportedAt' | 'images'>;

/** Nome do arquivo de uma imagem guardada pelo app ("file:///…/images/abc.jpg" → "abc.jpg"). */
export function imageName(uri: string | null): string | null {
  if (!uri) return null;
  const name = uri.split('/').pop() ?? '';
  return imageNameSchema.safeParse(name).success ? name : null;
}

/**
 * Desfaz o vínculo das cópias cuja despesa recorrente original não está na lista. Acontece quando a
 * original muda de veículo e só o veículo das cópias é exportado: sem isso, a chave estrangeira
 * recusaria a restauração inteira.
 */
export function withoutMissingRecurrenceSource<
  T extends { id: number; recurringFromId: number | null },
>(expenses: readonly T[]): T[] {
  const ids = new Set(expenses.map((expense) => expense.id));
  return expenses.map((expense) =>
    expense.recurringFromId !== null && !ids.has(expense.recurringFromId)
      ? { ...expense, recurringFromId: null }
      : expense,
  );
}

/** Monta o backup com os dados e as fotos já lidas em base64. */
export function buildBackup(data: BackupData, images: Record<string, string>, now: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    ...data,
    images,
  };
}

/**
 * Lê o texto de um arquivo de backup. Devolve null se não for um backup do KustoCar válido;
 * as referências entre tabelas são conferidas pelas chaves estrangeiras ao gravar.
 */
export function parseBackup(json: string): Backup | null {
  try {
    const result = backupSchema.safeParse(JSON.parse(json));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/**
 * Dados prontos para gravar na restauração: fotos apontam para a pasta de imagens do app
 * (ou ficam vazias se não vieram no backup) e nenhum lembrete tem notificação agendada ainda.
 */
export function restoredData(backup: Backup, imageUri: (name: string) => string): BackupData {
  const restoreUri = (uri: string | null) => {
    const name = imageName(uri);
    return name && Object.hasOwn(backup.images, name) ? imageUri(name) : null;
  };
  return {
    vehicles: backup.vehicles.map((vehicle) => ({
      ...vehicle,
      photoUri: restoreUri(vehicle.photoUri),
    })),
    // Arquivos exportados antes da correção podem trazer o vínculo para uma original ausente.
    expenses: withoutMissingRecurrenceSource(backup.expenses).map((expense) => ({
      ...expense,
      receiptUri: restoreUri(expense.receiptUri),
    })),
    expenseItems: backup.expenseItems,
    fuelings: backup.fuelings,
    fuelingLines: backup.fuelingLines,
    reminders: backup.reminders.map((reminder) => ({ ...reminder, notificationId: null })),
  };
}
