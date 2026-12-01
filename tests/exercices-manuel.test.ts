import { describe, expect, it } from 'vitest';
import { exercicesManuel, manuelCaveEauxVives, manuelGolay } from '../src/data/exercices-manuel';
import { boucler } from '../src/engine/closing';
import type { Dossier } from '../src/engine/dossier';
import { controlerExercice, creerDossier, type Exercice } from '../src/engine/exercice';
import { bilanOuverture, echelle, margeBrute } from '../src/engine/fiches-cfc';
import { ajouterEcriture } from '../src/engine/journal';
import { balance, soldeDe } from '../src/engine/ledger';
import { bilan, compteDeResultat } from '../src/engine/statements';
import { chf, plan } from './fixtures';

function dossierCorrige(ex: Exercice): Dossier {
  let d = creerDossier(ex, plan);
  ex.corrige!.forEach((c, i) => {
    const op = ex.operations.find((o) => o.numero === c.piece)!;
    const r = ajouterEcriture(d, { id: `E${i + 1}`, date: op.date, piece: c.piece, libelle: op.texte.slice(0, 60), lignes: c.lignes });
    if (!r.ok) throw new Error(`${ex.id}, pièce ${c.piece} : ${r.erreurs.join(' / ')}`);
    d = r.valeur;
  });
  return d;
}

