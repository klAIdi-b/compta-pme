import { describe, expect, it } from 'vitest';
import { exercicesEntreprise } from '../src/data/exercices-entreprise';
import { exercicesDemo } from '../src/data/demos';
import { controlerExercice, creerDossier } from '../src/engine/exercice';
import { ajouterEcriture } from '../src/engine/journal';
import { balance, soldeDe } from '../src/engine/ledger';
import { chf, plan } from './fixtures';

// « Comme en entreprise » (demande de l'enseignant du 01.12.2026).
describe('exercices « Comme en entreprise »', () => {
  it.each(exercicesEntreprise.map((e) => [e.id, e] as const))('%s : énoncé valide, marqué « entreprise »', (_id, ex) => {
    expect(controlerExercice(ex, plan).erreurs).toEqual([]);
    expect(ex.entreprise).toBe(true);
    expect(ex.situation).toContain(ex.raisonSociale);
  });

  it('relevé bancaire : le compte Banque concorde avec le solde du relevé', () => {
    const ex = exercicesEntreprise.find((e) => e.id === 'entreprise-cfc1-velo-gillieron-releve-bancaire')!;
    let d = creerDossier(ex, plan);
    ex.corrige!.forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    });
    expect(balance(d).equilibree).toBe(true);
    // Solde du relevé annoncé dans la consigne : 13'175.00 ; Club cycliste de Lancy doit encore 1'300.00.
    expect(ex.introduction).toContain("13'175.00");
    expect(soldeDe(d, '1020')).toBe(chf(13175));
    expect(soldeDe(d, '1100')).toBe(chf(1300));
    expect(soldeDe(d, '2000')).toBe(0);
    expect(soldeDe(d, '2010')).toBe(0);
    expect(soldeDe(d, '1000')).toBe(chf(300));
    // Chaque ligne du relevé touche le compte Banque.
    for (const c of ex.corrige!) expect(c.lignes.some((l) => l.debit === '1020' || l.credit === '1020'), c.piece).toBe(true);
  });

  it('bilan à partir des inventaires : chaque montant se retrouve dans les documents', async () => {
    const { inventairesPapeterieBonnet: ex } = await import('../src/data/exercices-entreprise');
    const { bilanOuverture } = await import('../src/engine/fiches-cfc');
    const { estBilanSeul } = await import('../src/engine/exercice');
    expect(estBilanSeul(ex)).toBe(true);
    const docs = ex.parametres.inventaires!;
    const montant = (x: string) => Math.round(Number(x.replace(/['−]/g, (c) => (c === '−' ? '-' : ''))) * 100);
    const doc = (titre: string) => docs.find((d) => d.titre === titre)!;
    // Caisse : coupures × nombre.
    const caisse = doc('Comptage de la caisse').lignes.reduce((t, [c, n]) => t + montant(c!.match(/[\d.]+/)![0]) * Number(n), 0);
    expect(caisse).toBe(ex.ouvertureActif['1000']);
    // Stock : quantité × prix d'achat.
    expect(doc('Inventaire du stock').lignes.reduce((t, [, q, p]) => t + Number(q) * montant(p!), 0)).toBe(ex.ouvertureActif['1200']);
    // Clients ; fournisseurs de marchandises (2000) et autres factures (2010).
    expect(doc('Factures de clients non encore payées').lignes.reduce((t, l) => t + montant(l[2]!), 0)).toBe(ex.ouvertureActif['1100']);
    const aPayer = doc('Factures à payer').lignes;
    expect(aPayer.filter((l) => l[1] === 'Marchandises').reduce((t, l) => t + montant(l[2]!), 0)).toBe(ex.ouverturePassif['2000']);
    expect(aPayer.filter((l) => l[1] !== 'Marchandises').reduce((t, l) => t + montant(l[2]!), 0)).toBe(ex.ouverturePassif['2010']);
    // Biens durables et prêt.
    const biens = doc('Liste des biens durables').lignes;
    expect(biens.map((l) => montant(l[1]!))).toEqual([ex.ouvertureActif['1510'], ex.ouvertureActif['1521'], ex.ouvertureActif['1530']]);
    expect(montant(doc('Prêt bancaire').lignes[0]![1]!)).toBe(ex.ouverturePassif['2400']);
    // Relevés : le solde reporté plus les mouvements donne le solde final.
    for (const [titre, compte] of [['Relevé du compte bancaire', '1020'], ['Relevé du compte postal', '1010']] as const) {
      const l = doc(titre).lignes;
      const total = l.reduce((t, r, i) => (i === 0 ? montant(r[4]!) : t + (r[3] ? montant(r[3]) : 0) - (r[2] ? montant(r[2]) : 0)), 0);
      expect(total, titre).toBe(ex.ouvertureActif[compte]);
    }
    // Soldes des relevés : pied du document.
    expect(doc('Relevé du compte bancaire').pied!.join()).toContain("14'385.40");
    expect(doc('Relevé du compte postal').pied!.join()).toContain("3'210.60");
    // Capital = fortune nette.
    expect(bilanOuverture(ex.ouvertureActif, ex.ouverturePassif).fortuneNette).toBe(ex.ouverturePassif['2800']);
    expect(ex.ouverturePassif['2800']).toBe(chf(37828.1));
  });

  it('boîte à chaussures : tri cohérent, 7 pièces sur 12 retenues, corrigé juste', async () => {
    const { boiteLibrairieMendes: ex } = await import('../src/data/exercices-entreprise');
    const { triTermine, etatTri, controlerTri } = await import('../src/engine/tri');
    const tri = ex.parametres.tri!;
    expect(tri).toHaveLength(12);
    expect(controlerTri(tri, ex.operations)).toEqual([]);
    expect(ex.operations.map((o) => o.numero)).toEqual(['1', '4', '6', '8', '9', '10', '11']);
    expect(tri.filter((p) => p.attendu !== 'comptabiliser').map((p) => [p.numero, p.attendu])).toEqual([
      ['2', 'doublon'], ['3', 'prive'], ['5', 'exercicePrecedent'], ['7', 'pasPiece'], ['12', 'pasPiece'],
    ]);
    // Le journal ne s'ouvre qu'après un tri juste (entraînement), ou complet (sans correction).
    const juste = Object.fromEntries(tri.map((p) => [`tri:${p.numero}`, p.attendu]));
    expect(triTermine(tri, {}, true)).toBe(false);
    expect(triTermine(tri, juste, true)).toBe(true);
    const unFaux = { ...juste, 'tri:2': 'comptabiliser' };
    expect(triTermine(tri, unFaux, true)).toBe(false);
    expect(triTermine(tri, unFaux, false)).toBe(true);
    expect(etatTri(tri, unFaux)).toEqual({ total: 12, choisis: 12, justes: 11 });
    // Corrigé : le paiement de la facture de 2025 solde l'autre dette du bilan d'ouverture.
    let d = creerDossier(ex, plan);
    ex.corrige!.forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    });
    expect(balance(d).equilibree).toBe(true);
    expect(soldeDe(d, '2010')).toBe(chf(-1250));
    expect(soldeDe(d, '2000')).toBe(chf(-5880));
    expect(soldeDe(d, '1020')).toBe(chf(22000 - 2400 - 312.6 - 420));
    expect(soldeDe(d, '1000')).toBe(chf(800 + 3180 - 46.8));
    expect(soldeDe(d, '2850')).toBe(chf(420));
  });

  it('boîte à chaussures : contrôles du tri, entraînement seulement, pas de variante', async () => {
    const { boiteLibrairieMendes: ex } = await import('../src/data/exercices-entreprise');
    const { controlerTri, INDICES_TRI, LIBELLES_TRI } = await import('../src/engine/tri');
    const { varianteSure } = await import('../src/engine/variante');
    const tri = ex.parametres.tri!;
    // Numéro en double, pièce à comptabiliser sans opération, opération hors des pièces retenues.
    expect(controlerTri([...tri, tri[0]!], ex.operations)).toEqual(['Tri des pièces : le numéro 1 figure deux fois.']);
    expect(controlerTri(tri, ex.operations.filter((o) => o.numero !== '4'))).toEqual(["Tri des pièces : la pièce 4 est à comptabiliser mais n'est pas une opération."]);
    expect(controlerTri(tri, [...ex.operations, { numero: '2' }])).toEqual(["Tri des pièces : l'opération 2 n'est pas une pièce à comptabiliser."]);
    // Le tri n'est pas noté et le journal montre les pièces retenues : ni évaluation, ni formative, ni variante.
    for (const mode of ['evaluation', 'formative'] as const) {
      expect(controlerExercice({ ...ex, mode }, plan).erreurs.some((e) => e.includes('entraînement'))).toBe(true);
    }
    const v = varianteSure(ex, 2, 'variante-boite');
    expect(v.ok).toBe(false);
    // Énoncé PDF : les douze pièces de la boîte, pas seulement les sept retenues ; corrigé : le tableau du tri.
    const { genererPdfDossier, genererPdfCorrige } = await import('../src/pdf/dossier');
    const enonce = await (await genererPdfDossier(ex, plan, 'enonce.pdf')).text();
    expect(enonce.match(/\/Type \/Page(?!s)/g)?.length).toBeGreaterThanOrEqual(1 + 12);
    expect(enonce).toContain('BULLETIN DE LIVRAISON');
    expect(enonce).toContain('OFFRE');
    expect(await (await genererPdfCorrige(ex, plan, 'corrige.pdf')).text()).toContain('Tri des pi');
    // Chaque motif a un libellé et un indice.
    for (const motif of Object.keys(LIBELLES_TRI)) expect(INDICES_TRI[motif as keyof typeof INDICES_TRI]).toBeTruthy();
  });

  it('ces exercices sont dans le catalogue (affichés seulement dans « Comme en entreprise »)', () => {
    for (const ex of exercicesEntreprise) expect(exercicesDemo).toContain(ex);
  });
});
