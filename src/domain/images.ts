import { imageName } from './backup';

/** O mesmo acento pode vir em um ou dois caracteres Unicode; NFC deixa as duas formas iguais. */
const comparable = (name: string) => name.normalize('NFC');

/**
 * Nome real do arquivo de uma URI gravada ("…/minha%20foto.jpg" → "minha foto.jpg"), como em
 * `File.name`. Decodifica uma vez só: num backup restaurado, o próprio nome pode ter "%20", e a URI,
 * "%2520".
 */
function storedFileName(uri: string | null): string | null {
  const name = imageName(uri);
  if (name === null) return null;
  try {
    return decodeURIComponent(name);
  } catch {
    // "%" solto: a URI não está codificada, então o nome já é o do arquivo.
    return name;
  }
}

/**
 * Arquivos da pasta de imagens que nenhum veículo ou despesa usa mais. `fileNames` são os nomes
 * reais dos arquivos (`File.name`), não os da URI.
 * Compara pelo nome do arquivo: no iOS o caminho da pasta do app pode mudar entre versões,
 * então a URI gravada no banco nem sempre bate com a URI atual do mesmo arquivo.
 */
export function unusedImageNames(
  fileNames: readonly string[],
  referencedUris: readonly (string | null)[],
): string[] {
  const used = new Set(
    referencedUris
      .map(storedFileName)
      .filter((name) => name !== null)
      .map(comparable),
  );
  return fileNames.filter((name) => !used.has(comparable(name)));
}