/** Résultat attendu (calculé à la main) et soldes de contrôle. */
const attendus: Record<string, { resultat: number; soldes: Record<string, number> }> = {
  'exercice-cfc1-golay-evenements': {
    resultat: 0,
    soldes: { '1020': 4880, '1010': 8065, '1000': 1000, '1100': 0, '1510': 67350, '1530': 68800, '2010': -22825 },
  },
  // Ventes 40'260.00 − déductions 849.60 − frais de ventes 280.00 + prélèvement 420.00 ; achats nets 30'000.00 − 852.00
  // + frais 610.00 − variation de stock 3'000.00 ; loyer 3'100.00.
  'exercice-cfc1-cave-eaux-vives': {
    resultat: 9692.4,
    soldes: { '1020': 43542.4, '1000': 7750, '1100': 6460, '2000': -18980, '1200': 29000 },
  },
  // Ventes 74'600.00 − achats nets 37'400.00 − autres charges 930.00 ; comptes de TVA soldés par le décompte.
  'exercice-cfc2-maison-vuilleumier-tva': {
    resultat: 36270,
    soldes: {
      '1000': 25687, '1010': 15019.4, '1020': 20438.6, '1100': 17100, '2000': -17810,
      '1170': 0, '1171': 0, '2200': 0, '2205': 0, '2850': 15835,
    },
  },
  // Ventes 39'200.00 − pertes nettes 35'357.50 + produits exceptionnels 14'000.00.
  'exercice-cfc3-materiaux-jaquier-creances': {
    resultat: 17842.5,
    soldes: { '1000': 7500, '1010': 21780, '1020': 75500, '1100': 23750, '1108': 21000, '1109': -1187.5, '2000': -14800 },
  },
  // Amortissements 63'749.00 (perte, aucune autre opération de résultat).
  'exercice-cfc3-imprimerie-delices-amortissements': {
    resultat: -63749,
    soldes: { '1500': 212000, '1509': -96500, '1549': -10800, '1510': 18250, '1521': 7200, '1530': 1, '1020': 33000 },
  },
  // Charges de l'exercice : assurances 3'700, réparations 4'200 + 7'500, salaires 36'000, intérêt 2'400.
  'exercice-cfc3-transports-monnier-transitoires': {
    resultat: -53800,
    soldes: { '1300': 21380, '2300': -50100, '1020': 104920, '6000': 0, '6500': 0, '6300': 3700 },
  },
  // Produits financiers 840 − 210 + 520 = 1'150 ; charges : maintenance 12'000, loyer 2'400, publicité 2'500,
  // téléphone 180, variation de stock 15'000, intérêt hypothécaire − 4'500 + 9'000 + 4'500 = 9'000 ; total 41'080.
  // Fleuriste Bovard (01.12.2026) : produits 1'200 + 17'000 ; charges 4'800 + 6'000 + 3'250 ; bénéfice 4'150 (extourne d'ouverture).
  'exercice-cfc3-fleuriste-bovard-transitoires': {
    resultat: 4150,
    soldes: { '1300': 15900, '2300': -4550, '1020': 49300, '6300': 4800, '6900': 6000, '6600': 3250, '6100': 0, '6700': 0, '6950': -1200, '7500': -17000 },
  },
  // Torréfaction Ducret (01.12.2026) : produits 18'500 − 3'270 + 480 = 15'710 ; charges 66'750 ; perte 51'040.
  'exercice-cfc3-torrefaction-ducret-journal': {
    resultat: -51040,
    soldes: { '1020': 25010, '1010': 10030, '1530': 31500, '1100': 6100, '1200': 36000, '2000': -8000, '2010': -15000, '2850': -1070, '4209': -1800, '3209': 3270, '6900': 2520, '4280': -8000 },
  },
  'exercice-cfc3-droguerie-mabillard-transitoires': {
    resultat: -39930,
    soldes: { '1300': 18640, '2300': -7390, '1020': 48320, '1200': 49000, '2010': -7000, '6200': 0, '6900': 9000, '6950': -1150 },
  },
  // Produit exceptionnel 1'980 ; Pertes s/créances 5'200 + 5'500 − 5'000 − 8'400 = − 2'700 (un produit net).
  'exercice-cfc3-quincaillerie-dunand-creances': {
    resultat: 4680,
    soldes: { '1100': 107255, '1108': 18000, '1109': -5400, '1020': 66080, '1010': 14945, '3805': -2700 },
  },
  // Ventes 1'200'000 − achats nets 664'000 − salaires 260'000 − assurances 17'000 − autres charges 109'000
  // − amortissements 65'000 + diminution du ducroire 3'000.
  'exercice-cfc4-epicerie-bonvin-cloture': {
    resultat: 88000,
    soldes: { '1020': 169000, '1100': 420000, '1109': -21000, '1200': 186000, '1300': 24000, '1500': 180000, '1600': 495000, '2000': -120000, '2300': -14000 },
  },
  // Produits 8'100 − 106 − 110 + 900 + 1'240 = 10'024 ; charges 4'400 + 280 − 132 − 750 + 6'300 + 8'000 = 18'098.
  'exercice-cfc2-ordinateurs-chevalley-marchandises': {
    resultat: -8074,
    soldes: { '1000': 5910, '1020': 30166, '1100': 8800, '1200': 2350, '1521': 9800, '2000': -3000, '2010': -3200, '2850': 900 },
  },
  // Produits 20'700 − 135 + 640 + 165 = 21'370 ; charges 11'490 − 360 + 90 + 7'500 + 47'800 + 580 = 67'100.
  'exercice-cfc2-maroquinerie-favez-marchandises': {
    resultat: -45730,
    soldes: { '1000': 2910, '1020': 24690, '1100': 46200, '1200': 88500, '1521': 3840, '1530': 20980, '2000': -14490, '2850': 640 },
  },
  // Produits 1'713'100.00 − charges 1'295'275.00.
  'exercice-cfc4-horlogerie-perrin-cloture': {
    resultat: 417825,
    soldes: {
      '1020': 429000, '1010': 8440, '1100': 385000, '1109': -19250, '1200': 396000, '1510': 26400, '1521': 15400,
      '1539': -29700, '1609': -51920, '1300': 1880, '2300': -29085, '2000': -104500, '2850': -34540,
    },
  },
  // Frais de fondation 2'885.50 et d'augmentation 7'200.00 ; 48'000.00 encore à libérer.
  'exercice-mp3-alize-robotique-fondation': {
    resultat: -10085.5,
    soldes: { '1850': 48000, '1860': 0, '1020': 273314.5, '2800': -360000, '2810': -60000, '2900': -30000, '1109': -3200, '1100': 32000 },
  },
  // Produits des titres 4'938.50 − droits de garde 60.00.
  'exercice-mp4-arve-placements-titres': {
    resultat: 4878.5,
    soldes: { '1060': 71000, '1176': 0, '1300': 262.5, '1020': 283616 },
  },
};

