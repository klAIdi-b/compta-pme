// Sommaire de la théorie : identifiant, titre et niveau de chaque chapitre, sans le contenu.
// Chargé avec le journal (lien « Revoir la théorie ») ; le contenu complet (theorie.ts) n'est chargé qu'à l'ouverture
// de la rubrique Théorie. tests/theorie.test.ts vérifie que ce sommaire reste identique aux chapitres.

import type { Niveau } from '../engine/plan';
import type { Parcours } from '../engine/exercice';

export interface EntreeSommaire {
  id: string;
  titre: string;
  niveau: Niveau;
}

export const SOMMAIRE: EntreeSommaire[] = [
  { id: 'cadre-legal', titre: 'Le cadre légal de la comptabilité', niveau: 'CFC1' },
  { id: 'bilan', titre: 'Le bilan', niveau: 'CFC1' },
  { id: 'comptes', titre: 'Les comptes et les règles du débit et du crédit', niveau: 'CFC1' },
  { id: 'journal', titre: 'Le journal et les écritures', niveau: 'CFC1' },
  { id: 'credit', titre: 'Achats et ventes à crédit : créances et dettes', niveau: 'CFC1' },
  { id: 'resultat', titre: 'Charges, produits et compte de résultat', niveau: 'CFC1' },
  { id: 'prive', titre: 'Compte privé et bouclement de la raison individuelle', niveau: 'CFC1' },
  { id: 'marchandises', titre: 'Marchandises : achats, ventes et déductions', niveau: 'CFC1' },
  { id: 'stock', titre: 'Marchandises : stock et marge brute', niveau: 'CFC1' },
  { id: 'prix', titre: 'Échelle des prix et nombre clé', niveau: 'CFC1' },
  { id: 'tva', titre: 'TVA — méthode effective', niveau: 'CFC2' },
  { id: 'amortissements', titre: 'Amortissements', niveau: 'CFC2' },
  { id: 'transitoires', titre: 'Actifs et passifs transitoires', niveau: 'CFC2' },
  { id: 'creances', titre: 'Pertes sur créances, créances douteuses et ducroire', niveau: 'CFC2' },
  { id: 'provisions', titre: 'Provisions', niveau: 'CFC2' },
  { id: 'salaires', titre: 'Salaires et assurances sociales', niveau: 'CFC2' },
  { id: 'facturation', titre: 'Facturation et paiements', niveau: 'CFC2' },
  { id: 'budget', titre: 'Budget et analyse des écarts', niveau: 'CFC2' },
  { id: 'couts', titre: 'Marge contributive et répartition des coûts', niveau: 'CFC2' },
  { id: 'monnaies', titre: 'Monnaies étrangères', niveau: 'MP' },
  { id: 'proprietaire', titre: 'Rémunération du propriétaire', niveau: 'MP' },
  { id: 'societes', titre: 'Sociétés (SA, Sàrl) et répartition du bénéfice', niveau: 'MP' },
  { id: 'titres', titre: 'Titres et produits financiers', niveau: 'MP' },
  { id: 'immeubles', titre: 'Immeubles', niveau: 'MP' },
  { id: 'interets', titre: 'Intérêts, frais bancaires, escomptes et frais d\'achat', niveau: 'MP' },
  { id: 'evaluation', titre: "Principes d'évaluation et réserves latentes", niveau: 'MP' },
  { id: 'resultat-degres', titre: 'Compte de résultat à plusieurs degrés', niveau: 'MP' },
  { id: 'flux', titre: 'Tableau des flux de trésorerie', niveau: 'MP' },
  { id: 'seuil', titre: 'Seuil de rentabilité', niveau: 'MP' },
  { id: 'analytique', titre: 'Comptabilité analytique', niveau: 'MP' },
  { id: 'analyse', titre: 'Analyse du bilan et du compte de résultat', niveau: 'MP' },
];

/** Thèmes reconnus d'après les comptes du corrigé, dans l'ordre de priorité. */
const THEMES: { id: string; comptes: string[] }[] = [
  { id: 'tva', comptes: ['1170', '1171', '2200', '2205'] },
  { id: 'salaires', comptes: ['5200', '5270', '2170', '2171', '2172', '1140'] },
  { id: 'creances', comptes: ['1108', '1109', '3805'] },
  { id: 'transitoires', comptes: ['1300', '2300'] },
  { id: 'amortissements', comptes: ['6800', '1509', '1519', '1529', '1539', '1609', '8510', '8500'] },
  { id: 'titres', comptes: ['1060', '6940', '6952', '1176'] },
  { id: 'immeubles', comptes: ['7500', '7510', '2401'] },
  { id: 'societes', comptes: ['1850', '1860', '2810', '2900', '2950', '2960', '2970', '2230', '6550'] },
  { id: 'provisions', comptes: ['2600', '2640', '2660', '2690'] },
  { id: 'interets', comptes: ['6900', '6950'] },
  // Avis pédagogique, action 4 (29.11.2026) : chapitres de 1ère CFC qui n'étaient jamais proposés.
  // 2850 seul : 2800 est aussi le capital-actions d'une SA, qui relève du chapitre Sociétés.
  { id: 'prive', comptes: ['2850'] },
  { id: 'stock', comptes: ['1200', '4280'] },
  { id: 'marchandises', comptes: ['3200', '3209', '3210', '3720', '4200', '4209', '4270'] },
  { id: 'credit', comptes: ['1100', '2000', '2010'] },
];

