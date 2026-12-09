---
paths:
  - "src/ui/**"
  - "src/pdf/**"
  - "src/app.css"
  - "e2e/**"
  - "public/maquettes/**"
  - "index.html"
---

# Interface et charte (détail)

Règles validées par l'enseignant, dans leur version actuelle. Elles complètent la section « Pédagogie et interface »
de `CLAUDE.md`. Toute nouvelle interface passe d'abord par une maquette dans `public/maquettes/`.

## Charte

- Direction « Partie double » (maquette `partie-double.html`, validée le 08.12.2026 ; remplace la palette bleu et
  orange). Inspiration : logiciels comptables suisses (Banana, Abacus, bexio) : fond papier #FAF8F4 et surfaces
  blanches, tableaux denses à lignes alternées #F6F3EE, montants à droite en chiffres tabulaires, soldes négatifs
  précédés du vrai signe moins (`mSigne`, `src/ui/format.ts`) et en `--c-erreur`, une seule couleur forte pour
  l'action principale : l'encre.
- Couleurs (`src/ui/theme.css`, anciens noms de variables conservés) : encre #1D1B2F (texte, bouton principal, barre
  latérale) ; sarcelle #0B7A75, pâle #DDF0EE, texte #08625E (débit, actif, focus clavier, rubrique active) ; prune
  #8A3A6E, pâle #F5E4EF (crédit, passif, surtitres) ; traits #E6E1D8, texte secondaire #5E596B, bordure des champs
  #8A8478 ; « Juste » #237A3B, « À corriger » #C0283A, attention #9A5800. Sur l'encre, jamais la prune foncée : prune
  claire #E393C6 (`--c-lateral-prune`) ; rubrique active de la barre latérale marquée d'un trait #5CC8BE.
- Nom affiché « TaCompta » (08.12.2026), en un mot, « Ta » en prune (`--c-marque-ta`, prune claire sur l'encre et en
  sombre), « Compta » à l'encre, Bricolage Grotesque 800 ; logo compte en T (`Marque.svelte`, variables `--logo-*`,
  `public/favicon.svg`, pied des PDF par `src/pdf/marque.ts` en Helvetica). Identifiants `compta-pme/...`, clés de
  stockage, extensions `.compta-*.json`, adresse et dépôt inchangés.
- Code couleur constant des côtés (`--c-debit*`, `--c-credit*`, classes `.cote-debit`, `.cote-credit`) : journal,
  comptes en T, grand livre, balance, bilan, bilan en direct et masses de l'accueil. Les mots Débit, Crédit, Actif,
  Passif restent toujours écrits ; les montants restent à l'encre. Ligne d'équilibre (`LigneEquilibre.svelte`) sous
  la saisie du journal, la balance (totaux, soldes) et le bilan ; le texte de `#raison-validation` reste la source
  pour les lecteurs d'écran.
- Mode sombre adouci : suit l'appareil, choix « Comme l'appareil, Clair, Sombre » (`etat.prefs.theme`,
  `ChoixTheme.svelte`, pied de l'accueil et bas de la barre latérale ; posé avant le premier rendu par un script
  de `index.html`, clé remplacée par le plugin `espaceStockage` de `vite.config.ts`). Écran seulement ; impression, PDF et
  projection du simulateur restent en clair (classe `.theme-clair`). Toute couleur passe par une variable (aucun
  `#fff` en dur hors pièces et documents à l'aspect papier).
- Design system (maquette `design-system.html`) : Inter pour le texte et les montants, Bricolage Grotesque (700 et
  800) pour h1, h2 et titres de cartes, jamais pour un montant (jeux latins par `@font-face` dans `theme.css`,
  Helvetica dans les PDF) ; tailles `--t-12` à `--t-26` (et `--t-titre` pour le grand titre de l'accueil), espacements
  `--e-1` à `--e-7`, rayons `--r-1` à `--r-4` (10, 12, 14, 16 px), couleurs d'état `--c-succes`, `--c-erreur`,
  `--c-avert` ; classes `.message` (succes, erreur, avert, information), `.btn-petit`, `.btn-danger`. Écrire toute
  nouvelle taille, tout rayon et toute couleur avec ces variables. Réponses fausses en `--c-erreur`. Exceptions
  voulues : projection du simulateur et page à imprimer.
- Libellés en minuscules, consultation à plat (cartes délimitées par un trait, sans ombre), ombre légère seulement sur
  ce qui se manipule (saisie, bouton principal) et ce qui passe au-dessus (listes, dialogues) ; pas d'animation au
  survol des cartes, aucun émoji, aucune illustration, aucune animation superflue.
- Exception de l'accueil (`Accueil.svelte` seulement ; masses en sarcelle et prune, résultat en contour pointillé,
  surtitres en prune) : visuels qui montrent la comptabilité, animations courtes qui
  ont un sens (coupées par `prefers-reduced-motion`), survol animé des cartes. Interdits partout : émojis, points,
  badges à collectionner, classement individuel (seul le simulateur classe des groupes), mascotte, dégradés
  décoratifs, verre dépoli, textes marketing creux. Gamification permise seulement pour une maîtrise prouvée
  (voir `CLAUDE.md`).

## Navigation

- Espaces dans le bandeau (`BandeauRubriques.svelte`) : Accueil · Comptabilité (Mes dossiers, Exercices, Comme en entreprise,
  Évaluation) · Facturation (Exercices, Mes documents, Évaluation ; module Facturation seulement, maquette
  `onglet-facturation.html` validée le 30.11.2026) · Cours (Apprendre, Théorie), puis Guide et Espace enseignant. Pages de l'accueil par
  `etat.pageAccueil`, historique du navigateur par `history.pushState` sans changer l'adresse.
- Liste des exercices, onglet « 1ère CFC » : quatre étapes numérotées dans l'ordre des cours (`src/data/etapes-cfc1.ts`,
  maquette `exercices-1cfc.html` validée le 01.12.2026), puis « Au programme » pour un exercice sans étape, puis
  « Pour aller plus loin » replié ; la recherche garde l'affichage par année.
