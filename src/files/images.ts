import { Directory, File, Paths } from 'expo-file-system';

import { referencedImageUris } from '@/db/repositories/images';
import { imageName } from '@/domain/backup';
import { unusedImageNames } from '@/domain/images';

/** Nome da pasta de imagens, dentro dos documentos do app. */
export const IMAGES_FOLDER_NAME = 'images';

/** Pasta do app com as fotos dos veículos e os comprovantes das despesas. */
export function imagesFolder(): Directory {
  return new Directory(Paths.document, IMAGES_FOLDER_NAME);
}

/**
 * Arquivo de uma imagem gravada no banco, procurado pelo nome na pasta atual. O caminho gravado pode
 * estar desatualizado: no iOS, a pasta do app pode mudar (ex.: numa atualização). O nome entra na URI
 * como foi gravado, sem codificar de novo ("%20" continua "%20").
 */
export function imageFile(uri: string): File {
  const name = imageName(uri);
  return new File(name ? `${imagesFolder().uri.replace(/\/+$/, '')}/${name}` : uri);
}

/** URI atual de uma imagem gravada no banco. Use sempre para exibir; a gravada pode não abrir. */
export function currentImageUri(uri: string): string {
  return imageFile(uri).uri;
}

/** Copia a imagem escolhida (que fica no cache) para a pasta do app e devolve a nova URI. */
export async function saveImage(uri: string): Promise<string> {
  const folder = imagesFolder();
  if (!folder.exists) folder.create();
  const picked = new File(uri);
  const saved = new File(folder, `${Date.now()}-${picked.name}`);
  await picked.copy(saved);
  return saved.uri;
}

/**
 * Apaga as imagens que nenhum veículo ou despesa usa mais: as de registros removidos, as trocadas
 * numa edição e as escolhidas num formulário que foi cancelado. Chamar só sem formulário aberto,
 * porque uma imagem recém-escolhida e ainda não salva também está "sem uso".
 */
export function cleanUnusedImages() {
  try {
    const folder = imagesFolder();
    if (!folder.exists) return;
    const files = folder.list().filter((entry) => entry instanceof File);
    const unused = new Set(
      unusedImageNames(
        files.map((file) => file.name),
        referencedImageUris(),
      ),
    );
    for (const file of files) {
      if (unused.has(file.name)) file.delete();
    }
  } catch (error) {
    console.warn('Não foi possível limpar as imagens sem uso.', error);
  }
}
