import { describe, expect, it } from 'vitest';
import { exercicesCfc1 } from '../src/data/exercices-cfc1';
import type { Dossier } from '../src/engine/dossier';
import { controlerExercice, creerDossier, fonctionsExercice, parcoursDe, type Exercice } from '../src/engine/exercice';
import { bilanOuverture } from '../src/engine/fiches-cfc';
import { ajouterEcriture } from '../src/engine/journal';
import { balance, soldeDe } from '../src/engine/ledger';
import { compteDeResultat } from '../src/engine/statements';
import { chf, plan } from './fixtures';
import { varianteSure } from '../src/engine/variante';
import { dossierModeMarchand } from '../src/data/dossiers/cfc1-cours';
import { boucler } from '../src/engine/closing';
import { comptesDisponibles } from '../src/engine/dossier';
import { diagnostiquer } from '../src/engine/correction';
import { diagnostiquerBouclement, PIECE_BOUCLEMENT } from '../src/engine/correction-bouclement';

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

/** Capital calculé à la main (fiche « Bilan d'ouverture ») et soldes de fin de trimestre (soldes positifs = débiteurs). */
const attendus: Record<string, { capital: number; resultat?: number; soldes?: Record<string, number> }> = {
  // 8'500 + 31'400 + 46'000 + 12'800 + 28'000 + 14'600 + 480'000 = 621'300 ; dettes 23'700 + 9'600 + 290'000 = 323'300.
  'exercice-cfc1-electro-service-morand-bilan': { capital: 298000 },
  // 6'000 + 18'000 + 27'500 + 84'000 + 150'000 + 12'500 = 298'000 ; dettes 64'000 + 38'000 + 60'000 = 162'000.
  'exercice-cfc1-bijouterie-lombard-bilan': { capital: 136000 },
  // Actifs 49'500 − dettes 11'500 ; fin : total du bilan 64'700.
  'exercice-cfc1-nettoyages-pittet-comptes-bilan': {
    capital: 38000,
    soldes: { '1000': 1450, '1010': 8150, '1100': 2350, '1500': 9150, '1510': 5600, '1530': 38000, '2010': -21900, '2100': -4800 },
  },
  // Actifs 89'350 − dettes 41'450 ; fin : total du bilan 85'020.
  'exercice-cfc1-droguerie-vernet-comptes-bilan': {
    capital: 47900,
    soldes: { '1000': 1920, '1010': 4100, '1020': 15400, '1100': 2600, '1510': 38400, '2000': -6850, '2010': -5270, '2400': -25000 },
  },
  // Actifs 26'800 − dettes 2'100 ; fin : total du bilan 35'180, capital 25'700 après l'apport.
  'exercice-cfc1-cordonnerie-baud-comptes-bilan': {
    capital: 24700,
    soldes: { '1000': 1550, '1010': 14600, '1100': 1700, '1500': 10950, '1510': 2980, '2010': -9480, '2800': -25700 },
  },
  // Lot B. Ventes 36'250 − achats 22'400 − téléphone 168 − assurance 940 − loyer 1'800.
  'exercice-cfc1-epicerie-ferreira-charges-produits': {
    capital: 43600,
    resultat: 10942,
    soldes: { '1000': 34500, '1010': 4400, '1100': 4650, '1510': 18350, '1530': 18500, '2000': -30700, '2010': -22658, '2850': 500 },
  },
  // Ventes 16'380 − (places de parc 360 + assurance 1'150 + décoration 240 + chauffage 420 + salaire 4'800).
  'exercice-cfc1-chaussures-rey-charges-produits': {
    capital: 87500,
    resultat: 9410,
    soldes: { '1000': 17140, '1010': 5750, '1020': 13050, '1100': 2330, '1510': 31850, '1520': 1900, '2010': -10710 },
  },
  // Honoraires 168'000 + intérêts 85 − (salaires 78'000 + loyers 31'200 + administration 7'800 + intérêts 720
  // + autres charges 8'600 + carburant 2'700 + amortissements 7'160).
  'exercice-cfc1-morel-conseils-charges-produits': {
    capital: 60220,
    resultat: 31905,
    soldes: { '1000': 1500, '1010': 15700, '1020': 71085, '1510': 1440, '1521': 2400, '1530': 18000, '2010': 0 },
  },
  // Lot C. Ventes 4'350 − logiciel 290 ; journal seul.
  'exercice-cfc1-jardins-pasche-journal': {
    capital: 113100,
    resultat: 4060,
    soldes: { '1000': 8605, '1010': 8690, '1020': 173470, '1100': 2740, '1530': 26000, '1600': 0, '2000': -2135, '2010': -2190, '2800': -203100 },
  },
  // Que des comptes de bilan ; journal seul.
  'exercice-cfc1-couture-nguyen-journal': {
    capital: 169600,
    resultat: 0,
    soldes: { '1000': 3450, '1010': 4350, '1020': 22380, '1100': 2450, '1500': 20120, '1521': 780, '1530': 32000, '1600': 280000, '2000': -1150, '2010': -1980, '2401': -200000 },
  },
  // Honoraires 18'650 − (loyer 2'480 + fournitures 210 + garage 680 + assurance 1'140 + salaire 4'100 + amortissements 6'300).
  'exercice-cfc1-fiduciaire-ramseyer-cycle': {
    capital: 47930,
    resultat: 3740,
    soldes: { '1000': 1240, '1010': 1300, '1020': 4420, '1100': 18850, '1510': 9550, '1530': 17600, '2010': -3390, '2850': 3900 },
  },
  // Honoraires 286'400 − rabais 540 + intérêts 65 − (charges 8'400 + voiture 1'620 + loyers 38'400 + salaires 142'600
  // + amortissements 17'700 + fournitures 560).
  'exercice-cfc1-physiotherapie-aubert-cycle': {
    capital: 103300,
    resultat: 76645,
    soldes: { '1000': 7020, '1010': 20300, '1020': 44865, '1100': 41760, '1510': 137600, '1530': 10500, '2010': -3300, '2400': -110000, '2850': 31200 },
  },
  // Pièces automatiques R1 à R10 comprises : honoraires 412'000 − rabais 1'800 + intérêts 60 − (salaires 71'500
  // + loyers 48'000 + autres charges 38'600 + fournitures 2'400 + assurance 1'250 + amortissement 9'600).
  'exercice-cfc1-cabinet-keller-balance': {
    capital: 143300,
    resultat: 238910,
    soldes: { '1000': 9800, '1020': 133660, '1100': 18700, '1510': 86400, '2010': -9350, '2850': 135000 },
  },
  // Lot D. Honoraires 8'500 + ventes 1'360 + loyers 7'350 − (fournitures 180 + essence 240 + service 520 + matériaux 4'600).
  'exercice-cfc1-architecture-dumont-plus-loin': {
    capital: 362100,
    resultat: 11670,
    soldes: { '1000': 9760, '1010': 41450, '1020': 27760, '1100': 10960, '1510': 24240, '1530': 49450, '1600': 456000, '2000': -13200, '2010': -8050, '2401': -234000 },
  },
  // Dossier : ventes 3'000 + 3'000 + 500 + 9'680 − (achats 5'900 + électricité 380 + vitrine 1'200 + assurance 860
  // + loyers 4'800 + téléphone 129).
  'dossier-cfc1-mode-marchand': {
    capital: 53200,
    resultat: 2911,
    soldes: { '1000': 12180, '1020': 3800, '1100': 9200, '2000': -6500, '2010': -2569 },
  },
};

