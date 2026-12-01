import { describe, expect, it } from 'vitest';
import { demoCfc2 } from '../src/data/demo-cfc2';
import { creerDossier } from '../src/engine/exercice';
import { ajouterEcriture } from '../src/engine/journal';
import { genererPdfCopie } from '../src/pdf/copie';
import { plan } from './fixtures';

describe('export PDF de la copie', () => {
  it('contient journal, balance, états et un pied de page numéroté', async () => {
    let d = creerDossier(demoCfc2, plan);
    demoCfc2.corrige!.forEach((c, i) => {
      const op = demoCfc2.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i + 1}`, date: op.date, piece: c.piece, libelle: op.texte.slice(0, 50), lignes: c.lignes });
      if (r.ok) d = r.valeur;
    });
    const nom = 'Martin_Lea_2CFC1_Papeterie.pdf';
    const blob = await genererPdfCopie({ prenom: 'Léa', nom: 'Martin', classe: '2CFC1' }, demoCfc2, d, nom);
    const texte = await blob.text();
    expect(texte.startsWith('%PDF')).toBe(true);
    for (const t of ['Journal', 'Balance de v', 'Bilan', 'Compte de r', nom, 'Page 1 /']) expect(texte).toContain(t);
  });
});

describe('PDF des copies corrigées', () => {
  it('contient la page de résultats et une page par élève avec la comparaison', async () => {
    const { genererPdfCopiesCorrigees } = await import('../src/pdf/copies-corrigees');
    const { corrigerCopie } = await import('../src/engine/notation');
    let d = creerDossier(demoCfc2, plan);
    const c1 = demoCfc2.corrige![0]!;
    const r = ajouterEcriture(d, {
      id: 'E1', date: demoCfc2.operations[0]!.date, piece: c1.piece, libelle: 'faux',
      lignes: c1.lignes.map((l) => ({ debit: l.credit, credit: l.debit, montant: l.montant })),
    });
    if (r.ok) d = r.valeur;
    const copie = { eleve: { prenom: 'Léa', nom: 'Martin', classe: '2CFC1' }, exerciceId: demoCfc2.id, exerciceTitre: demoCfc2.titre, mode: demoCfc2.mode, dossier: d, suivi: {}, exporteLe: '2026-11-06T10:00:00Z' };
    const blob = await genererPdfCopiesCorrigees(demoCfc2, [{ copie, correction: corrigerCopie(demoCfc2, d) }], 'copies.pdf');
    const texte = await blob.text();
    expect(texte.startsWith('%PDF')).toBe(true);
    for (const t of ['Copies corrig', 'Martin L', 'Corrig', 'Page 2 /']) expect(texte).toContain(t);
  });
});

describe('PDF rendu à un élève (décision du 26.11.2026)', () => {
  it('une seule page, sans résultats de la classe ni corrigé', async () => {
    const { genererPdfCopiesCorrigees } = await import('../src/pdf/copies-corrigees');
    const { corrigerCopie } = await import('../src/engine/notation');
    let d = creerDossier(demoCfc2, plan);
    const c1 = demoCfc2.corrige![0]!;
    const r = ajouterEcriture(d, {
      id: 'E1', date: demoCfc2.operations[0]!.date, piece: c1.piece, libelle: 'faux',
      lignes: c1.lignes.map((l) => ({ debit: l.credit, credit: l.debit, montant: l.montant })),
    });
    if (r.ok) d = r.valeur;
    const copie = { eleve: { prenom: 'Léa', nom: 'Martin', classe: '2CFC1' }, exerciceId: demoCfc2.id, exerciceTitre: demoCfc2.titre, mode: demoCfc2.mode, dossier: d, suivi: {}, exporteLe: '2026-11-06T10:00:00Z' };
    const blob = await genererPdfCopiesCorrigees(demoCfc2, [{ copie, correction: corrigerCopie(demoCfc2, d) }], 'eleve.pdf', { classe: false, corrige: false });
    const texte = await blob.text();
    expect(texte).toContain('Vos ');
    expect(texte).not.toContain('Copies corrig');
    expect(texte).not.toContain('Corrigé :');
    expect(texte).toContain('Page 1 /');
  });
});

describe('PDF des exercices de 1ère CFC (01.12.2026)', () => {
  it('bilan seul : énoncé avec inventaire et bilan à compléter, corrigé avec la fiche', async () => {
    const { bilanElectroMorand: ex } = await import('../src/data/exercices-cfc1');
    const { genererPdfDossier, genererPdfCorrige } = await import('../src/pdf/dossier');
    const { estBilanSeul } = await import('../src/engine/exercice');
    expect(estBilanSeul(ex)).toBe(true);
    const enonce = await (await genererPdfDossier(ex, plan, 'enonce.pdf', 'fourni')).text();
    expect(enonce.startsWith('%PDF')).toBe(true);
    for (const t of ["inventaire au 01.01.2026", 'compl', 'Total']) expect(enonce).toContain(t);
    expect(enonce).not.toContain('Code de l');
    expect(enonce).not.toContain('Opérations (numéro');
    const corrige = await (await genererPdfCorrige(ex, plan, 'corrige.pdf')).text();
    expect(corrige).toContain('classement des comptes');
    expect(corrige).not.toContain('Compte de r');
  });

  it('bilan seul : chaque masse du bilan à compléter a assez de lignes', async () => {
    const { bilanElectroMorand, bilanBijouterieLombard } = await import('../src/data/exercices-cfc1');
    const { lignesParMasse } = await import('../src/pdf/dossier');
    const { bilanOuverture, MASSES } = await import('../src/engine/fiches-cfc');
    for (const ex of [bilanElectroMorand, bilanBijouterieLombard]) {
      const b = bilanOuverture(ex.ouvertureActif, ex.ouverturePassif);
      const n = lignesParMasse(b);
      for (const x of MASSES) expect(n, `${ex.id}, ${x.cle}`).toBeGreaterThan(b.postes.filter((p) => p.masse === x.cle).length);
    }
  });

  it('comptes partiellement tenus : les écritures déjà passées sont dans l’énoncé et le corrigé', async () => {
    const { cycleCabinetKeller: ex } = await import('../src/data/exercices-cfc1');
    const { genererPdfDossier, genererPdfCorrige } = await import('../src/pdf/dossier');
    expect(await (await genererPdfDossier(ex, plan, 'enonce.pdf')).text()).toContain('crit');
    expect(await (await genererPdfCorrige(ex, plan, 'corrige.pdf')).text()).toContain('R10');
  });
});