- Dans un dossier : en-tête avec dossier, exercice, niveau et mode ; barre latérale groupée (Votre mission, Saisie,
  Comptes, États financiers, Clôture, Fiches, Outils), étapes cochées, « Étape suivante » (`parcours.ts`) ; rubriques
  activées seulement ; une seule tâche à la fois. Pas de parcours pour le simulateur.
- Dénominations affichées : « 1ère CFC », « 2ème CFC », « Maturité professionnelle » (`LIBELLES_NIVEAU`,
  `LIBELLES_ANNEE`) ; les identifiants `CFC1` / `CFC2` du code ne changent pas.

## Saisie

- Grille de saisie en haut du journal ; saisie guidée par défaut, saisie rapide au choix de l'élève (pas sous 821 px,
  imposable par exercice). Tab entre les champs, Entrée valide ; différence débit / crédit en direct par la ligne d'équilibre.
- Champ compte = liste déroulante complète, groupée par classe, filtrée par la frappe (nom d'abord, numéro accepté) ;
  le nom avant le numéro. Tab choisit le compte en surbrillance comme Entrée dès que l'élève a tapé ou désigné un
  compte ; champ vide sans désignation : Tab passe au champ suivant.
- Verdict de la dernière écriture au-dessus de la saisie, ramené à l'écran après « Valider » ; raison affichée quand
  « Valider » est grisé ; Extourner et Supprimer derrière « ⋯ ». La solution se masque dès que l'élève saisit une
  ligne de la pièce (« Revoir la solution » la rouvre).
- « Bilan en direct » : résultat du moment montré à part (« Perte provisoire » à l'actif, « Bénéfice provisoire » au
  passif), effet de la dernière écriture décrit compte par compte ; ne jamais laisser croire à un débutant qu'un achat
  est une perte.
- Historique des modifications de l'élève : jamais noté. Modèles d'écritures de l'élève permis en évaluation,
  désactivables par exercice. Palette de commandes Ctrl + K.
- Plusieurs exercices par navigateur (`etat.autres`) ; un autre nom d'élève demande confirmation avant d'effacer.
- Après la dernière opération juste (entraînement) ou saisie (évaluation), la balance s'ouvre ; puis « Étape
  suivante » jusqu'à « Votre mission ».
- Éditeur d'exercice : le « × » d'une ligne remplie demande une confirmation en deux temps (`BoutonRetirer.svelte`).

## Téléphone, accessibilité, performance

- WCAG AA, testé avec axe ; lisible au projecteur, sur ordinateur, tablette et téléphone.
- Sous 900 px : menu repliable (fermé = `visibility: hidden`, Échap, focus rendu, contenu `inert`). Sous 820 px :
  grille de saisie empilée. Sous 700 px : écritures, balance et grand livre en fiches (`table.empile`), bilan et
  compte de résultat en une colonne.
- Cibles : 24 px au moins partout, 44 px avec `pointer: coarse` ; cases et boutons radio 20 px.
- Dialogues du logiciel (`dialogue.demander`, `dialogue.informer`) ; action qui efface = bouton rouge nommé, focus sur
  « Annuler ».
- Vues de base chargées à la demande par `VUES_BASE` et préchargées pendant un temps mort ; Théorie, Guide, espace
  enseignant, fiches, TVA, Facturation, Budget par `Differe`. Le catalogue d'exercices reste dans le fichier
  principal (le rendre asynchrone demande l'accord de l'enseignant).

## Tests d'écran

- `e2e/` avec Playwright sur `vite preview` (port 4173) : toujours `npm run build` avant `npm run test:ecrans`.
- Captures ponctuelles : spécification temporaire dans `e2e/`, images dans le dossier temporaire, spécification
  supprimée ensuite.
