import { exportBackup } from '../dataTransfer';

const mockFiles: Record<string, string> = {};

jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('@/notifications/reminderNotifications', () => ({
  syncReminderNotifications: jest.fn(),
}));
jest.mock('@/db/repositories/images', () => ({ referencedImageUris: jest.fn() }));
jest.mock('@/db/repositories/backup', () => ({
  replaceAllData: jest.fn(),
  backupData: () => ({
    vehicles: [{ id: 1, photoUri: 'file:///antigo/Documents/images/polo.jpg' }],
    expenses: [{ id: 1, receiptUri: 'file:///antigo/Documents/images/nota.jpg' }],
    expenseItems: [],
    fuelings: [],
    fuelingLines: [],
    reminders: [],
  }),
}));
jest.mock('expo-file-system', () => {
  class MockFile {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    get exists() {
      return this.uri in mockFiles;
    }
    create() {
      mockFiles[this.uri] = '';
    }
    async write(content: string) {
      mockFiles[this.uri] = content;
    }
    async base64() {
      return mockFiles[this.uri];
    }
    delete() {
      delete mockFiles[this.uri];
    }
  }
  return {
    Paths: { document: 'file:///novo/Documents', cache: 'file:///cache' },
    File: MockFile,
    Directory: class {
      uri: string;
      constructor(parent: string, name: string) {
        this.uri = `${parent}/${name}/`;
      }
    },
  };
});

describe('exportBackup', () => {
  it('inclui fotos e comprovantes mesmo se a pasta do app mudou de caminho', async () => {
    mockFiles['file:///novo/Documents/images/polo.jpg'] = 'AAAA';
    mockFiles['file:///novo/Documents/images/nota.jpg'] = 'BBBB';

    await exportBackup([1]);

    const backup = Object.entries(mockFiles).find(([uri]) => uri.includes('kustocar-backup'))?.[1];
    expect(JSON.parse(backup ?? '{}').images).toEqual({
      'polo.jpg': 'AAAA',
      'nota.jpg': 'BBBB',
    });
  });
});
