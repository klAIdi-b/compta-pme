import { describe, expect, it } from 'vitest';
import { controlerChamp } from '../src/engine/champs';
import { calculDocument, champsDocument, documentDeSaisie, type DocumentVente, type FichiersFacturation } from '../src/engine/documents-vente';
import { chf } from './fixtures';

// Module Facturation, étape 1 (maquette facturation-module.html validée le 30.11.2026 ; règles de TVA vérifiées par
// l'expert-comptable le 30.11.2026).
const fichiers: FichiersFacturation = {
  entreprise: { nom: 'Animalerie du Rhône', rue: 'Rue de Carouge', numero: '54', npa: '1205', localite: 'Genève', iban: 'CH52 0483 5012 3456 7100 0', numeroTva: 'CHE-123.456.789 TVA' },
  clients: [
    { code: 'C-014', nom: 'Pension canine des Bois', rue: 'Chemin des Bois', numero: '12', npa: '1255', localite: 'Veyrier' },
    { code: 'C-090', nom: 'Hundeschule Berger GmbH', npa: '79539', localite: 'Lörrach', pays: 'DE' },
  ],
  articles: [
    { code: 'A-110', designation: 'Laisse en nylon', prix: chf(18.4), tauxTva: 81 },
    { code: 'A-204', designation: 'Griffoir sur pied', prix: chf(64.9), tauxTva: 81 },
    { code: 'A-315', designation: 'Panier en osier, grand', prix: chf(89), tauxTva: 81 },
    { code: 'C-020', designation: 'Croquettes chien adulte, 12 kg', prix: chf(64), tauxTva: 26 },
    { code: 'S-01', designation: "Conseil en aménagement d'une animalerie", prix: chf(850), tauxTva: 81, unite: 'jour' },
  ],
  conditions: [
    { code: '30N', libelle: '30 jours net', delaiNet: 30 },
    { code: '30-2-10', libelle: '30 jours net, 2 % à 10 jours', delaiNet: 30, escompte: { taux: 20, jours: 10 } },
  ],
};

const facture4107: DocumentVente = {
  numero: '4107', date: '2026-06-15', client: 'C-014', conditions: '30-2-10', rabais: 50, fraisPort: chf(12.5),
  lignes: [{ article: 'A-110', quantite: 3 }, { article: 'A-204', quantite: 2 }, { article: 'A-315', quantite: 1 }],
};