const tous = [...exercicesCfc1, dossierModeMarchand];

describe('exercices de 1ère CFC, lots A à D', () => {
  it.each(tous.map((e) => [e.id, e] as const))('%s : énoncé valide, parcours 1ère CFC', (id, ex) => {
    expect(controlerExercice(ex, plan).erreurs ?? []).toEqual([]);
    expect(parcoursDe(ex)).toBe('cfc1');
    expect(ex.situation).toContain(ex.raisonSociale);
    // Fiche « Bilan d'ouverture » : lot A seulement.
    expect(fonctionsExercice(ex).has('bilanOuverture'), id).toBe(!!attendus[id] && attendus[id]!.resultat === undefined);
    expect(ex.corrige).toHaveLength(ex.operations.length);
  });

  it.each(tous.map((e) => [e.id, e] as const))('%s : capital, résultat et soldes du corrigé', (id, ex) => {
    const a = attendus[id]!;
    const b = bilanOuverture(ex.ouvertureActif, ex.ouverturePassif);
    expect(b.fortuneNette).toBe(chf(a.capital));
    expect(ex.ouverturePassif['2800']).toBe(chf(a.capital));
    const d = dossierCorrige(ex);
    expect(balance(d).equilibree).toBe(true);
    // Lot A : que des comptes de bilan, aucun résultat.
    expect(compteDeResultat(d).resultat).toBe(chf(a.resultat ?? 0));
    if (ex.parametres.corrigerBouclement) expect(boucler(d).ok).toBe(true);
    for (const [n, v] of Object.entries(a.soldes ?? {})) expect(soldeDe(d, n), `${id}, compte ${n}`).toBe(chf(v));
  });

  it('bilan seul : aucune opération, la fiche suffit', () => {
    const seuls = exercicesCfc1.filter((e) => e.operations.length === 0);
    expect(seuls.map((e) => e.id)).toEqual(['exercice-cfc1-electro-service-morand-bilan', 'exercice-cfc1-bijouterie-lombard-bilan']);
    // Sans fiche, un exercice sans opération reste refusé.
    const sansFiche = { ...seuls[0]!, parametres: { ...seuls[0]!.parametres, ficheBilanOuverture: false } };
    expect(controlerExercice(sansFiche, plan).erreurs).toContain("Ajoutez au moins une opération à l'énoncé.");
    // Rien à noter au journal : pas de variante d'évaluation (relecture du 01.12.2026).
    const v = varianteSure(seuls[0]!, 2, 'v');
    expect(v.ok).toBe(false);
  });

  it('caisse enregistreuse 1520, 1521 ou 1510, décoration en charge ou au bilan (décisions du 01.12.2026)', () => {
    const rey = exercicesCfc1.find((e) => e.id === 'exercice-cfc1-chaussures-rey-charges-produits')!;
    const op4 = rey.corrige!.find((c) => c.piece === '4')!;
    const debits = (l: typeof op4.lignes) => l.filter((x) => x.debit).map((x) => x.debit).join('+');
    expect(debits(op4.lignes)).toBe('1520+6600');
    // 1510 + 1510 : la caisse et la décoration au mobilier, regroupées par la correction en une ligne de 2'140.00.
    expect(op4.variantes!.map(debits).sort()).toEqual(['1510+1510', '1510+6600', '1510+6700', '1520+1510', '1520+6700', '1521+1510', '1521+6600', '1521+6700']);
  });

  it.each(tous.map((e) => [e.id, e] as const))('%s : chaque variante est équilibrée, disponible et jugée juste', (id, ex) => {
    const dispo = new Set(comptesDisponibles(creerDossier(ex, plan)).map((c) => c.numero));
    for (const c of ex.corrige ?? []) {
      for (const v of c.variantes ?? []) {
        const debit = v.reduce((t, l) => t + (l.debit ? l.montant : 0), 0);
        const credit = v.reduce((t, l) => t + (l.credit ? l.montant : 0), 0);
        expect(debit, `${id}, pièce ${c.piece}`).toBe(credit);
        for (const l of v) for (const n of [l.debit, l.credit]) if (n) expect(dispo.has(n), `${id}, pièce ${c.piece} : ${n}`).toBe(true);
        const ecriture = { id: 'v', date: ex.debut, piece: c.piece, libelle: 'variante', lignes: v };
        expect(diagnostiquer([ecriture], c), `${id}, pièce ${c.piece}`).toBe('juste');
      }
    }
  });

  it('lot D : pour aller plus loin, 3400 et 7500 ouverts par l’exercice seulement', () => {
    const dumont = exercicesCfc1.find((e) => e.id === 'exercice-cfc1-architecture-dumont-plus-loin')!;
    expect(dumont.plusLoin).toBe(true);
    const sansAjouts = { ...dumont, parametres: { ...dumont.parametres, comptesAjoutes: [] } };
    const dispo = new Set(comptesDisponibles(creerDossier(sansAjouts, plan)).map((c) => c.numero));
    expect(dispo.has('3400')).toBe(false);
    expect(dispo.has('7500')).toBe(false);
  });

  it('prêt d’un proche : 2010 ou 2500 (décision du 01.12.2026)', () => {
    const baud = exercicesCfc1.find((e) => e.id === 'exercice-cfc1-cordonnerie-baud-comptes-bilan')!;
    const op5 = baud.corrige!.find((c) => c.piece === '5')!;
    expect(op5.lignes[0]!.credit).toBe('2010');
    expect(op5.variantes?.[0]?.[0]?.credit).toBe('2500');
    // Apport : 2800, ou 2850 admis.
    expect(baud.corrige!.find((c) => c.piece === '7')!.variantes?.[0]?.[0]?.credit).toBe('2850');
  });
});

