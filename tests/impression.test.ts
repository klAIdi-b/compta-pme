import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { estSansJournal } from '../src/engine/exercice';
import { calculDocument } from '../src/engine/documents-vente';
import { formatMontant } from '../src/engine/money';
import { plan } from './fixtures';

// Impression des énoncés depuis la liste (demande de l'enseignant du 02.12.2026) : tous les exercices s'impriment,
// y compris ceux sans journal (Facturation, Budget), avec leur situation et, pour la Facturation, les données de base.
describe('impression des énoncés', () => {
  const sansJournal = exercicesDemo.filter(estSansJournal);

  it('les exercices sans journal sont ceux de Facturation et de Budget', () => {
    expect(sansJournal.length).toBeGreaterThan(0);
    for (const ex of sansJournal) expect(!!(ex.parametres.facturation || ex.parametres.budget), ex.id).toBe(true);
  });

  it.each(sansJournal.map((e) => [e.id, e] as const))('%s : énoncé avec situation, sans code papier', async (_id, ex) => {
    const { genererPdfDossier } = await import('../src/pdf/dossier');
    const texte = await (await genererPdfDossier(ex, plan, 'enonce.pdf', 'fourni')).text();
    expect(texte).toContain('Votre situation');
    expect(texte).not.toContain("Code de l'exercice");
    if (ex.parametres.facturation?.module) {
      const mod = ex.parametres.facturation.module;
      if (mod.documents.length) {
        expect(texte).toContain(mod.documents[0]!.attendu.numero);
        // Le montant attendu du document (réponse de l'élève) n'est jamais imprimé.
        const c = calculDocument(mod.fichiers, mod.documents[0]!.attendu);
        if (c.ok) expect(texte).not.toContain(formatMontant(c.valeur.ttc));
      }
      expect(texte).toContain(mod.fichiers.articles[0]!.code);
    }
  });

  it("un exercice vide de l'éditeur n'est pas un exercice sans journal", () => {
    const ex = exercicesDemo.find((e) => e.operations.length > 0)!;
    expect(estSansJournal({ ...ex, operations: [], ecrituresAutomatiques: [], parametres: { ...ex.parametres, facturation: undefined, budget: undefined } })).toBe(false);
  });

  it('tous les exercices du catalogue sont imprimables (journal, bilan seul ou fiche sans journal)', () => {
    for (const ex of exercicesDemo) expect(ex.operations.length > 0 || !!ex.parametres.ficheBilanOuverture || estSansJournal(ex), ex.id).toBe(true);
  });
});