describe('exercices construits sur les cas du manuel E&S (CFC) et de F&C (MP)', () => {
  for (const ex of exercicesManuel) {
    describe(ex.titre, () => {
      it("passe le contrôle de l'exercice sans erreur ni avertissement", () => {
        expect(controlerExercice(ex, plan)).toEqual({ erreurs: [], avertissements: [] });
        expect(ex.situation).toContain(ex.raisonSociale);
      });

      it('a un corrigé complet, équilibré pièce par pièce', () => {
        expect(ex.corrige!.map((c) => c.piece)).toEqual(ex.operations.map((o) => o.numero));
        for (const c of ex.corrige!) {
          const debit = c.lignes.filter((l) => l.debit).reduce((t, l) => t + l.montant, 0);
          const credit = c.lignes.filter((l) => l.credit).reduce((t, l) => t + l.montant, 0);
          expect(debit, `pièce ${c.piece}`).toBe(credit);
          for (const l of c.lignes) expect(Number.isInteger(l.montant / 5), `pièce ${c.piece} : arrondi 5 cts`).toBe(true);
        }
      });

      it('le corrigé donne le résultat et les soldes attendus, puis se boucle', () => {
        const d = dossierCorrige(ex);
        const a = attendus[ex.id]!;
        expect(balance(d).equilibree).toBe(true);
        expect(bilan(d).equilibre).toBe(true);
        expect(compteDeResultat(d).resultat).toBe(chf(a.resultat));
        for (const [n, v] of Object.entries(a.soldes)) expect(soldeDe(d, n), `solde ${n}`).toBe(chf(v));
        const b = boucler(d);
        if (!b.ok) throw new Error(b.erreurs.join());
      });
    });
  }

  it("Golay Événements : la fiche « Bilan d'ouverture » donne une fortune nette de 100'110.00", () => {
    const b = bilanOuverture(manuelGolay.ouvertureActif, manuelGolay.ouverturePassif);
    expect(b.totaux.actifsCirculants).toBe(chf(35610));
    expect(b.totaux.actifsImmobilises).toBe(chf(120000));
    expect(b.fortuneNette).toBe(chf(100110));
  });

  it('Cave des Eaux-Vives : marge brute et échelle des prix', () => {
    const r = margeBrute(dossierCorrige(manuelCaveEauxVives));
    expect(r.can).toBe(chf(39550.4));
    expect(r.prama).toBe(chf(29758));
    expect(r.prmv).toBe(chf(26758));
    expect(r.margeBrute).toBe(chf(12792.4));
    const e = echelle(manuelCaveEauxVives.parametres.echellePrix!);
    expect([e.pac, e.pan, e.pra, e.pr, e.pvn, e.pvb].map((c) => c / 100)).toEqual([114, 111.72, 120, 150, 180, 200]);
  });
});

describe('dossiers de pièces construits sur les chapitres 1 et 12', () => {
  it('Garage de la Praille : résultat et soldes de contrôle', async () => {
    const { dossierGarage } = await import('../src/data/dossiers/cfc-manuel');
    const d = dossierCorrige(dossierGarage);
    expect(compteDeResultat(d).resultat).toBe(chf(2100 + 480 - 2900));
    expect(soldeDe(d, '1020')).toBe(chf(28000 - 19950 - 2900 + 2100 + 12000 - 6000));
    expect(soldeDe(d, '1530')).toBe(chf(52000));
    expect(soldeDe(d, '2010')).toBe(chf(-(3200 + 21000 - 1050 - 19950 + 2540 + 36000)));
    expect(boucler(d).ok).toBe(true);
  });

  it('Son & Image Servette : escompte, marge brute et variation de stock', async () => {
    const { dossierSonImage } = await import('../src/data/dossiers/cfc-manuel');
    const d = dossierCorrige(dossierSonImage);
    expect(soldeDe(d, '4209')).toBe(chf(-187.2));
    expect(soldeDe(d, '1200')).toBe(chf(66800));
    const r = margeBrute(d);
    expect(r.can).toBe(chf(8835));
    expect(r.prama).toBe(chf(9592.8));
    expect(r.prmv).toBe(chf(5792.8));
    expect(r.margeBrute).toBe(chf(3042.2));
    expect(boucler(d).ok).toBe(true);
  });
});
