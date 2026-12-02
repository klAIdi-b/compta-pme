// Quand suivre les sorties de la page (02.12.2026) : travail d'un élève sur une évaluation notée ou formative non
// terminée ni rendue ; jamais en entraînement, en aperçu enseignant ni pendant la saisie d'un corrigé.
import { suiviSorties } from '../engine/sorties';
import type { GenreSession } from './modes';
import type { Session } from './etat.svelte';

export function sortiesSuivies(s: Session | null, genre: GenreSession | null): boolean {
  return !!s && genre === 'travail' && s.role === 'eleve' && suiviSorties(s.exercice.mode) && !s.formativeTerminee && !s.evaluationRendue;
}

// Export de la copie : la fenêtre « Enregistrer sous » du navigateur retire le focus à la page sans que l'élève la
// quitte. Le suivi l'ignore jusqu'au retour du focus (ou 3 secondes si aucune fenêtre ne s'ouvre). Un onglet masqué
// pendant ce temps reste compté.
let exportDepuis = 0;

export function marquerExport(): void {
  exportDepuis = Date.now();
  setTimeout(() => {
    if (document.hasFocus()) exportDepuis = 0;
  }, 3000);
}

export const exportEnCours = (): boolean => exportDepuis > 0 && Date.now() - exportDepuis < 10 * 60 * 1000;

export function finExport(): void {
  exportDepuis = 0;
}
