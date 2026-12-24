// Avancement de l'élève dans la session en cours (accueil et en-tête).
import { avancement, contexteCorrection, type Avancement } from '../engine/correction';
import { estBoucle } from '../engine/closing';
import { bilanOuverture, bilanOuvertureTermine } from '../engine/fiches-cfc';
import { fonctionsExercice } from '../engine/exercice';
import { avecParcours, etapesParcours, etatJournal } from './parcours';
import type { Session } from './etat.svelte';
import { retourVisible } from '../engine/exercice';
import { genreSession, vueEleve } from './modes';

/** Avancement sur les opérations de l'énoncé, ou null si sans objet (saisie du corrigé, exercice sans opérations). */
export function avancementSession(s: Session): Avancement | null {
  if (!vueEleve(genreSession(s)) || s.exercice.operations.length === 0) return null;
  const d = s.dossier.debut === s.exercice.debut ? s.dossier : s.archives.find((a) => a.debut === s.exercice.debut);
  if (!d) return null;
  return avancement(s.exercice.operations, d.ecritures, avecCorrection(s) ? s.exercice.corrige! : null, s.suivi ?? {}, contexteCorrection(s.exercice));
}

/** Juste / à revoir ne s'affichent qu'avec le retour (entraînement, formative terminée), quand le corrigé est disponible. */
export function avecCorrection(s: Session): boolean {
  return retourVisible(s.exercice.mode, !!s.formativeTerminee) && (s.exercice.corrige?.length ?? 0) > 0;
}

/** Fiche « Bilan d'ouverture » faite (juste en entraînement, remplie en évaluation). Sans objet si l'exercice n'en a pas. */
export function ficheOuvertureFaite(s: Session): boolean {
  const ex = s.exercice;
  return bilanOuvertureTermine(bilanOuverture(ex.ouvertureActif, ex.ouverturePassif), s.fiches.bilanOuverture, !!ex.parametres.inventaires?.length, avecCorrection(s) || (ex.operations.length === 0 && ex.mode === 'entrainement'));
}

/**
 * Exercice terminé : journal complet (juste en entraînement, saisi en évaluation) et bouclement passé s'il est demandé ;
 * ou, sans journal, fiche « Bilan d'ouverture » juste. Les autres fiches seules (budget, facturation) ne le disent pas.
 */
export function exerciceFini(s: Session): boolean {
  const ex = s.exercice;
  if (!vueEleve(genreSession(s)) || s.dossier.debut !== ex.debut) return false;
  if (ex.operations.length === 0) return !ex.papier && !ex.parametres.budget && !ex.parametres.facturation && !!ex.parametres.ficheBilanOuverture && ficheOuvertureFaite(s);
  const a = avancementSession(s);
  if (!a || !avecParcours(ex) || !etatJournal(a, avecCorrection(s)).termine) return false;
  return !etapesParcours(ex, fonctionsExercice(ex)).some((e) => e.vue === 'bouclement') || estBoucle(s.dossier);
}
