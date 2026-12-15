import { format } from 'date-fns';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { backupData, replaceAllData } from '@/db/repositories/backup';
import { buildBackup, imageName, parseBackup, restoredData, type Backup } from '@/domain/backup';
import { csvExpenses, expensesCsv } from '@/domain/csv';
import { imageFile, IMAGES_FOLDER_NAME, imagesFolder } from '@/files/images';
import { syncReminderNotifications } from '@/notifications/reminderNotifications';
import { useVehicleStore } from '@/store/useVehicleStore';

/** Grava o arquivo no cache e abre a folha de compartilhamento do sistema. */
async function shareFile(
  name: string,
  content: string,
  mimeType: string,
  UTI: string,
  dialogTitle: string,
) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  // write é assíncrono: sem o await, o compartilhamento pode abrir antes do arquivo estar gravado.
  await file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle });
}

const stamp = () => format(new Date(), 'yyyy-MM-dd');

/** Planilha CSV com as despesas e abastecimentos dos veículos escolhidos. */
export async function exportCsv(vehicleIds: readonly number[]) {
  const data = backupData(vehicleIds);
  await shareFile(
    `kustocar-despesas-${stamp()}.csv`,
    expensesCsv(csvExpenses(data), data.vehicles),
    'text/csv',
    'public.comma-separated-values-text',
    'Exportar planilha',
  );
}

/** Backup JSON dos veículos escolhidos, com as fotos e comprovantes em base64. */
export async function exportBackup(vehicleIds: readonly number[]) {
  const data = backupData(vehicleIds);
  const images: Record<string, string> = {};
  const uris = [
    ...data.vehicles.map((vehicle) => vehicle.photoUri),
    ...data.expenses.map((expense) => expense.receiptUri),
  ];
  for (const uri of uris) {
    const name = imageName(uri);
    if (!uri || !name) continue;
    const file = imageFile(uri);
    if (file.exists) images[name] = await file.base64();
  }
  await shareFile(
    `kustocar-backup-${stamp()}.json`,
    JSON.stringify(buildBackup(data, images, new Date())),
    'application/json',
    'public.json',
    'Backup completo',
  );
}

/**
 * Abre o seletor de arquivos e lê um backup. Devolve null se a pessoa cancelar
 * e 'invalid' se o arquivo não for um backup do KustoCar.
 */
export async function pickBackup(): Promise<Backup | 'invalid' | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return parseBackup(await new File(asset.uri).text()) ?? 'invalid';
}

/**
 * Substitui todos os dados pelos do backup. As imagens são gravadas primeiro numa pasta temporária
 * e o banco muda numa transação: se algum desses passos falhar, nada muda. Só depois a pasta
 * temporária toma o lugar da pasta de imagens; o veículo ativo e os avisos são acertados mesmo
 * que essa troca falhe, porque o banco já mudou.
 */
export async function restoreBackup(backup: Backup) {
  const folder = imagesFolder();
  const staging = new Directory(Paths.document, `${IMAGES_FOLDER_NAME}-restore`);
  const data = restoredData(backup, (name) => new File(folder, name).uri);

  try {
    if (staging.exists) staging.delete();
    staging.create();
    for (const [name, base64] of Object.entries(backup.images)) {
      const file = new File(staging, name);
      file.create();
      // write é assíncrono: o await garante a imagem gravada (ou o erro aqui) antes de mexer no banco.
      await file.write(base64, { encoding: 'base64' });
    }
    replaceAllData(data);
  } catch (error) {
    if (staging.exists) staging.delete();
    throw error;
  }

  try {
    if (folder.exists) folder.delete();
    staging.rename(IMAGES_FOLDER_NAME);
  } finally {
    useVehicleStore.getState().setActiveVehicleId(data.vehicles[0]?.id ?? null);
    await syncReminderNotifications();
  }
}
