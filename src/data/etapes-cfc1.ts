// Étapes des exercices de 1ère CFC, dans l'ordre des cours de l'enseignant (manuel CREME, vol. 1, Partie IV) :
// maquette `exercices-1cfc.html`, validée le 01.12.2026. Dans une étape, du plus court au plus complet. Un exercice
// de 1ère CFC sans étape reste dans « Au programme », après l'étape 4 ; « Pour aller plus loin » ne change pas.

export interface EtapeCfc1 {
  titre: string;
  ids: string[];
}

export const ETAPES_CFC1: EtapeCfc1[] = [
  {
    titre: 'Bilan et comptes de bilan',
    ids: [
      'exercice-cfc1-electro-service-morand-bilan',
      'exercice-cfc1-bijouterie-lombard-bilan',
      'exercice-cfc1-droguerie-vernet-comptes-bilan',
      'exercice-cfc1-cordonnerie-baud-comptes-bilan',
      'exercice-cfc1-nettoyages-pittet-comptes-bilan',
      'dossier-cfc1-garage-praille',
      'exercice-cfc1-golay-evenements',
    ],
  },
  {
    titre: 'Charges et produits',
    ids: [
      'exercice-cfc1-epicerie-ferreira-charges-produits',
      'exercice-cfc1-chaussures-rey-charges-produits',
      'dossier-cfc1-mode-marchand',
      'exercice-cfc1-morel-conseils-charges-produits',
    ],
  },
  {
    titre: 'Journal',
    ids: ['exercice-cfc1-couture-nguyen-journal', 'exercice-cfc1-jardins-pasche-journal'],
  },
  {
    titre: 'Cycle complet et bouclement',
    ids: [
      'exercice-cfc1-cabinet-keller-balance',
      'exercice-cfc1-fiduciaire-ramseyer-cycle',
      'dossier-cfc1-traductions-polyglotte',
      'dossier-cfc1-saveurs-de-carouge',
      'prop-cfc1-atelier-lumen',
      'prop-cfc1-bouquinerie-du-bourg',
      'demo-cfc1-cycles-du-leman',
      'exercice-cfc1-physiotherapie-aubert-cycle',
    ],
  },
];

/** Numéro de l'étape (1 à 4) d'un exercice de 1ère CFC, 0 s'il n'en a pas. */
export function etapeCfc1(id: string): number {
  return ETAPES_CFC1.findIndex((e) => e.ids.includes(id)) + 1;
}

/** Rang de l'exercice dans son étape (ordre d'affichage). */
export function rangDansEtape(id: string): number {
  for (const e of ETAPES_CFC1) {
    const i = e.ids.indexOf(id);
    if (i >= 0) return i;
  }
  return Number.MAX_SAFE_INTEGER;
}
