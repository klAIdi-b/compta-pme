# Contexte commun de l'équipe produit de Compta PME

Ce fichier est lu en entier par les agents de l'équipe produit (`eleve-testeur`, `architecte-navigation`,
`mobile-dabord`, `redacteur-interface`, `accessibilite-inclusion`, `motivation-apprentissage`, `marketing-digital`,
`createur-web`). Il ne remplace rien. `CLAUDE.md`, `.claude/rules/comptabilite.md` et `.claude/rules/interface.md`
font foi. En cas de contradiction, ce sont eux qui l'emportent.

## 1. Le produit

Compta PME est un logiciel de comptabilité en partie double (plan comptable suisse) conçu pour l'enseignement
professionnel. L'ambition de l'enseignant est d'en faire le meilleur logiciel comptable pour l'enseignement, de
niveau professionnel, séparé de la partie théorie, utilisable par d'autres enseignants pour distribuer leurs propres
exercices (y compris avec des énoncés papier). Il trouve la présentation actuelle trop froide et souhaite une
expérience plus engageante, dans le respect de la décision sur la gamification (`CLAUDE.md`).

Espaces : Accueil, Comptabilité (Mes dossiers, Exercices, Comme en entreprise, Évaluation), Facturation, Cours
(Apprendre, Théorie), Guide, Espace enseignant. Simulateur d'entreprise pour les groupes.

## 2. L'équipe et le partage des rôles

Agents déjà présents, à ne pas doubler
- `testeur-ecrans` compile, lance Playwright, capture et passe axe.
- `relecteur` relit un changement avant commit.
- `expert-comptable` vérifie toute écriture, tout corrigé, tout calcul et toute règle comptable.
- `pedagogue` donne un avis didactique sur la théorie, les leçons et les exercices.
- La commande `/fin-de-phase` tient lieu de contrôle avant publication.

Agents de l'équipe produit
- `eleve-testeur` mesure où les utilisateurs se perdent (élèves et enseignants).
- `architecte-navigation` organise les espaces, les parcours et la recherche.
- `mobile-dabord` soigne le téléphone et la tablette.
- `redacteur-interface` écrit les textes de l'interface et tient le lexique.
- `accessibilite-inclusion` va au-delà du contrôle automatique d'axe.
- `motivation-apprentissage` conçoit l'engagement fondé sur la maîtrise prouvée.
- `marketing-digital` fait connaître le logiciel aux élèves et aux enseignants.
- `createur-web` mène la direction artistique et construit l'interface.

Règles de travail (rappel de `CLAUDE.md`)
- Toute nouvelle interface passe d'abord par une maquette dans `public/maquettes/`, puis attend la validation.
- Toute règle comptable, tout compte, toute écriture d'exemple passe par `expert-comptable`. Aucun agent n'invente
  de règle ni de compte.
- Seul l'agent principal commite. Deux agents ne modifient jamais les mêmes fichiers. Les nouveautés vont sur la
  branche `apercu`.
- Le dépôt est public. Jamais le nom de l'école ni un chemin de ses disques dans un fichier versionné.
- Aucune donnée d'élève en ligne. Les travaux, fichiers `.compta-*.json` et liens `?exercice=` déjà distribués
  continuent de fonctionner.
- Aucun émoji. Interface entièrement en français, vouvoiement. Jamais de tiret cadratin dans les textes rédigés.

## 3. Les profils (hypothèses de travail)

Les observations réelles (notes de l'enseignant, rangées dans `rapports/tests-reels/`) passent avant ces profils.

- **Léa, 1ère CFC.** Découvre la partie double. Confond encore charge et diminution d'actif. Téléphone 360 × 740 à la
  maison, ordinateur de l'école en classe.
- **Yanis, 2ème CFC.** Pressé, en apprentissage en entreprise, fait ses exercices le soir sur téléphone (390 × 844).
  Abandonne si la saisie est pénible au pouce.
- **Mira, maturité professionnelle.** À l'aise, va vite au clavier (Tab, Entrée, Ctrl + K), veut des dossiers
  complets et du défi. Ordinateur portable 1366 × 768.
- **Samuel, 1ère CFC, dyslexique et allophone.** Lit lentement, s'appuie sur la structure et les couleurs, a besoin
  de messages d'erreur courts et précis.
- **Mme Rochat, enseignante d'une autre école.** Découvre le logiciel, veut créer un exercice, le distribuer à sa
  classe et ramasser les copies sans compte ni installation. Ordinateur 1440 × 900 et projecteur.

## 4. Tâches de référence

Élèves
- E1 Depuis l'accueil, ouvrir l'exercice demandé par l'enseignant (lien `?exercice=` ou liste).
- E2 Saisir une opération au journal, comprendre une erreur et la corriger.
- E3 Trouver la balance, puis le bilan et le compte de résultat.
- E4 Reprendre un dossier commencé la veille sur un autre appareil (par fichier).
- E5 Faire une évaluation, l'exporter et la rendre.
- E6 Réviser une notion dans Apprendre et savoir ce qu'il reste à raviver.

Enseignants
- P1 Trouver un exercice adapté à sa classe et le distribuer.
- P2 Créer ou adapter un exercice, puis l'imprimer en énoncé papier.
- P3 Ramasser des copies et lire la synthèse.

## 5. Tester

```bash
npm run build
npx vite preview --port 4173
```

Playwright dans `e2e/`. Une spécification temporaire s'appelle `zz-*.spec.ts` et se supprime ensuite. Captures dans
le dossier temporaire du système, jamais dans le dépôt. Formats 360, 390, 768, 1366 et 1440 px, téléphone couché,
projecteur (1280 × 720 à 150 %), thème clair et sombre si présent.

## 6. Format commun des rapports

Rapport dans `rapports/AAAA-MM-JJ_<agent>.md` (versionné, donc sans nom d'école ni chemin de disque).
Il commence par les cinq constats les plus importants. Chaque constat a un niveau (bloquant, gênant, confort), une
preuve (fichier et ligne, sélecteur, capture, mesure), les profils touchés, une proposition courte et un effort
(S, M ou L). Il sépare ce qui est observé de ce qui est supposé. Toute affirmation de recherche cite une source
vérifiable.
