import appJson from '../../../app.json';
import { releaseNotes } from '../releaseNotes';

/** Compara "1.2.3" com "1.10.0" número a número (negativo se a < b). */
function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

describe('releaseNotes', () => {
  it('tem a entrada da versão atual do app.json', () => {
    expect(releaseNotes.map((note) => note.version)).toContain(appJson.expo.version);
  });

  it('a versão atual é a primeira da lista', () => {
    expect(releaseNotes[0].version).toBe(appJson.expo.version);
  });

  it('usa versões MAJOR.MINOR.PATCH, sem repetir, da mais nova para a mais antiga', () => {
    for (const note of releaseNotes) expect(note.version).toMatch(/^\d+\.\d+\.\d+$/);
    for (let i = 1; i < releaseNotes.length; i++) {
      expect(compareVersions(releaseNotes[i - 1].version, releaseNotes[i].version)).toBeGreaterThan(
        0,
      );
      expect(releaseNotes[i - 1].date >= releaseNotes[i].date).toBe(true);
    }
  });

  it('preenche data, resumo e destaques', () => {
    for (const note of releaseNotes) {
      expect(note.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(note.summary.trim()).not.toBe('');
      expect(note.highlights.length).toBeGreaterThan(0);
      for (const highlight of note.highlights) expect(highlight.trim()).not.toBe('');
    }
  });
});
