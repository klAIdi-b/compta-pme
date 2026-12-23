---
name: verify
description: Vérifie qu'un changement de TaCompta marche vraiment, en travaillant comme un élève dans un navigateur (écriture juste, écriture fausse, balance et bilan équilibrés, téléphone de 360 px). À utiliser après tout changement de src/, de public/ ou des données, avant de dire que c'est terminé. Pas pour un changement de texte dans la documentation.
argument-hint: "[ce qui a changé, facultatif]"
---

Vérifier : $ARGUMENTS

`/verify` sert pendant le travail, autant de fois que nécessaire. `/fin-de-phase` reste la clôture complète.

1. **Dire ce qui doit être vrai** pour l'élève ou l'enseignant une fois le changement fait, en une phrase vérifiable à l'écran.
2. **Socle**, toujours : `npm test`, `npm run check`, `npm run build`, puis `npx playwright test e2e/parcours-essentiel.spec.ts`. Ce parcours compare l'écran à des montants calculés à la main. S'il échoue, le logiciel a tort jusqu'à preuve du contraire.
3. **Zone touchée**, en plus du socle :

   | Changement | Tests d'écran |
   |---|---|
   | Journal, saisie, correction, bilan, balance | `eleve`, `saisie-pro`, `reprise` |
   | Évaluation, notation, copies | `evaluation-fermee`, `enseignant`, `distribution`, `papier` |
   | Accueil, navigation, liens | `accueil`, `partage`, `accessibilite` |
   | Cours, Apprendre, théorie | `nouveautes`, `accessibilite` |
   | Facturation, TVA, budget | `facturation`, `nouveautes` |
   | Clôture, nouvelle année | `annees` |
   | Simulateur | `simulateur`, `simulateur-en-ligne` |
   | Dépendance, service worker, `vite.config.ts` | tout, avec `npm run test:ecrans` (environ 2 minutes ou plus) |

4. **Essayer de casser** ce qui vient de changer : montant nul, négatif, très grand ou avec apostrophe, champ vide, double clic sur « Valider », page rechargée au milieu, retour du navigateur, ancien fichier `.compta-*.json`.
5. **Règle, compte, corrigé ou calcul touché** : refaire le calcul à la main dans le compte rendu, puis passer par `expert-comptable`.
6. **Regarder** les écrans touchés à 360, 768 et 1440 px, en clair et en sombre.
7. **Un défaut** : le corriger, puis reprendre au point 2. Relancer une fois un échec isolé pour distinguer un défaut d'une instabilité, et le signaler dans les deux cas. Ne jamais modifier un test pour le faire passer.

Compte rendu en français, sans jargon : ce qui a été vérifié et comment, ce qui a été corrigé, ce qui n'a pas pu être vérifié. Ne jamais écrire « tout marche » pour un point qui n'a pas été essayé.