describe('bouclement noté de Cordonnerie Baud (01.12.2026)', () => {
  const copie = async (apport: string, bouclement: boolean, inutile: boolean) => {
    const { corrigerCopie } = await import('../src/engine/notation');
    const baud = { ...exercicesCfc1.find((e) => e.id === 'exercice-cfc1-cordonnerie-baud-comptes-bilan')!, mode: 'evaluation' as const };
    let d = creerDossier(baud, plan);
    const ajout = (piece: string, date: string, lignes: { debit: string | null; credit: string | null; montant: number }[]) => {
      const r = ajouterEcriture(d, { id: `E${d.ecritures.length + 1}`, date, piece, libelle: 'x', lignes });
      if (!r.ok) throw new Error(r.erreurs.join());
      d = r.valeur;
    };
    for (const c of baud.corrige!) ajout(c.piece, baud.operations.find((o) => o.numero === c.piece)!.date, c.piece === '7' ? [{ debit: '1000', credit: apport, montant: chf(1000) }] : c.lignes);
    if (bouclement) ajout('B2', '2026-12-31', [{ debit: '2850', credit: '2800', montant: chf(1000) }]);
    if (inutile) ajout('B2', '2026-12-31', [{ debit: '2850', credit: '2800', montant: chf(1000) }]);
    return corrigerCopie(baud, d);
  };
  it('apport en 2800 sans bouclement, ou en 2850 avec le virement au capital : tous les points', async () => {
    const a = await copie('2800', false, false);
    expect(a.points).toBe(a.max);
    const b = await copie('2850', true, false);
    expect(b.points).toBe(b.max);
  });
  it('un virement inutile au capital est faux, à la note comme en entraînement', async () => {
    const r = await copie('2800', false, true);
    expect(r.points).toBeLessThan(r.max);
    expect(r.operations.find((o) => o.piece === PIECE_BOUCLEMENT)?.diagnostic).toBe('inutile');
    const baud = exercicesCfc1.find((e) => e.id === 'exercice-cfc1-cordonnerie-baud-comptes-bilan')!;
    let d = creerDossier(baud, plan);
    const r2 = ajouterEcriture(d, { id: 'B', date: '2026-12-31', piece: 'B2', libelle: 'x', lignes: [{ debit: '2850', credit: '2800', montant: chf(1000) }] });
    if (r2.ok) d = r2.valeur;
    expect(diagnostiquerBouclement(d, baud)).toBe('inutile');
    expect(diagnostiquerBouclement(creerDossier(baud, plan), baud)).toBeNull();
  });
});
