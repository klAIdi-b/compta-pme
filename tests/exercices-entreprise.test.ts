import { describe, expect, it } from 'vitest';
import { exercicesEntreprise } from '../src/data/exercices-entreprise';
import { exercicesDemo } from '../src/data/demos';
import { controlerExercice, creerDossier } from '../src/engine/exercice';
import { ajouterEcriture } from '../src/engine/journal';
import { balance, soldeDe } from '../src/engine/ledger';
import type { LigneEcriture } from '../src/engine/dossier';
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

  it('clôture contrôlée : avant les contrôles les comptes ne concordent pas, après chacun concorde avec son document', async () => {
    const { clotureFleursRochat: ex } = await import('../src/data/exercices-entreprise');
    const { resultatExercice } = await import('../src/engine/statements');
    let d = creerDossier(ex, plan);
    // Soldes tenus jusqu'au 28.12 (annoncés dans le commentaire de l'exercice).
    expect([soldeDe(d, '1000'), soldeDe(d, '1020'), soldeDe(d, '1100'), soldeDe(d, '2000'), soldeDe(d, '2010')]).toEqual([
      chf(1250), chf(21050), chf(3250), -chf(4400), -chf(500),
    ]);
    const passer = (piece: string, date: string, lignes: LigneEcriture[]) => {
      const r = ajouterEcriture(d, { id: `E${piece}`, date, piece, libelle: 'x', lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    };
    for (const c of ex.corrige!) passer(c.piece, '2026-12-31', c.lignes);
    // Chaque compte concorde avec le total de son document de contrôle.
    const total = (n: string) => ex.operations.find((o) => o.numero === n)!.piece!.totaux.at(-1)!.montant;
    expect(soldeDe(d, '1000')).toBe(total('1'));
    expect(soldeDe(d, '1020')).toBe(total('2'));
    expect(soldeDe(d, '1100')).toBe(total('3'));
    expect(-soldeDe(d, '2000') - soldeDe(d, '2010')).toBe(total('4'));
    expect([soldeDe(d, '2000'), soldeDe(d, '2010')]).toEqual([-chf(4400), -chf(960)]);
    expect(soldeDe(d, '1510')).toBe(total('5'));
    expect(soldeDe(d, '1200')).toBe(chf(6000));
    expect(balance(d).equilibree).toBe(true);
    // Bouclement de la raison individuelle : B1 résultat au privé, B2 privé au capital.
    expect(resultatExercice(d)).toBe(chf(16085.4));
    passer('B1', '2026-12-31', [{ debit: '9000', credit: '2850', montant: chf(16085.4) }]);
    passer('B2', '2026-12-31', [{ debit: '2850', credit: '2800', montant: chf(4085.4) }]);
    expect(soldeDe(d, '2850')).toBe(0);
    expect(soldeDe(d, '2800')).toBe(-chf(47885.4));
    const actif = ['1000', '1020', '1100', '1200', '1510'].reduce((t, c) => t + soldeDe(d, c), 0);
    expect(actif).toBe(chf(53245.4));
    expect(-soldeDe(d, '2000') - soldeDe(d, '2010') - soldeDe(d, '2800')).toBe(actif);
  });

  it("clôture contrôlée : la banque au net en écriture composée est juste (décision du 02.12.2026), un montant faux non", async () => {
    const { clotureFleursRochat: ex } = await import('../src/data/exercices-entreprise');
    const { diagnostiquer } = await import('../src/engine/correction');
    const attendu = ex.corrige!.find((c) => c.piece === '2')!;
    const ecr = (b: number) => [{ id: 'E', date: '2026-12-31', piece: '2', libelle: 'x', lignes: [
      { debit: '1020', credit: null, montant: chf(b) }, { debit: '6900', credit: null, montant: chf(36) }, { debit: null, credit: '1100', montant: chf(b + 36) },
    ] }];
    expect(diagnostiquer(ecr(1314), attendu)).toBe('juste');
    expect(diagnostiquer(ecr(1350), attendu)).not.toBe('juste');
  });

  it('travaux de clôture (2ème CFC) : stock, perte, ducroire, transitoires, amortissement, puis B1 et B2', async () => {
    const { clotureEpicerieLachat: ex } = await import('../src/data/exercices-entreprise');
    const { resultatExercice } = await import('../src/engine/statements');
    let d = creerDossier(ex, plan);
    expect([soldeDe(d, '1000'), soldeDe(d, '1020'), soldeDe(d, '1100'), soldeDe(d, '2000'), soldeDe(d, '2010')]).toEqual([
      chf(5200), chf(10100), chf(18200), -chf(7500), -chf(800),
    ]);
    const passer = (piece: string, lignes: LigneEcriture[]) => {
      const r = ajouterEcriture(d, { id: `E${piece}`, date: '2026-12-31', piece, libelle: 'x', lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    };
    for (const c of ex.corrige!) passer(c.piece, c.lignes);
    const total = (n: string) => ex.operations.find((o) => o.numero === n)!.piece!.totaux.at(-1)!.montant;
    expect(soldeDe(d, '1200')).toBe(total('1'));
    expect(soldeDe(d, '1100')).toBe(total('3'));
    expect(-soldeDe(d, '1109')).toBe(Math.round(total('3') * 0.05));
    expect(soldeDe(d, '1300')).toBe(chf(1800));
    expect(-soldeDe(d, '2300')).toBe(total('5'));
    expect(-soldeDe(d, '1519')).toBe(chf(12000));
    expect(resultatExercice(d)).toBe(chf(24760));
    passer('B1', [{ debit: '9000', credit: '2850', montant: chf(24760) }]);
    passer('B2', [{ debit: '2800', credit: '2850', montant: chf(5240) }]);
    expect(soldeDe(d, '2850')).toBe(0);
    expect(soldeDe(d, '2800')).toBe(-chf(63660));
    const actif = ['1000', '1020', '1100', '1109', '1200', '1300', '1510', '1519'].reduce((t, c) => t + soldeDe(d, c), 0);
    expect(actif).toBe(chf(72270));
    expect(-['2000', '2010', '2300', '2800'].reduce((t, c) => t + soldeDe(d, c), 0)).toBe(actif);
  });

  it('travaux de clôture : la note accepte le ducroire utilisé pour la perte, et refuse un ajustement faux', async () => {
    const { clotureEpicerieLachat: ex } = await import('../src/data/exercices-entreprise');
    const { corrigerCopie } = await import('../src/engine/notation');
    const copie = (ajustement: number) => {
      let d = creerDossier(ex, plan);
      const lignes: [string, LigneEcriture[]][] = [
        ...ex.corrige!.filter((c) => c.piece !== '3').map((c) => [c.piece, c.lignes] as [string, LigneEcriture[]]),
        // Utilisation du ducroire lors de la perte (méthode du manuel), puis ajustement à 830.00.
        ['2', [{ debit: '1109', credit: '3805', montant: chf(1200) }]],
        ['3', [{ debit: '3805', credit: '1109', montant: chf(ajustement) }]],
      ];
      lignes.forEach(([piece, l], i) => {
        const r = ajouterEcriture(d, { id: `E${i}`, date: '2026-12-31', piece, libelle: 'x', lignes: l });
        if (!r.ok) throw new Error(r.erreurs.join());
        d = r.valeur;
      });
      return corrigerCopie(ex, d).operations.find((o) => o.piece === '3')!.diagnostic;
    };
    expect(copie(830)).toBe('juste');
    expect(copie(2030)).not.toBe('juste');
  });

  it('travaux de clôture : facture de janvier en 2010 admise (02.12.2026), amortissement à calculer', async () => {
    const { clotureEpicerieLachat: ex } = await import('../src/data/exercices-entreprise');
    const { corrigerCopie } = await import('../src/engine/notation');
    const r = ajouterEcriture(creerDossier(ex, plan), { id: 'E1', date: '2026-12-31', piece: '5', libelle: 'x', lignes: [{ debit: '6400', credit: '2010', montant: chf(310) }] });
    if (!r.ok) throw new Error(r.erreurs.join());
    expect(corrigerCopie(ex, r.valeur).operations.find((o) => o.piece === '5')!.diagnostic).toBe('juste');
    const t6 = ex.operations.find((o) => o.numero === '6')!.piece!;
    expect(JSON.stringify(t6)).not.toContain('Amortissement 2026');
  });

  it('Comptoir Berthoud : les comptes concordent avec les factures ouvertes au 31.03', async () => {
    const { marchandisesComptoirBerthoud: ex } = await import('../src/data/exercices-entreprise');
    const { corrigerCopie } = await import('../src/engine/notation');
    let d = creerDossier(ex, plan);
    ex.corrige!.forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    });
    expect(balance(d).equilibree).toBe(true);
    expect(ex.introduction).toContain("17'860.80");
    expect(soldeDe(d, '1020')).toBe(chf(17860.8));
    expect(soldeDe(d, '1100')).toBe(chf(5050)); // Vieux-Carouge 2'850.00 + Glycines 2'200.00
    expect(soldeDe(d, '2000')).toBe(-chf(5140)); // Cuisinox C-4512
    expect(soldeDe(d, '2010')).toBe(-chf(190));
    // Chaque montant de la pièce se retrouve dans le corrigé (escomptes calculés après la note de crédit).
    expect(JSON.stringify(ex.operations[6]!.piece)).toContain(String(chf(2646)));
    expect(JSON.stringify(ex.operations[8]!.piece)).toContain(String(chf(2606.8)));
    // Transport en 2010 admis en variante.
    const r = ajouterEcriture(creerDossier(ex, plan), { id: 'E1', date: '2026-03-03', piece: '1', libelle: 'x', lignes: [
      { debit: '4200', credit: '2000', montant: chf(5200) }, { debit: '4270', credit: '2010', montant: chf(180) }] });
    if (!r.ok) throw new Error(r.erreurs.join());
    expect(corrigerCopie(ex, r.valeur).operations.find((o) => o.piece === '1')!.diagnostic).toBe('juste');
    // Avec cette variante, les soldes annoncés dans la consigne pour ce cas (relecture de l'expert-comptable).
    expect(ex.introduction).toContain("4'960.00");
    expect(ex.introduction).toContain("370.00");
    expect(chf(5380 - 240 - 180)).toBe(chf(4960));
    // Rabais obtenu en 4200 admis (décision du 29.11.2026).
    const r6 = ajouterEcriture(creerDossier(ex, plan), { id: 'E6', date: '2026-03-12', piece: '6', libelle: 'x', lignes: [{ debit: '2000', credit: '4200', montant: chf(300) }] });
    if (!r6.ok) throw new Error(r6.erreurs.join());
    expect(corrigerCopie(ex, r6.valeur).operations.find((o) => o.piece === '6')!.diagnostic).toBe('juste');
  });

  it('Sport Brunner : factures contrôlées, puis comptabilisées avec les notes de crédit', async () => {
    const { facturesSportBrunner: ex } = await import('../src/data/exercices-entreprise');
    const { controlerTri, estRetenue, MOTIFS_GENRE, piecesImprimees, triTermine } = await import('../src/engine/tri');
    const { corrigerCopie } = await import('../src/engine/notation');
    const tri = ex.parametres.tri!;
    expect(ex.parametres.genreTri).toBe('factures');
    // Une facture conforme, chaque écart une fois, un doublon ; toutes les factures sauf le doublon sont des opérations.
    expect(tri.map((p) => p.attendu)).toEqual(MOTIFS_GENRE.factures);
    expect(tri.filter((p) => estRetenue('factures', p.attendu)).map((p) => p.numero)).toEqual(['1', '2', '3', '4', '5']);
    expect(controlerTri(tri, [...ex.operations, { numero: '6' }], 'factures')).toEqual(["Contrôle des factures : l'opération 6 n'est pas une pièce à comptabiliser."]);
    expect(controlerTri(tri, ex.operations.filter((o) => o.numero !== '3'), 'factures')).toEqual(["Contrôle des factures : la pièce 3 est à comptabiliser mais n'est pas une opération."]);
    // Un motif de la boîte n'est pas proposé dans le contrôle des factures.
    expect(controlerTri([{ ...tri[0]!, attendu: 'prive' }], ex.operations.filter((o) => o.numero !== '1'), 'factures')).toContain(
      "Contrôle des factures : la pièce 1 attend un motif qui n'est pas proposé.",
    );
    // Le journal s'ouvre quand toutes les factures sont bien contrôlées.
    const juste = Object.fromEntries(tri.map((p) => [`tri:${p.numero}`, p.attendu]));
    expect(triTermine(tri, juste, true)).toBe(true);
    expect(triTermine(tri, { ...juste, 'tri:4': 'conforme' }, true)).toBe(false);
    // Le total imprimé de la facture 4 est faux (2'600.00) ; ses lignes donnent 2'500.00.
    const f4 = tri[3]!.piece;
    expect(f4.totaux[0]!.montant).toBe(chf(2600));
    expect(f4.lignes.reduce((t, l) => t + l.montant, 0)).toBe(chf(2500));
    // Corrigé : dettes fournisseurs 10'405.00, annoncées dans la consigne.
    let d = creerDossier(ex, plan);
    ex.corrige!.forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    });
    expect(balance(d).equilibree).toBe(true);
    expect(ex.introduction).toContain("10'405.00");
    expect(soldeDe(d, '2000')).toBe(-chf(10405));
    expect(corrigerCopie(ex, d).operations.every((o) => o.diagnostic === 'juste')).toBe(true);
    // Notes de crédit 7 à 9 en 4209 admises (décision de l'enseignant du 03.12.2026).
    for (const [n, montant] of [['7', 475], ['8', 160], ['9', 100]] as const) {
      const r = ajouterEcriture(creerDossier(ex, plan), { id: `V${n}`, date: '2026-10-28', piece: n, libelle: 'x', lignes: [{ debit: '2000', credit: '4209', montant: chf(montant) }] });
      if (!r.ok) throw new Error(r.erreurs.join());
      expect(corrigerCopie(ex, r.valeur).operations.find((o) => o.piece === n)!.diagnostic, n).toBe('juste');
    }
    // Énoncé imprimé : six factures, leurs documents joints, puis les quatre notes de crédit.
    const imprimees = piecesImprimees(tri, ex.operations);
    expect(imprimees).toHaveLength(6 + 6 + 4);
    expect(imprimees.filter((p) => p.numero.includes(', '))).toHaveLength(6);
    expect(imprimees.map((p) => p.numero)).toContain('1, bon de commande');
    // Libellés et indices propres aux factures ; la boîte garde les siens.
    const { libelleTri, indiceTri, LIBELLES_TRI, INDICES_TRI } = await import('../src/engine/tri');
    expect(libelleTri('factures', 'doublon')).toContain('Facture déjà reçue');
    expect(indiceTri('factures', 'doublon')).toContain('autres factures');
    expect(libelleTri('boite', 'doublon')).toBe(LIBELLES_TRI.doublon);
    expect(indiceTri('boite', 'doublon')).toBe(INDICES_TRI.doublon);
    // Le doublon ne se signale pas par son titre : il faut comparer numéro, date et montant.
    expect(tri[5]!.piece.titre).toBe(tri[0]!.piece.titre);
    // Énoncé Word : les factures, les documents joints et les notes de crédit.
    const { genererWordDossier } = await import('../src/pdf/dossier-word');
    const { lireZip } = await import('../src/io/zip');
    const { fichiers } = await lireZip(genererWordDossier(ex, plan, 'enonce.docx'));
    const xml = new TextDecoder().decode(fichiers.find((x) => x.nom === 'word/document.xml')!.donnees);
    for (const t of ['Factures et documents', 'BULLETIN DE LIVRAISON', 'NC-ME-310', 'OF-26-118']) expect(xml).toContain(t);
    const { genererPdfDossier, genererPdfCorrige } = await import('../src/pdf/dossier');
    const enonce = await (await genererPdfDossier(ex, plan, 'enonce.pdf')).text();
    expect(enonce.match(/\/Type \/Page(?!s)/g)?.length).toBeGreaterThanOrEqual(1 + 16);
    expect(await (await genererPdfCorrige(ex, plan, 'corrige.pdf')).text()).toContain('Contr');
  });

  it('Salon Ferreira : retenues aux 5 centimes, dettes sociales égales aux factures des caisses, puis soldées', async () => {
    const { salairesSalonFerreira: ex } = await import('../src/data/exercices-entreprise');
    const { montantRetenue } = await import('../src/engine/salaire');
    const { corrigerCopie } = await import('../src/engine/notation');
    const { parcoursDe } = await import('../src/engine/exercice');
    expect(parcoursDe(ex)).toBe('finances');
    expect(ex.parametres.ficheSalaire).toBe(true);
    // Retenues calculées comme la fiche « Décompte de salaire » (taux en centièmes de pour cent).
    const brutChloe = chf(92 * 28.5);
    expect(brutChloe).toBe(chf(2622));
    expect(montantRetenue(chf(4800), 530) + montantRetenue(chf(4800), 110)).toBe(chf(307.2));
    expect(montantRetenue(brutChloe, 530)).toBe(chf(138.95));
    expect(montantRetenue(brutChloe, 110)).toBe(chf(28.85));
    expect(montantRetenue(chf(4800) + brutChloe, 240)).toBe(chf(178.15));
    // Les heures du relevé font 92 heures.
    const releve = ex.operations[2]!.piece!;
    const heures = releve.texte!.filter((x) => x.startsWith('Semaine')).map((x) => parseInt(x.split(' : ')[1]!, 10));
    expect(heures.reduce((s, h) => s + h, 0)).toBe(92);
    // Aucun montant de salaire sur les pièces 2 à 4 : brut de Chloé, retenues AVS/AC et charges patronales à calculer.
    const textes = JSON.stringify(ex.operations.slice(1, 4).map((o) => o.piece));
    for (const m of [2622, 307.2, 167.8, 3882.8, 2369.2, 948.15, 475, 178.15]) expect(textes).not.toContain(`"montant":${chf(m)}`);
    let d = creerDossier(ex, plan);
    ex.corrige!.forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
      // Avant les paiements : chaque dette sociale égale la facture de sa caisse.
      if (c.piece === '4') {
        expect(soldeDe(d, '2170')).toBe(-chf(950));
        expect(soldeDe(d, '2171')).toBe(-chf(590));
        expect(soldeDe(d, '2172')).toBe(-chf(178.15));
        for (const [n, compte] of [[4, '2170'], [5, '2171'], [6, '2172']] as const)
          expect(ex.operations[n]!.piece!.totaux[0]!.montant).toBe(-soldeDe(d, compte));
      }
    });
    expect(balance(d).equilibree).toBe(true);
    for (const n of ['2170', '2171', '2172', '1140']) expect(soldeDe(d, n), n).toBe(0);
    expect(soldeDe(d, '1020')).toBe(chf(27029.85));
    expect(soldeDe(d, '1000')).toBe(chf(1600));
    expect(soldeDe(d, '5200')).toBe(chf(7422));
    expect(soldeDe(d, '5270')).toBe(chf(948.15));
    const corr = corrigerCopie(ex, d);
    expect(corr.piecesHorsEnonce).toEqual([]);
    expect(corr.operations.every((o) => o.diagnostic === 'juste')).toBe(true);
  });

  it('Fromagerie Vuagnat : formulaire de l\'AFC d\'après les comptes, décompte et paiement soldent la TVA', async () => {
    const { tvaFromagerieVuagnat: ex } = await import('../src/data/exercices-entreprise');
    const { formulaireTva } = await import('../src/engine/formulaire-tva');
    const { corrigerCopie } = await import('../src/engine/notation');
    const { parcoursDe } = await import('../src/engine/exercice');
    expect(parcoursDe(ex)).toBe('finances');
    expect(ex.parametres.formulaireTva).toBe(true);
    const d0 = creerDossier(ex, plan);
    const attendu = (fo: ReturnType<typeof formulaireTva>) => {
      expect(fo.c200).toBe(chf(80000));
      expect(fo.parTaux.find((t) => t.chiffre === '303')).toMatchObject({ base: chf(20000), impot: chf(1620) });
      expect(fo.parTaux.find((t) => t.chiffre === '313')).toMatchObject({ base: chf(60000), impot: chf(1560) });
      expect(fo.c399).toBe(chf(3180));
      expect(fo.c400).toBe(chf(1584));
      expect(fo.c405).toBe(chf(874.8));
      expect(fo.c479).toBe(chf(2458.8));
      expect(fo.c500).toBe(chf(721.2));
      expect(fo.c510).toBe(0);
    };
    attendu(formulaireTva(d0));
    expect(soldeDe(d0, '2200')).toBe(-chf(3180));
    let d = d0;
    ex.corrige!.forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece)!;
      const r = ajouterEcriture(d, { id: `E${i}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    });
    expect(balance(d).equilibree).toBe(true);
    for (const n of ['1170', '1171', '2200', '2205']) expect(soldeDe(d, n), n).toBe(0);
    expect(soldeDe(d, '1020')).toBe(chf(69374.8));
    // Le décompte lui-même n'entre pas dans le formulaire.
    attendu(formulaireTva(d));
    expect(ex.operations[1]!.piece!.totaux[0]!.montant).toBe(chf(721.2));
    // Corrigé entièrement juste ; les écritures R1 à R8, déjà passées, ne sont pas signalées hors énoncé.
    const corr = corrigerCopie(ex, d);
    expect(corr.piecesHorsEnonce).toEqual([]);
    expect(corr.operations.every((o) => o.diagnostic === 'juste')).toBe(true);
    // Trois écritures simples sous la pièce 1 : justes aussi.
    let d3 = creerDossier(ex, plan);
    for (const [i, [db, cr, m]] of ([['2200', '1170', 1584], ['2200', '1171', 874.8], ['2200', '2205', 721.2]] as const).entries()) {
      const r = ajouterEcriture(d3, { id: `S${i}`, date: '2026-09-30', piece: '1', libelle: 'x', lignes: [{ debit: db, credit: cr, montant: chf(m) }] });
      if (!r.ok) throw new Error(r.erreurs.join());
      d3 = r.valeur;
    }
    expect(corrigerCopie(ex, d3).operations.find((o) => o.piece === '1')!.diagnostic).toBe('juste');
    // Le formulaire reste le même après les trois écritures simples du décompte.
    attendu(formulaireTva(d3));
  });

  it('ces exercices sont dans le catalogue (affichés seulement dans « Comme en entreprise »)', () => {
    for (const ex of exercicesEntreprise) expect(exercicesDemo).toContain(ex);
  });
});
