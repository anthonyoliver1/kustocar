import { unusedImageNames } from '../images';

describe('unusedImageNames', () => {
  const folder = 'file:///data/Documents/images';

  it('devolve só os arquivos que nenhum registro usa', () => {
    const files = ['1-carro.jpg', '2-nota.jpg', '3-antiga.jpg'];
    const referenced = [`${folder}/1-carro.jpg`, null, `${folder}/2-nota.jpg`];
    expect(unusedImageNames(files, referenced)).toEqual(['3-antiga.jpg']);
  });

  it('compara pelo nome, mesmo se a pasta do app mudou de caminho', () => {
    const referenced = ['file:///old-container/Documents/images/1-carro.jpg'];
    expect(unusedImageNames(['1-carro.jpg'], referenced)).toEqual([]);
  });

  it('mantém o arquivo usado por mais de um registro (despesa duplicada)', () => {
    const uri = `${folder}/2-nota.jpg`;
    expect(unusedImageNames(['2-nota.jpg'], [uri, uri])).toEqual([]);
  });

  it('mantém o arquivo em uso com espaço, acento ou símbolo no nome', () => {
    const names = ['1-minha foto.jpg', '2-caminhão.jpg', '3-nota #1.jpg', '4-100%.jpg'];
    const referenced = names.map((name) => `${folder}/${encodeURIComponent(name)}`);
    expect(unusedImageNames([...names, '5-outra foto.jpg'], referenced)).toEqual([
      '5-outra foto.jpg',
    ]);
  });

  it('decodifica uma vez só: o nome do arquivo pode ter "%20" (backup restaurado)', () => {
    const files = ['1-minha%20foto.jpg', '1-minha foto.jpg'];
    expect(unusedImageNames(files, [`${folder}/1-minha%2520foto.jpg`])).toEqual([
      '1-minha foto.jpg',
    ]);
  });

  it('trata como iguais as duas formas Unicode do mesmo acento', () => {
    const composed = '1-caminhão.jpg'.normalize('NFC');
    const decomposed = composed.normalize('NFD');
    expect(decomposed).not.toBe(composed);
    expect(unusedImageNames([decomposed], [`${folder}/${encodeURIComponent(composed)}`])).toEqual(
      [],
    );
    expect(unusedImageNames([composed], [`${folder}/${encodeURIComponent(decomposed)}`])).toEqual(
      [],
    );
  });

  it('com "%" solto na URI, compara o nome como está', () => {
    expect(unusedImageNames(['1-100%.jpg', '2-antiga.jpg'], [`${folder}/1-100%.jpg`])).toEqual([
      '2-antiga.jpg',
    ]);
  });

  it('sem registros, todos os arquivos estão sem uso', () => {
    expect(unusedImageNames(['a.jpg', 'b.jpg'], [])).toEqual(['a.jpg', 'b.jpg']);
  });
});
