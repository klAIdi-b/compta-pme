// Export de la copie de l'élève : bouton du menu, palette de commandes et fin d'exercice.
import { empreinteTravail, EXT_COPIE, exporterCopie, nomFichier } from '../io/fichiers';
import { dossierDeLEnonce } from '../engine/cloture';
import { suiviSorties } from '../engine/sorties';
import { etat } from './etat.svelte';
import { identite } from './identite.svelte';
import { telecharger } from './fichiers-navigateur';
import { marquerExport, sortiesSuivies } from './sorties';

export async function exporterMaCopie() {
  const s = etat.session!;
  // Entraînement commencé sans nom (30.12.2026) : il est demandé ici, une seule fois.
  if (!(await identite.assurer())) return;
  // Phase V5 : la copie rend toujours l'exercice de l'énoncé, même après l'ouverture de l'année suivante.
  const { dossier, suivants } = dossierDeLEnonce(s.exercice, s.dossier, s.archives);
  const texte = exporterCopie({
    eleve: s.eleve,
    exerciceId: s.exercice.id,
    exerciceTitre: s.exercice.titre,
    mode: s.exercice.mode,
    dossier,
    suivi: s.suivi,
    ...(suivants.length ? { annees: $state.snapshot(suivants) } : {}),
    fiches: s.fiches,
    formativeTerminee: s.formativeTerminee || undefined,
    // Énoncé papier : l'exercice créé par l'élève voyage avec la copie (reprise, rattachement au corrigé).
    ...(s.exercice.papier ? { papier: { exercice: $state.snapshot(s.exercice) } } : {}),
    ...(s.historique?.length ? { historique: $state.snapshot(s.historique) } : {}),
    // Évaluation : les sorties de la page, même aucune (une copie plus ancienne n'en a pas : « Non enregistré »).
    ...(suiviSorties(s.exercice.mode) ? { sorties: $state.snapshot(s.sorties ?? []) } : {}),
    ...(suiviSorties(s.exercice.mode) && s.suiviPartiel ? { suiviPartiel: true } : {}),
  });
  if (sortiesSuivies(s, etat.genre)) marquerExport();
  telecharger(nomFichier([s.eleve.nom, s.eleve.prenom, s.eleve.classe, s.exercice.titre], EXT_COPIE), texte);
  s.dernierExport = { le: new Date().toISOString(), empreinte: empreinteTravail(dossier, $state.snapshot(s.fiches)) };
}
