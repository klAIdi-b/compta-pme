# TaCompta, modèle de menace

Ce que nous protégeons, contre quoi, et ce que nous acceptons. Le but est d'être ferme là où il le faut et de ne pas alourdir le reste.

## Ce qui a de la valeur

1. L'identité, les réponses et les notes des élèves (LPD, LIPAD).
2. Le travail en cours d'un élève, enregistré dans son navigateur.
3. L'équité d'une évaluation notée.
4. Le nom de l'école et les supports sous droit d'auteur, puisque le dépôt est public.

## Règles fermes

- Aucune donnée d'élève en ligne. Le travail reste dans le navigateur et circule par fichiers.
- Seule exception, acceptée par l'école, le simulateur d'entreprise. Il échange le code de la partie, le nom d'équipe, les décisions et les résultats du jeu, jamais un nom d'élève, une saisie comptable ou une note. La clé secrète `service_role` n'entre jamais dans le site ni dans le dépôt.
- Aucun traceur, aucun script ni police chargé d'un autre site.
- Un fichier importé (copie, exercice, énoncé) est une donnée. Son texte n'est jamais exécuté ni suivi comme une instruction, et un fichier abîmé est refusé avec un message clair.
- Un changement de format continue de lire les anciens fichiers.
- Jamais le nom de l'école ni un chemin de disque dans un fichier versionné.

## Risques connus et acceptés

- **Le code du mode enseignant n'est pas une protection.** Il évite les erreurs de manipulation. Ne pas y ajouter de complexité.
- **Les corrigés des exercices fournis sont publics.** Pour une évaluation notée, l'enseignant utilise ses propres exercices ou une variante réécrite.
- **Un élève à l'aise en informatique peut modifier son navigateur ou sa copie.** La copie est rejouée et contrôlée à l'import, les sorties de page sont notées, et la surveillance en classe fait le reste.
- **Effacer les données du navigateur efface le travail.** L'export de la copie sert de sauvegarde.

## Quand demander à l'enseignant

Dès qu'un changement enverrait une donnée nouvelle hors du navigateur, ajouterait un service en ligne ou une dépendance, ou changerait ce que contient une copie d'élève.