/** Charges et produits (classes 3 à 8) : chapitre « Charges, produits et compte de résultat » à défaut d'un thème plus précis. */
const CHARGE_OU_PRODUIT = (c: string) => /^[345678]/.test(c);

/** Règles qui passent avant les thèmes : une opération dont le chapitre ne se lit pas sur un seul compte. */
function chapitreParticulier(presents: Set<string>, niveau: Niveau): string | null {
  // Créance amortie un exercice précédent puis récupérée : 8510 sans immobilisation ni fonds d'amortissements (une
  // vente d'immobilisation, 1020 / 1539 / 1530 / 8510, reste aux amortissements).
  if (presents.has('8510') && ![...presents].some((c) => /^1[4-7]/.test(c))) return 'creances';
  // Escompte ou rabais avec correction de la TVA en maturité : section du chapitre Intérêts, escomptes et frais d'achat.
  if (niveau === 'MP' && ((presents.has('3209') && presents.has('2200')) || (presents.has('4209') && presents.has('1170')))) return 'interets';
  return null;
}

/**
 * Chapitre de théorie à revoir pour une opération, d'après les comptes de son corrigé (règle particulière, puis
 * premier thème reconnu, puis charges et produits). Sert au lien « Revoir la théorie » sous l'indice ; à défaut, le
 * chapitre du journal.
 */
export function chapitrePourComptes(comptes: readonly string[], niveau: Niveau): EntreeSommaire | null {
  const ordre: Niveau[] = ['CFC1', 'CFC2', 'MP'];
  const dispo = SOMMAIRE.filter((c) => ordre.indexOf(c.niveau) <= ordre.indexOf(niveau));
  const presents = new Set(comptes);
  const particulier = chapitreParticulier(presents, niveau);
  if (particulier) {
    const ch = dispo.find((c) => c.id === particulier);
    if (ch) return ch;
  }
  for (const t of THEMES) {
    if (t.comptes.some((c) => presents.has(c))) {
      const ch = dispo.find((c) => c.id === t.id);
      if (ch) return ch;
    }
  }
  if (comptes.some(CHARGE_OU_PRODUIT)) {
    const ch = dispo.find((c) => c.id === 'resultat');
    if (ch) return ch;
  }
  return dispo.find((c) => c.id === 'journal') ?? null;
}

/**
 * Parcours de chaque chapitre depuis l'ORFO 23 (maquette `parcours-orfo23.html`, validée le 29.11.2026). Le niveau
 * (`Chapitre.niveau`) règle toujours l'affichage ; le parcours range le sommaire. Facturation et budget : 2ème CFC
 * (c5.ep1d, c5.ep3a, c5.ep5a) ; amortissements, transitoires et créances (CREME, vol. 3, ch. 23) ; TVA, salaires et coûts : option Finances (c6).
 */
// CREME, vol. 3 (2e année), ch. 23 : transitoires, provisions et ducroire, amortissements (décision du 29.11.2026).
const PARCOURS_CFC2: Record<string, Parcours> = {
  // Ouvert dès la 1ère CFC, au programme de 2ème CFC (CREME, vol. 3, ch. 22) : chapitre séparé le 25.12.2026.
  stock: 'cfc2',
  facturation: 'cfc2',
  budget: 'cfc2',
  amortissements: 'cfc2',
  transitoires: 'cfc2',
  creances: 'cfc2',
  provisions: 'cfc2', // CREME, vol. 3 (décision de l'enseignant du 30.11.2026)
};
export function parcoursChapitre(c: Pick<EntreeSommaire, 'id' | 'niveau'>): Parcours {
  if (PARCOURS_CFC2[c.id]) return PARCOURS_CFC2[c.id]!;
  if (c.niveau === 'CFC1') return 'cfc1';
  if (c.niveau === 'MP') return 'mp';
  return 'finances';
}
/** Contenus des anciens manuels E&S qui dépassent le manuel CREME de 1re année : étiquette « Pour aller plus loin ». */
export const CHAPITRES_PLUS_LOIN = new Set(['prix']);
/**
 * Étiquette d'une section (clé « chapitre|titre ») : les sections du chapitre Marchandises de 1ère CFC sont au programme
 * de 2ème CFC (CREME, vol. 3, ch. 22) ; deux sections de 2ème CFC dépassent le volume 3.
 */
export const ETIQUETTES_SECTIONS: Record<string, string> = {
  'marchandises|Rabais, remises et escomptes': 'Au programme de 2ème CFC',
  "stock|Variation du stock en fin d'exercice": 'Au programme de 2ème CFC',
  'stock|Le compte de résultat à deux degrés': 'Au programme de 2ème CFC',
  'stock|CAB, CAN, PRAMA, PRAMV et marge brute': 'Au programme de 2ème CFC',
  'stock|Inventaire intermittent ou permanent': 'Au programme de 2ème CFC',
  "amortissements|Vente d'une immobilisation": 'Pour aller plus loin',
  'creances|Créances douteuses': 'Pour aller plus loin',
};
