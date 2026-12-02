// Énoncé en Word (.docx), modifiable par l'enseignant (demande du 02.12.2026).
import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { demoCfc1 } from '../src/data/demo-cfc1';
import { codeExercice } from '../src/engine/papier';
import { lireZip } from '../src/io/zip';
import { genererWordDossier } from '../src/pdf/dossier-word';
import { plan } from './fixtures';

async function parties(octets: Uint8Array): Promise<Map<string, string>> {
  const { fichiers } = await lireZip(octets);
  return new Map(fichiers.map((f) => [f.nom, new TextDecoder().decode(f.donnees)]));
}

/** Texte visible du document (contenu des balises w:t). */
const texte = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((x) => x[1]).join(' ');

describe('énoncé en Word', () => {
  it('forme une archive .docx complète', async () => {
    const p = await parties(genererWordDossier(demoCfc1, plan, 'enonce.docx', 'fourni'));
    for (const nom of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml', 'word/_rels/document.xml.rels', 'word/footer1.xml']) {
      expect(p.has(nom), nom).toBe(true);
    }
    // Balises équilibrées : chaque paragraphe, tableau et cellule est fermé.
    const doc = p.get('word/document.xml')!;
    for (const b of ['w:p', 'w:tbl', 'w:tr', 'w:tc']) {
      expect(doc.match(new RegExp(`<${b}>`, 'g'))?.length ?? 0, b).toBe(doc.match(new RegExp(`</${b}>`, 'g'))?.length ?? 0);
    }
    // Ordre du schéma : le retrait d'une puce suit l'espacement (Word refuse l'ordre inverse).
    expect(doc).not.toMatch(/<w:ind [^>]*\/><w:spacing/);
  });

  it('reprend le code, les consignes et les opérations de l’énoncé PDF', async () => {
    const doc = texte((await parties(genererWordDossier(demoCfc1, plan, 'enonce.docx', 'fourni', true))).get('word/document.xml')!);
    expect(doc).toContain(codeExercice(demoCfc1, 'fourni', true));
    expect(doc).toContain(demoCfc1.raisonSociale);
    expect(doc).toContain('Consignes');
    for (const op of demoCfc1.operations) expect(doc).toContain(op.texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').split('\n')[0]);
  });

  it('crée un énoncé pour chaque exercice fourni', async () => {
    for (const ex of exercicesDemo) {
      const p = await parties(genererWordDossier(ex, plan, 'enonce.docx', 'fourni'));
      expect(p.get('word/document.xml'), ex.id).toContain(ex.raisonSociale.replace(/&/g, '&amp;'));
    }
  });
});
