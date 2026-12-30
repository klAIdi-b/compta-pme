// Disposition de l'écran d'exercice (proposition A de la maquette `exercice-disposition.html`, retenue le 11.12.2026) :
// état des tuiles d'opérations, résumé en mots, et menu latéral en icônes. Logique pure, testée dans `tests/`.
import type { Diagnostic } from '../engine/correction';

/** État d'une tuile : lu par la forme et par un mot, jamais par la seule couleur. */
export type EtatTuile = 'afaire' | 'saisie' | 'juste' | 'solution' | 'revoir' | 'incomplete';

export const MOTS_TUILE: Record<EtatTuile, string> = {
  afaire: 'à faire',
  saisie: 'saisie',
  juste: 'juste',
  solution: 'juste avec la solution',
  revoir: 'à revoir',
  incomplete: 'incomplète',
};

/**
 * État d'une opération. Sans retour (évaluation, exercice sans corrigé), seulement « à faire » ou « saisie » : aucun
 * verdict ne doit apparaître pendant la saisie.
 */
export function etatTuile(p: { saisie: boolean; retour: boolean; diagnostic: Diagnostic | null; solutionVue: boolean }): EtatTuile {
  if (!p.saisie) return 'afaire';
  if (!p.retour || !p.diagnostic || p.diagnostic === 'manquante') return 'saisie';
  if (p.diagnostic === 'juste') return p.solutionVue ? 'solution' : 'juste';
  if (p.diagnostic === 'incomplete') return 'incomplete';
  return 'revoir';
}

/** Nom accessible d'une tuile : « Opération 3, à revoir », « Opération 6, en cours », « Pièce 2, en cours, juste ». */
export function nomTuile(numero: string, e: EtatTuile, courante: boolean, genre: 'Opération' | 'Pièce' = 'Opération'): string {
  const mot = MOTS_TUILE[e];
  if (!courante) return `${genre} ${numero}, ${mot}`;
  return e === 'afaire' ? `${genre} ${numero}, en cours` : `${genre} ${numero}, en cours, ${mot}`;
}

const accord = (n: number, sing: string, plur: string) => `${n} ${n > 1 ? plur : sing}`;

/** Résumé en mots de la ligne de tuiles : « 3 justes (dont 1 avec la solution) · 1 à revoir · 10 à faire ». */
export function resumeTuiles(etats: EtatTuile[]): string {
  const n = (e: EtatTuile) => etats.filter((x) => x === e).length;
  const justes = n('juste') + n('solution');
  const parts: string[] = [];
  if (justes) parts.push(accord(justes, 'juste', 'justes') + (n('solution') ? ` (dont ${n('solution')} avec la solution)` : ''));
  if (n('revoir')) parts.push(`${n('revoir')} à revoir`);
  if (n('incomplete')) parts.push(accord(n('incomplete'), 'incomplète', 'incomplètes'));
  if (n('saisie')) parts.push(accord(n('saisie'), 'saisie', 'saisies'));
  if (n('afaire') || parts.length === 0) parts.push(`${n('afaire')} à faire`);
  return parts.join(' · ');
}

/** Préférence du menu latéral : automatique (en icônes entre 1440 et 1599 px), toujours replié ou toujours déplié. */
export type PrefMenu = 'auto' | 'replie' | 'deplie';

/** Lecture tolérante : une préférence absente, ancienne ou abîmée vaut « auto ». */
export function lireMenu(x: unknown): PrefMenu {
  return x === 'replie' || x === 'deplie' ? x : 'auto';
}

/** Largeur de fenêtre sous laquelle le menu devient le menu du téléphone (bouton « Menu »). */
export const LARGEUR_TIROIR = 900;

/**
 * Menu en icônes : jamais sous 901 px ; sinon sur choix de l'élève, ou par défaut entre 1440 et 1599 px. Exercice avec
 * pièces : dès 1200 px, pour garder la pièce à côté de la grille (30.12.2026).
 */
export function menuEnIcones(pref: PrefMenu, largeur: number, avecPieces = false): boolean {
  if (largeur <= LARGEUR_TIROIR) return false;
  if (pref === 'replie') return true;
  if (pref === 'deplie') return false;
  return largeur >= (avecPieces ? 1200 : 1440) && largeur < 1600;
}

/** Largeur de la zone de contenu du journal à partir de laquelle le bilan en direct prend la colonne de droite. */
export const ZONE_BILAN_COLONNE = 1140;
/**
 * Largeur de la zone à partir de laquelle la pièce justificative se place à côté de la grille de saisie. Un portable de
 * 1366 px en profite (audit du 30.12.2026) : au-dessus de la grille, une facture cachait « Valider ».
 */
export const ZONE_PIECE_COTE = 1100;
