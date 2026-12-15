import { referencedImageUris } from '@/db/repositories/images';

import { cleanUnusedImages, currentImageUri } from '../images';

let mockDocument = 'file:///novo/Documents';
let mockFileUris: string[] = [];
const mockDeleted: string[] = [];

jest.mock('@/db/repositories/images', () => ({ referencedImageUris: jest.fn() }));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    // Como no expo-file-system, o nome vem decodificado da URI.
    get name() {
      return decodeURIComponent(this.uri.split('/').pop() ?? '');
    }
    delete() {
      mockDeleted.push(this.uri);
    }
  }
  return {
    Paths: {
      get document() {
        return mockDocument;
      },
    },
    // Como no expo-file-system, a URI de uma pasta pode terminar com "/".
    Directory: class {
      uri: string;
      exists = true;
      constructor(parent: string, name: string) {
        this.uri = `${parent}/${name}/`;
      }
      list() {
        return mockFileUris.map((uri) => new File(uri));
      }
    },
    File,
  };
});

beforeEach(() => {
  mockDocument = 'file:///novo/Documents';
  mockFileUris = [];
  mockDeleted.length = 0;
});

describe('currentImageUri', () => {
  it('encontra pelo nome a imagem gravada com outro caminho', () => {
    expect(currentImageUri('file:///antigo/Documents/images/1-polo.jpg')).toBe(
      'file:///novo/Documents/images/1-polo.jpg',
    );
  });

  it('não muda a imagem que já está na pasta atual', () => {
    const uri = 'file:///novo/Documents/images/1-polo.jpg';
    expect(currentImageUri(uri)).toBe(uri);
  });

  it('acompanha a pasta se ela mudar de novo', () => {
    mockDocument = 'file:///outro/Documents';
    expect(currentImageUri('file:///novo/Documents/images/1-polo.jpg')).toBe(
      'file:///outro/Documents/images/1-polo.jpg',
    );
  });

  it('não codifica o nome de novo', () => {
    expect(currentImageUri('file:///antigo/Documents/images/1-meu%20carro.jpg')).toBe(
      'file:///novo/Documents/images/1-meu%20carro.jpg',
    );
  });
});

describe('cleanUnusedImages', () => {
  const folder = 'file:///novo/Documents/images';

  it('mantém a imagem em uso com espaço no nome e apaga só a sem uso', () => {
    mockFileUris = [`${folder}/1-minha%20foto.jpg`, `${folder}/2-foto%20antiga.jpg`];
    jest
      .mocked(referencedImageUris)
      .mockReturnValue(['file:///antigo/Documents/images/1-minha%20foto.jpg']);

    cleanUnusedImages();

    expect(mockDeleted).toEqual([`${folder}/2-foto%20antiga.jpg`]);
  });
});
