// Écritures justes d'affilée (charte du 10.12.2026, en-tête de l'écran d'exercice), en entraînement seulement.
// Calculées d'après ce que le dossier enregistre déjà (historique daté du journal et suivi des opérations) : aucun
// champ nouveau, aucun format changé. Rien ne va dans la note, la copie ou le fichier de classe.
//
// Règle : une opération de l'énoncé trouvée juste sans avoir vu la solution compte une fois ; une écriture jugée
// fausse, ou une écriture d'une opération dont la solution a été vue, ramène le compte à zéro. Une écriture incomplète
// (écriture composée en cours) ne change rien. Une même opération ne compte qu'une fois dans une série.

import type { EvenementHistorique } from './historique';
import type { Diagnostic, Suivi } from './correction';

const neutre = (d: Diagnostic) => d === 'incomplete' || d === 'manquante';

export function justesDAffilee(
  historique: readonly EvenementHistorique[] | undefined,
  suivi: Suivi,
  operations: readonly { numero: string }[],
): number {
  const numeros = new Set(operations.map((o) => o.numero));
  let serie = 0;
  let comptees = new Set<string>();
  for (const ev of historique ?? []) {
    if (!ev.statut || !numeros.has(ev.piece)) continue;
    if (suivi[ev.piece]?.solutionVue) {
      serie = 0;
      comptees = new Set();
      continue;
    }
    if (ev.statut === 'juste') {
      if (!comptees.has(ev.piece)) {
        comptees.add(ev.piece);
        serie++;
      }
    } else if (!neutre(ev.statut)) {
      serie = 0;
      comptees = new Set();
    }
  }
  return serie;
}
