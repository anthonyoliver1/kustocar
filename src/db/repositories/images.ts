import { isNotNull } from 'drizzle-orm';

import { db } from '../client';
import { expenses, vehicles } from '../schema';

/** URIs de todas as imagens que o banco usa: fotos dos veículos e comprovantes das despesas. */
export function referencedImageUris(): string[] {
  const photos = db
    .select({ uri: vehicles.photoUri })
    .from(vehicles)
    .where(isNotNull(vehicles.photoUri))
    .all();
  const receipts = db
    .select({ uri: expenses.receiptUri })
    .from(expenses)
    .where(isNotNull(expenses.receiptUri))
    .all();
  return [...photos, ...receipts].map((row) => row.uri).filter((uri) => uri !== null);
}