describe('documents de vente : calcul', () => {
  it('facture de la maquette : rabais, port, TVA aux 5 centimes, escompte et dates', () => {
    const r = calculDocument(fichiers, facture4107);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const c = r.valeur;
    expect([c.positions, c.rabais, c.port, c.ht, c.tva, c.ttc]).toEqual([chf(274), chf(13.7), chf(12.5), chf(272.8), chf(22.1), chf(294.9)]);
    expect(c.echeance).toBe('2026-07-15');
    expect(c.escompteJusquau).toBe('2026-06-25');
    expect(c.aPayerAvecEscompte).toBe(chf(289));
  });

  it('deux taux : rabais par taux, TVA arrondie par taux, port au taux normal', () => {
    const r = calculDocument(fichiers, { ...facture4107, lignes: [{ article: 'A-110', quantite: 3 }, { article: 'C-020', quantite: 5 }] });
    if (!r.ok) throw new Error(r.erreurs.join());
    const [t81, t26] = r.valeur.parTaux;
    // 8,1 % : 55.20 − 2.75 (5 %, arrondi au centime : 2.76) + 12.50 ; 2,6 % : 320.00 − 16.00.
    expect(t81!.taux).toBe(81);
    expect(t81!.rabais).toBe(chf(2.76));
    expect(t81!.ht).toBe(chf(64.94));
    expect(t81!.tva).toBe(chf(5.25));
    expect(t26!.ht).toBe(chf(304));
    expect(t26!.tva).toBe(chf(7.9));
    expect(r.valeur.ttc).toBe(chf(64.94 + 5.25 + 304 + 7.9));
  });

  it('prix TVA comprise : la TVA se tire du prix', () => {
    const r = calculDocument(fichiers, { ...facture4107, prixTTC: true, rabais: undefined, fraisPort: undefined, lignes: [{ article: 'A-110', quantite: 1 }] });
    if (!r.ok) throw new Error();
    expect(r.valeur.ttc).toBe(chf(18.4));
    expect(r.valeur.tva).toBe(chf(1.4)); // 18.40 × 8,1 ÷ 108,1 = 1.378…
    expect(r.valeur.ht).toBe(chf(17));
  });

  it('frais de port donnés TVA comprise (ec8c54) : hors taxe déduit, puis TVA sur l’ensemble', () => {
    const r = calculDocument(fichiers, { numero: '4108', date: '2026-06-22', client: 'C-014', conditions: '30N', fraisPort: chf(12.95), portTTC: true, lignes: [{ article: 'A-204', quantite: 2 }] });
    if (!r.ok) throw new Error();
    // 12.95 × 8,1 ÷ 108,1 = 0.97, arrondi 0.95 : port hors TVA 12.00 ; 129.80 + 12.00 = 141.80 ; TVA 11.49 → 11.50.
    expect(r.valeur.port).toBe(chf(12));
    expect(r.valeur.ht).toBe(chf(141.8));
    expect(r.valeur.tva).toBe(chf(11.5));
    expect(r.valeur.ttc).toBe(chf(153.3));
  });

  it('client à l’étranger : pas de TVA suisse', () => {
    const r = calculDocument(fichiers, { numero: '4110', date: '2026-06-30', client: 'C-090', conditions: '30N', lignes: [{ article: 'S-01', quantite: 2 }] });
    if (!r.ok) throw new Error();
    expect(r.valeur.sansTva).toBe(true);
    expect(r.valeur.tva).toBe(0);
    expect(r.valeur.ttc).toBe(chf(1700));
  });

  it('erreurs en français', () => {
    const r = calculDocument(fichiers, { ...facture4107, client: 'X', lignes: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreurs).toContain('Client inconnu : X.');
  });
});

describe('documents de vente : correction', () => {
  const juste = (champs: ReturnType<typeof champsDocument>, s: Record<string, string>) => champs.every((c) => controlerChamp(c, s[c.cle], 2026) === true);

  it('positions dans n’importe quel ordre, montants de l’élève', () => {
    const s = {
      client: 'C-014', conditions: '30-2-10', rabais: '5', port: '12.50',
      a0: 'A-315', q0: '1', l0: '89.00', a1: 'A-110', q1: '3', l1: '55.20', a2: 'A-204', q2: '2', l2: '129.80',
      positions: '274.00', rabaisMontant: '13.70', ht: '272.80', 'tva:81': '22.10', ttc: '294.90',
      echeance: '15.07.2026', escompteJusquau: '25.06.2026', avecEscompte: '289.00',
    };
    expect(juste(champsDocument(fichiers, facture4107, s, true), s)).toBe(true);
    // Sans les calculs (mode automatique), seul le contenu est corrigé.
    expect(champsDocument(fichiers, facture4107, s, false).map((c) => c.cle)).toEqual(['client', 'q1', 'q2', 'q0', 'rabais', 'port', 'conditions']);
  });

  it('position manquante ou en trop : comptée fausse', () => {
    const s = { client: 'C-014', conditions: '30-2-10', rabais: '5', port: '12.50', a0: 'A-110', q0: '3', a1: 'A-204', q1: '2', a2: 'C-020', q2: '1' };
    const champs = champsDocument(fichiers, facture4107, s, false);
    expect(champs.some((c) => c.cle === 'manque:A-315')).toBe(true);
    expect(champs.find((c) => c.cle === 'a2')!.attendu).toBe('');
    expect(juste(champs, s)).toBe(false);
  });

  it('document relu depuis la saisie pour l’aperçu', () => {
    const d = documentDeSaisie('4107', '2026-06-15', { client: 'C-014', conditions: '30-2-10', rabais: '5', port: '12.50', a0: 'A-110', q0: '3' });
    expect(d).toEqual({ numero: '4107', date: '2026-06-15', client: 'C-014', conditions: '30-2-10', rabais: 50, fraisPort: chf(12.5), lignes: [{ article: 'A-110', quantite: 3 }] });
    expect(documentDeSaisie('4107', '2026-06-15', { client: 'C-014' })).toBeNull();
  });
});

describe('exercice Animalerie du Rhône (d’après ec8c54)', async () => {
  const { facturationAnimalerie } = await import('../src/data/exercices-facturation-module');
  const { noterFacturation } = await import('../src/engine/facturation');
  const mod = facturationAnimalerie.parametres.facturation!.module!;

  it('les deux factures se calculent : 281.05 et 294.90', () => {
    const [a, b] = mod.documents.map((d) => calculDocument(mod.fichiers, d.attendu));
    if (!a?.ok || !b?.ok) throw new Error();
    expect([a.valeur.port, a.valeur.ht, a.valeur.tva, a.valeur.ttc]).toEqual([chf(12), chf(260), chf(21.05), chf(281.05)]);
    expect(a.valeur.echeance).toBe('2026-07-22');
    expect([b.valeur.ttc, b.valeur.aPayerAvecEscompte]).toEqual([chf(294.9), chf(289)]);
  });

  it('une copie juste reçoit tous les points', () => {
    const fiche = {
      factures: {
        '4108': { client: 'C-021', conditions: '30N', port: '12.00', a0: 'A-501', q0: '1', l0: '159.00', a1: 'A-402', q1: '2', l1: '89.00', positions: '248.00', ht: '260.00', 'tva:81': '21.05', ttc: '281.05', echeance: '22.07.2026' },
        '4109': { client: 'C-014', conditions: '30-2-10', rabais: '5', port: '12.50', a0: 'A-110', q0: '3', l0: '55.20', a1: 'A-204', q1: '2', l1: '129.80', a2: 'A-315', q2: '1', l2: '89.00', positions: '274.00', rabaisMontant: '13.70', ht: '272.80', 'tva:81': '22.10', ttc: '294.90', echeance: '26.07.2026', escompteJusquau: '06.07.2026', avecEscompte: '289.00' },
      },
      paiements: {}, controle: {},
    };
    const r = noterFacturation(facturationAnimalerie.parametres.facturation!, fiche);
    expect(r.map((x) => [x.cle, x.points, x.max])).toEqual([['Facture 4108', 3, 3], ['Facture 4109', 3, 3]]);
  });
});

describe('documents de vente : cas limites (relecture du 30.11.2026)', () => {
  const juste = (champs: ReturnType<typeof champsDocument>, s: Record<string, string>) => champs.every((c) => controlerChamp(c, s[c.cle], 2026) === true);
  const base = { client: 'C-014', conditions: '30-2-10', rabais: '5', port: '12.50', a0: 'A-110', q0: '3', a1: 'A-204', q1: '2', a2: 'A-315', q2: '1' };

  it('un article choisi deux fois : la seconde position est en trop', () => {
    const s = { ...base, a3: 'A-110', q3: '5' };
    const champs = champsDocument(fichiers, facture4107, s, false);
    expect(champs.find((c) => c.cle === 'a3')?.libelle).toBe('Position en trop');
    expect(juste(champs, s)).toBe(false);
  });

  it('position vide ignorée ; quantité décimale lue avec une virgule', () => {
    const s = { ...base, a3: ' ' };
    expect(juste(champsDocument(fichiers, facture4107, s, false), s)).toBe(true);
    const d: DocumentVente = { ...facture4107, lignes: [{ article: 'A-110', quantite: 1.5 }] };
    const s2 = { ...base, a1: '', a2: '', q0: '1,5' };
    expect(juste(champsDocument(fichiers, d, s2, false), s2)).toBe(true);
  });

  it('rabais ou port saisis alors qu’aucun n’est attendu : à revoir ; vides : rien à corriger', () => {
    const d: DocumentVente = { ...facture4107, rabais: undefined, fraisPort: undefined };
    const sansRien = { ...base, rabais: '', port: '' };
    expect(juste(champsDocument(fichiers, d, sansRien, false), sansRien)).toBe(true);
    expect(juste(champsDocument(fichiers, d, base, false), base)).toBe(false);
  });

  it('évaluation : le fichier de l’élève ne contient pas le document attendu', async () => {
    const { exporterExercice } = await import('../src/io/fichiers');
    const { facturationAnimalerie } = await import('../src/data/exercices-facturation-module');
    const texte = exporterExercice({ ...facturationAnimalerie, mode: 'evaluation' });
    const ex = JSON.parse(texte).exercice;
    const docs = ex.parametres.facturation.module.documents;
    expect(docs.map((d: { attendu: DocumentVente }) => [d.attendu.numero, d.attendu.client, d.attendu.lignes.length])).toEqual([['4108', '', 0], ['4109', '', 0]]);
    expect(docs[0].sources.length).toBe(2); // les pièces restent : ce sont les données de l'exercice
    // En entraînement, rien n'est retiré.
    expect(JSON.parse(exporterExercice(facturationAnimalerie)).exercice.parametres.facturation.module.documents[0].attendu.client).toBe('C-021');
  });
});

describe('débiteurs : contrôle des encaissements et rappels (d’après ec8c57)', async () => {
  const { debiteursAnimalerie } = await import('../src/data/exercices-facturation-module');
  const { situationDebiteur, calculRappel, champsDebiteurs } = await import('../src/engine/documents-vente');
  const { noterFacturation } = await import('../src/engine/facturation');
  const mod = debiteursAnimalerie.parametres.facturation!.module!;
  const c = mod.debiteurs!;
  const f = (n: string) => c.factures.find((x) => x.numero === n)!;

  it('les six situations au 30.06.2026', () => {
    expect(['4101', '4102', '4103', '4104', '4105', '4106'].map((n) => { const s = situationDebiteur(mod.fichiers, c, f(n)); return [n, s.situation, s.reste]; })).toEqual([
      ['4101', 'payee', 0],
      ['4102', 'escompte-hors-delai', chf(25)],
      ['4103', 'echue', chf(668)],
      ['4104', 'payee', 0],
      ['4105', 'escompte-justifie', 0],
      ['4106', 'partiel', chf(180)],
    ]);
  });

  it('rappel : solde + frais TVA comprise, nouveau délai de 10 jours', () => {
    expect(calculRappel(mod.fichiers, c, f('4103'))).toEqual({ jusquau: '2026-07-10', montant: chf(688), fraisTva: chf(1.5) });
  });

  it('une copie juste reçoit tous les points ; un rappel inutile coûte un champ', () => {
    const controle: Record<string, string> = {
      'c:k1': '4104', 'c:k2': '4101', 'c:k3': '4105', 'c:k4': '4104', 'c:k5': '4102', 'c:k6': 'aucune', 'c:k7': '4106',
      's:4101': 'payee', 'r:4101': '0', 's:4102': 'escompte-hors-delai', 'r:4102': '25.00', 's:4103': 'echue', 'r:4103': '668.00',
      's:4104': 'payee', 'r:4104': '0', 's:4105': 'escompte-justifie', 'r:4105': '0', 's:4106': 'partiel', 'r:4106': '180.00',
      'rp:4103': '1', 'rpj:4103': '10.07.2026', 'rpm:4103': '688.00',
    };
    const r = noterFacturation(debiteursAnimalerie.parametres.facturation!, { factures: {}, paiements: {}, controle });
    expect(r.map((x) => [x.cle, x.justes, x.total])).toEqual([['Contrôle des débiteurs', 22, 22]]);
    const champs = champsDebiteurs(mod.fichiers, c, { ...controle, 'rp:4106': '1' });
    expect(champs.find((x) => x.cle === 'rp:4106')?.attendu).toBe('');
  });

  it('évaluation : rattachements et rappels attendus retirés du fichier de l’élève', async () => {
    const { exporterExercice } = await import('../src/io/fichiers');
    const d = JSON.parse(exporterExercice({ ...debiteursAnimalerie, mode: 'evaluation' })).exercice.parametres.facturation.module.debiteurs;
    expect(d.credits.every((x: { facture: string }) => x.facture === '')).toBe(true);
    expect(d.rappels).toEqual([]);
  });
});

describe('débiteurs : cas limites (relecture du 30.11.2026)', async () => {
  const { situationDebiteur } = await import('../src/engine/documents-vente');
  const base = {
    date: '2026-06-30', factures: [], rappels: [], fraisRappel: chf(20), delaiRappel: 10,
  };
  const fa = (numero: string, date: string, conditions: string, total = chf(1000)) => ({ numero, client: 'C-014', date, total, conditions });

  it('pas encore échue, et échéance le jour du contrôle : pas échue', () => {
    const c = { ...base, credits: [] };
    expect(situationDebiteur(fichiers, c, fa('1', '2026-06-20', '30N')).situation).toBe('pas-echue');
    expect(situationDebiteur(fichiers, c, fa('2', '2026-05-31', '30N')).situation).toBe('pas-echue'); // échoit le 30.06
    expect(situationDebiteur(fichiers, c, fa('3', '2026-05-30', '30N')).situation).toBe('echue');
  });

  it('escompte payé en deux fois : la date du dernier encaissement compte', () => {
    const credits = [
      { id: 'a', date: '2026-06-03', donneur: 'x', montant: chf(500), facture: '4' },
      { id: 'b', date: '2026-06-09', donneur: 'x', montant: chf(480), facture: '4' },
    ];
    expect(situationDebiteur(fichiers, { ...base, credits }, fa('4', '2026-06-01', '30-2-10'))).toEqual({ situation: 'escompte-justifie', reste: 0 });
    const tard = [credits[0]!, { ...credits[1]!, date: '2026-06-15' }];
    expect(situationDebiteur(fichiers, { ...base, credits: tard }, fa('4', '2026-06-01', '30-2-10'))).toEqual({ situation: 'escompte-hors-delai', reste: chf(20) });
  });

  it('paiement supérieur au montant dû : payée, reste nul', () => {
    const credits = [{ id: 'a', date: '2026-06-10', donneur: 'x', montant: chf(1050), facture: '5' }];
    expect(situationDebiteur(fichiers, { ...base, credits }, fa('5', '2026-06-01', '30N'))).toEqual({ situation: 'payee', reste: 0 });
  });
});

describe('créanciers : factures des fournisseurs (d’après ec8c58)', async () => {
  const { fournisseursAnimalerie } = await import('../src/data/exercices-facturation-module');
  const { calculCreancier, situationCreancier } = await import('../src/engine/documents-vente');
  const { noterFacturation } = await import('../src/engine/facturation');
  const c = fournisseursAnimalerie.parametres.facturation!.module!.creanciers!;
  const fa = (n: string) => c.factures.find((x) => x.numero === n)!;

  it('facture conforme payée après le délai d’escompte', () => {
    const k = calculCreancier(fa('TP-8811'));
    expect([k.facture, k.du, k.escompteJusquau, k.escompteDeduit, k.montant]).toEqual([chf(778.3), chf(778.3), '2026-07-22', false, chf(778.3)]);
  });

  it('livraison en partie défectueuse, payée dans le délai d’escompte (dès la livraison)', () => {
    const k = calculCreancier(fa('TP-8845'));
    expect([k.facture, k.ecart, k.du, k.escompteJusquau, k.escompteDeduit, k.montant]).toEqual([chf(291.85), chf(19.45), chf(272.4), '2026-08-17', true, chf(264.25)]);
  });

  it('note de crédit déduite avant l’escompte, compté dès la note de crédit ; ouverte et échue au 31.12', () => {
    const k = calculCreancier(fa('TP-8870'));
    expect([k.facture, k.du, k.escompteJusquau, k.echeance]).toEqual([chf(1037.75), chf(843.15), '2026-09-08', '2026-11-23']);
    expect(situationCreancier(c, fa('TP-8870'))).toEqual({ situation: 'echue', reste: chf(843.15) });
    expect(situationCreancier(c, fa('TP-8811')).situation).toBe('payee');
  });

  it('une copie juste reçoit tous les points', () => {
    const paiements = {
      'TP-8811': { du: '778.30', escompteJusquau: '22.07.2026', escompte: 'non', montant: '778.30' },
      'TP-8845': { du: '272.40', escompteJusquau: '17.08.2026', escompte: 'oui', montant: '264.25' },
      'TP-8870': { du: '843.15', escompteJusquau: '08.09.2026' },
      ouvertes: { 's:TP-8811': 'payee', 'r:TP-8811': '0', 's:TP-8845': 'payee', 'r:TP-8845': '0', 's:TP-8870': 'echue', 'r:TP-8870': '843.15' },
    };
    const r = noterFacturation(fournisseursAnimalerie.parametres.facturation!, { factures: {}, paiements, controle: {} });
    expect(r.every((x) => x.justes === x.total)).toBe(true);
    expect(r.map((x) => x.cle)).toEqual(['Facture fournisseur TP-8811', 'Facture fournisseur TP-8845', 'Facture fournisseur TP-8870', 'Factures fournisseurs ouvertes']);
  });
});

describe('créanciers : cas limites (relecture du 30.11.2026)', async () => {
  const { calculCreancier, situationCreancier, champsCreancier } = await import('../src/engine/documents-vente');
  const base = {
    numero: 'X', fournisseur: 'F', date: '2026-06-01', dateLivraison: '2026-06-03', tauxTva: 81, delaiNet: 30,
    lignes: [{ designation: 'a', commande: 10, livre: 10, facture: 10, prix: chf(10) }],
  };
  const c = (date: string) => ({ date, fournisseurs: [], factures: [] });

  it('paiement le dernier jour de l’escompte : escompte déduit', () => {
    const k = calculCreancier({ ...base, escompte: { taux: 20, jours: 10, depart: 'facture' }, paiement: '2026-06-11' });
    expect([k.escompteJusquau, k.escompteDeduit]).toEqual(['2026-06-11', true]);
  });

  it('facture sans escompte : pas de date d’escompte, « non » attendu', () => {
    const fa = { ...base, paiement: '2026-06-05' };
    expect(calculCreancier(fa).escompteJusquau).toBeNull();
    expect(champsCreancier(fa).map((x) => [x.cle, x.attendu])).toEqual([['du', chf(108.1)], ['escompte', 'non'], ['montant', chf(108.1)]]);
  });

  it('escompte dès la note de crédit, sans note de crédit : aucun délai d’escompte', () => {
    const k = calculCreancier({ ...base, escompte: { taux: 20, jours: 10, depart: 'noteCredit' }, paiement: '2026-06-02' });
    expect([k.escompteJusquau, k.escompteDeduit]).toEqual([null, false]);
  });

  it('situation : le jour de l’échéance, ouverte ; payée après la date du contrôle, encore ouverte', () => {
    expect(situationCreancier(c('2026-07-01'), base).situation).toBe('ouverte'); // échéance le 01.07
    expect(situationCreancier(c('2026-07-02'), base).situation).toBe('echue');
    expect(situationCreancier(c('2026-06-20'), { ...base, paiement: '2026-06-25' }).situation).toBe('ouverte');
  });
});

describe('stock (d’après ec8c56)', async () => {
  const { stockAnimalerie } = await import('../src/data/exercices-facturation-module');
  const { calculStock } = await import('../src/engine/documents-vente');
  const { noterFacturation } = await import('../src/engine/facturation');
  const mod = stockAnimalerie.parametres.facturation!.module!;

  it('stock final, valeur au prix d’achat et articles à recommander au 31.07', () => {
    expect(calculStock(mod.fichiers, mod.stock!).map((l) => [l.code, l.final, l.valeur, l.aCommander])).toEqual([
      ['A-110', 55, chf(506), false],
      ['A-204', 6, chf(204), false],
      ['A-315', 3, chf(144), true],
      ['A-402', 4, chf(88), true],
      ['A-501', 2, chf(164), false], // égal au minimum : pas encore à recommander
    ]);
  });

  it('une copie juste reçoit tous les points', () => {
    const s: Record<string, string> = { total: '1106.00' };
    for (const [c, st, va, cmd] of [['A-110', '55', '506', 'non'], ['A-204', '6', '204', 'non'], ['A-315', '3', '144', 'oui'], ['A-402', '4', '88', 'oui'], ['A-501', '2', '164', 'non']]) {
      s[`st:${c}`] = st!; s[`va:${c}`] = va!; s[`cmd:${c}`] = cmd!;
    }
    const r = noterFacturation(stockAnimalerie.parametres.facturation!, { factures: {}, paiements: {}, controle: {}, stock: s });
    expect(r.map((x) => [x.cle, x.justes, x.total])).toEqual([['État du stock', 16, 16]]);
  });
});

describe('situation complète (d’après ec8c60)', async () => {
  const { situationAnimalerie } = await import('../src/data/exercices-facturation-module');
  const { calculCreancier, calculRappel, situationDebiteur } = await import('../src/engine/documents-vente');
  const { noterFacturation } = await import('../src/engine/facturation');
  const mod = situationAnimalerie.parametres.facturation!.module!;

  it('facture en prix TVA comprise et note de crédit', () => {
    const [fac, nc] = mod.documents.map((d) => calculDocument(mod.fichiers, d.attendu));
    if (!fac?.ok || !nc?.ok) throw new Error();
    expect([fac.valeur.ttc, fac.valeur.tva, fac.valeur.ht, fac.valeur.aPayerAvecEscompte]).toEqual([chf(338.05), chf(25.35), chf(312.7), chf(331.3)]);
    expect([nc.valeur.ttc, nc.valeur.tva, nc.valeur.ht]).toEqual([chf(39.8), chf(3), chf(36.8)]);
  });

  it('débiteurs, rappel et fournisseur', () => {
    const c = mod.debiteurs!;
    expect(c.factures.map((x) => situationDebiteur(mod.fichiers, c, x).situation)).toEqual(['echue', 'escompte-justifie', 'payee', 'pas-echue']);
    expect(calculRappel(mod.fichiers, c, c.factures[0]!)).toMatchObject({ jusquau: '2026-09-25', montant: chf(660) });
    const k = calculCreancier(mod.creanciers!.factures[0]!);
    expect([k.facture, k.du, k.escompteJusquau, k.escompteDeduit, k.montant]).toEqual([chf(972.9), chf(908.05), '2026-09-20', true, chf(889.9)]);
  });

  it('une copie juste reçoit tous les points dans chaque partie', () => {
    const fiche = {
      pieces: { 'a:1': 'facturer', 'a:2': 'note-credit', 'a:3': 'rapprocher', 'a:4': 'rappel', 'a:5': 'controler-payer', 'a:6': 'information', 'p:5': '1', 'p:1': '2', 'p:3': '3', 'p:2': '4', 'p:4': '5', 'p:6': '6' },
      factures: {
        '4120': { client: 'C-014', conditions: '30-2-10', a0: 'A-204', q0: '3', l0: '210.45', a1: 'A-403', q1: '2', l1: '127.60', positions: '338.05', ht: '312.70', 'tva:81': '25.35', ttc: '338.05', echeance: '15.10.2026', escompteJusquau: '25.09.2026', avecEscompte: '331.30' },
        '4121': { client: 'C-033', a0: 'A-110', q0: '2', l0: '39.80', positions: '39.80', ht: '36.80', 'tva:81': '3.00', ttc: '39.80' },
      },
      controle: {
        'c:k1': '4112', 'c:k2': '4114', 'c:k3': 'aucune',
        's:4110': 'echue', 'r:4110': '640', 's:4112': 'escompte-justifie', 'r:4112': '0', 's:4114': 'payee', 'r:4114': '0', 's:4115': 'pas-echue', 'r:4115': '262.60',
        'rp:4110': '1', 'rpj:4110': '25.09.2026', 'rpm:4110': '660.00',
      },
      paiements: {
        'TP-9020': { du: '908.05', escompteJusquau: '20.09.2026', escompte: 'oui', montant: '889.90' },
        ouvertes: { 's:TP-9020': 'payee', 'r:TP-9020': '0' },
      },
    };
    const r = noterFacturation(situationAnimalerie.parametres.facturation!, fiche);
    expect(r.filter((x) => x.justes !== x.total).map((x) => x.cle)).toEqual([]);
    expect(r.map((x) => x.cle)).toEqual(['Facture 4120', 'Facture 4121', 'Facture fournisseur TP-9020', 'Factures fournisseurs ouvertes', 'Pièces à traiter', 'Contrôle des débiteurs']);
  });

  it('urgences : chaque pièce urgente passe avant les pièces non urgentes ; l’information ne compte pas', async () => {
    const { saisiePieces } = await import('../src/engine/documents-vente');
    const p = mod.pieces!;
    expect(saisiePieces(p, { 'p:1': '1', 'p:5': '2', 'p:2': '3', 'p:3': '4', 'p:4': '5', 'p:6': '0' })).toMatchObject({ 'u:1': '1', 'u:5': '1' });
    expect(saisiePieces(p, { 'p:1': '1', 'p:3': '2', 'p:5': '3', 'p:2': '4', 'p:4': '5' })).toMatchObject({ 'u:1': '1', 'u:5': '0' });
    expect(saisiePieces(p, {})['u:1']).toBeUndefined(); // sans priorité saisie : à revoir
    // Décision du 01.12.2026 : une pièce à traiter sans priorité rend l'urgence fausse.
    expect(saisiePieces(p, { 'p:1': '1', 'p:5': '2' })).toMatchObject({ 'u:1': '0', 'u:5': '0' });
  });

  it('évaluation : l’action attendue des pièces est retirée, le type de document gardé', async () => {
    const { exporterExercice } = await import('../src/io/fichiers');
    const m = JSON.parse(exporterExercice({ ...situationAnimalerie, mode: 'evaluation' })).exercice.parametres.facturation.module;
    expect(m.pieces.every((p: { action: string; urgente?: boolean }) => p.action === 'information' && p.urgente === undefined)).toBe(true);
    expect(m.documents[1].attendu).toMatchObject({ type: 'note-credit', client: '', lignes: [] });
  });
});

describe('éditeur : contrôle des données du module (01.12.2026)', async () => {
  const { controlerModuleFacturation } = await import('../src/engine/documents-vente');
  const data = await import('../src/data/exercices-facturation-module');
  const modules = [data.facturationAnimalerie, data.debiteursAnimalerie, data.fournisseursAnimalerie, data.stockAnimalerie, data.situationAnimalerie]
    .map((ex) => ex.parametres.facturation!.module!);

  it('les exercices fournis sont sans erreur', () => {
    for (const m of modules) expect(controlerModuleFacturation(m)).toEqual([]);
  });

  it('numéros vides ou en double, renvois orphelins', () => {
    const m = structuredClone(modules[4]!);
    m.pieces![1]!.numero = m.pieces![0]!.numero;
    m.debiteurs = { date: '2026-09-15', factures: [{ numero: '', client: 'X', date: '2026-09-01', total: 100, conditions: '30N' }], credits: [{ id: 'k1', date: '2026-09-02', donneur: 'A', montant: 100, facture: '9999' }], rappels: [], fraisRappel: 0, delaiRappel: 10 };
    const e = controlerModuleFacturation(m);
    expect(e).toContain(`Pièces à traiter : le numéro ${m.pieces![0]!.numero} figure deux fois.`);
    expect(e).toContain('Débiteurs, factures ouvertes : un numéro est vide.');
    expect(e).toContain('Débiteurs : la facture (sans numéro) cite un client absent du fichier.');
    expect(e).toContain("Débiteurs : l'encaissement 1 cite la facture 9999, absente.");
  });
});
