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

- Espace enseignant, éditeur et leçon (maquette `enseignant-editeur-lecon.html`, validée le 24.12.2026) : trois rubriques
  (Exercices, Copies, Ma classe) et « Plus » (Progression, Simulateur, Relecture, Paramètres) ; « Exercices prêts »
  (`DossiersEnseignant.svelte`, valeur d'onglet `dossiers`) réunit le catalogue et les dossiers, par année, avec recherche ;
  un seul « Choisir un fichier » (type reconnu) ; copies : exercice reconnu, exports visibles une fois les copies lues ;
  exercice du catalogue jamais distribué en évaluation notée. Éditeur : essentiel visible, corrigé affiché sous chaque
  opération (saisi dans le journal), réglages facultatifs repliés avec leur valeur, bloc en erreur ouvert, barre en bas.
  Leçon : série proposée en haut et en bas de page ; parties repliées, la première ouverte (30.12.2026).
- Identité TaCompta (validée par l'enseignant le 10.12.2026, commune à ses sites Espace cours et Œconomia ; maquettes
  de référence `docs/identite-geist/accueil.dc.html` et `exercice.dc.html`). Elle remplace la charte « Partie double » du
  08.12.2026 (résumé dans `docs/historique.md`). Esprit : la rigueur des logiciels comptables suisses (Banana, Abacus,
  bexio) pour les tableaux et les chiffres, la chaleur des applications aimées des 15 à 25 ans pour le reste.
- Couleurs (`src/ui/theme.css`, anciens noms de variables conservés) : fond papier #F5F2EC, surfaces blanches,
  encre #111014 (texte, titres, bouton principal), texte secondaire #5E5966, paragraphes #3F3A47
  (`--c-texte-corps`), filets #DDD7CC, séparations #E8E3DA, tuiles #D9D3C8, pastilles #EEEAE2, segments et pied de
  page #EAE5DC, bordure des champs #8A8495 (3 : 1 au moins sur blanc et sur papier). Vert pétrole #0B6E5F, couleur
  dominante de la marque (`--c-marque`, texte blanc dessus), du débit, de l'actif, du focus clavier et de la rubrique
  active ; pâle #D8F1EC, foncé #0F4C43. Prune #7A2457 pour le crédit et le passif ; pâle #F6DDEB, foncée #5C1A41,
  moyenne #9C3A72 (dettes à long terme). États : « Juste » #237A3B, « À corriger » #C0283A, attention #9A5800.
- Jaune #FFD84D (`--c-jaune`, texte encre) pour les étiquettes « Opération », « Fil rouge », « Nouveau ». Menthe
  #2FD39A (`--c-menthe`) pour les grands chiffres de progression seulement, en aplat avec contour encre
  (`.chiffre-progression`), jamais pour un texte sur fond clair.
- Le noir ne remplit jamais une grande surface : barre latérale (`--c-lateral-fond`) et bandes sur fond clair ; les
  rares aplats encre (`--c-nuit`) sont de petits éléments.
- Polices : une seule famille. Geist pour le texte, les titres et les libellés ; Geist Mono (`--police-mono`) pour
  tous les montants, numéros de comptes, d'opérations et de pièces et pourcentages, en chiffres tabulaires (classes
  `.num`, `.montant`, `.numero`) ; les en-têtes de colonnes restent en Geist. Jeux latins par `@font-face` dans
  `theme.css` (`@fontsource-variable/geist` et `geist-mono`, OFL), `font-display: swap`, mis en cache hors ligne ;
  Helvetica dans les PDF.
- Titres en Geist 700 (`--graisse-titre`), en casse de phrase, interlettrage -0.035em (`--interlettrage-titre`,
  -0.02em pour les petits titres) ; seules les petites étiquettes (12 à 13 px, graisse 600) sont en capitales.
- Logo « Débit ou Crédit ? » (choix de l'enseignant du 29.12.2026) : « DÉBIT » et « CRÉDIT ? » en blanc, à la même taille,
  chacun dans une étiquette penchée de -3 degrés, vert pétrole pour le débit, prune pour le crédit (`--c-marque-credit`),
  « ou » à l'encre entre les deux (`Marque.svelte`). Sous-titre « les deux, mon capital » dans le bandeau seulement.
  Monogramme (« D » vert, « C » prune) pour le favicon `public/favicon.svg` et l'en-tête sur téléphone. Pied des PDF
  dessiné en vectoriel par `src/pdf/marque.ts`, en Helvetica gras. Identifiants `compta-pme/...`, clés de stockage,
  extensions `.compta-*.json`, adresse et dépôt inchangés.
- Signatures : petites étiquettes penchées entre -3 et 3 degrés pour les surtitres et les repères (`.etiquette`,
  `.etiquette-jaune`, `.etiquette-noire`, `.etiquette-verte`, `.etiquette-contour`) ; flèche → pour les actions
  (`<span class="fleche" aria-hidden="true">→</span>`). Ni étiquette penchée ni flèche dans les tableaux et les champs
  de saisie. Carte qu'on manipule (saisie de l'écriture du journal) : bordure encre de 2 px et ombre noire décalée de
  8 px (`.manipulable`, `--ombre-manipulable`) ; consultation délimitée par un filet ; ombre légère pour ce qui passe
  au-dessus (listes, dialogues).
- Code couleur constant des côtés (`--c-debit*`, `--c-credit*`, classes `.cote-debit`, `.cote-credit`) : journal,
  comptes en T, grand livre, balance, bilan, bilan en direct et masses de l'accueil. Les mots Débit, Crédit, Actif,
  Passif restent toujours écrits ; les montants restent à l'encre, alignés à droite, soldes négatifs précédés du vrai
  signe moins (`mSigne`, `src/ui/format.ts`) et en `--c-erreur`. Ligne d'équilibre (`LigneEquilibre.svelte`) sous la
  saisie du journal, la balance (totaux, soldes) et le bilan ; le texte de `#raison-validation` reste la source pour
  les lecteurs d'écran.
- Mode sombre : fond anthracite légèrement chaud (#1D1B19, surfaces #272421), texte blanc cassé #F0ECE5, vert et prune
  éclaircis et désaturés pour le texte (#6FC9B6, #E3A3C7), ombre décalée remplacée par une ombre claire discrète et un
  trait. Clair par défaut (décision de l'enseignant du 11.12.2026, aussi pour le guide autonome et la présentation) ;
  choix « Clair, Comme l'appareil, Sombre » (`etat.prefs.theme`, `ChoixTheme.svelte`, pied
  de l'accueil et bas de la barre latérale ; posé avant le premier rendu par un script de `index.html`, clé remplacée
  par le plugin `espaceStockage` de `vite.config.ts`). Écran seulement ; impression, PDF et projection du simulateur
  restent en clair (classe `.theme-clair`). Toute couleur passe par une variable (aucun `#fff` en dur hors pièces et
  documents à l'aspect papier). Contrastes WCAG AA vérifiés en clair et en sombre.
- Design system : tailles `--t-12` à `--t-26` (et `--t-titre` pour les titres de page), espacements `--e-1`
  à `--e-7`, rayons `--r-1` à `--r-4` (10, 12, 14, 16 px), `--r-etiquette` (6 px), `--r-5` (20 px, grandes cartes de
  la maquette), `--r-pilule` ; couleurs d'état `--c-succes`, `--c-erreur`, `--c-avert` ; classes `.message` (succes,
  erreur, avert, information), `.btn-petit`, `.btn-danger`. Écrire toute nouvelle taille, tout rayon et toute couleur
  avec ces variables. Réponses fausses en `--c-erreur`. Exceptions voulues : projection du simulateur et page à
  imprimer.
- Composants (étape 3 du 10.12.2026) : boutons en pastilles (`.btn` au trait encre de 1.5 px, `.btn-principal` plein à
  l'encre, `.btn-discret` sur fond de pastille) ; choix segmentés et navigation (bandeau, barre latérale, palette) en
  pastilles, la rubrique ouverte en vert pâle cerné de vert pétrole ; cartes à 20 px de rayon, filet de 1.5 px ;
  en-têtes de colonnes (`thead th`) en petites capitales espacées, en-têtes de lignes en casse normale ; surtitre de la
  vue (rubrique de la barre latérale) en étiquette penchée (`.etiquette-surtitre`) ; numéros d'opérations en tuiles.
  Montants dans un texte d'énoncé en Geist Mono par `TexteMontants.svelte` ; dates en police du texte à chiffres
  tabulaires (`.chiffres`).
- Compteur « N sans-faute d'affilée » dans l'en-tête de l'exercice (`AvancementEntete.svelte`, `src/engine/serie.ts`) :
  entraînement seulement (ni évaluation, ni aperçu, ni saisie du corrigé), opérations trouvées justes sans voir la
  solution ; retour à zéro sans message après une écriture fausse ou une solution vue ; calculé d'après l'historique et
  le suivi déjà enregistrés, sans effet sur la note ni la copie ; pas de zone live. Masqué sous 768 px (il reste dans le
  récapitulatif des pièces).
- Animations courtes et qui ont un sens seulement, coupées par `prefers-reduced-motion`. Interdits partout : émojis,
  points, badges à collectionner, classement individuel (seul le simulateur classe des groupes), mascotte, dégradés
  décoratifs, verre dépoli, textes marketing creux. Gamification permise seulement pour une maîtrise prouvée (voir
  `CLAUDE.md`).

## Navigation

- Bandeau (`BandeauRubriques.svelte`, navigation simplifiée, maquette `navigation-simple.html` validée le 23.12.2026, qui
  remplace les espaces Comptabilité et Facturation) : Accueil · Exercices · Cours (Apprendre, Théorie) · Évaluation, puis
  Mes dossiers et Espace enseignant ; guide et apparence dans le pied (`PiedSite.svelte`), avec l'espace enseignant sous
  860 px. Pages de l'accueil par `etat.pageAccueil`, historique du navigateur par `history.pushState` sans changer
  l'adresse (anciennes rubriques lues par `rubriqueMemorisee`).
- Accueil court : année, un exercice à commencer ou à reprendre, « Apprendre une notion », « J'ai reçu un exercice », blocs
  d'exercices de l'année (chacun ouvre ses exercices, jamais la théorie), démonstration et Cycles du Léman en liens.
- Exercices : une liste par année, premier bloc ouvert, « Comme en entreprise », « Facturation » et « Pour aller plus loin »
  en blocs ; recherche sur toutes les années. Un clic ouvre la fenêtre de départ (`Fenetre.svelte`) : prénom, nom et classe
  demandés une seule fois, rappelés ensuite avec « Modifier ». Un lien d'exercice ouvre cette fenêtre à l'arrivée.
- Évaluation : seulement les évaluations reçues ou commencées. État des notions par chapitre dans le sommaire de la Théorie.
- Liste des exercices, onglet « 1ère CFC » : quatre étapes numérotées dans l'ordre des cours (`src/data/etapes-cfc1.ts`,
  maquette `exercices-1cfc.html` validée le 01.12.2026), puis « Au programme » pour un exercice sans étape, puis
  « Pour aller plus loin » replié ; la recherche garde l'affichage par année.
- Dans un dossier (allégé le 24.12.2026) : en-tête avec dossier, niveau et mode ; barre latérale en Votre mission,
  « Étapes » (fiches et états dans l'ordre du cours, cochés), « Consulter » (comptes en T, théorie, outils) et « Plus »
  (grand livre, clôture, dossiers, cours, apparence ; `prefs.menuPlus`), « Étape suivante » (`parcours.ts`) ; rubriques
  activées seulement ; une seule tâche à la fois. Pas de parcours pour le simulateur. Exercice qui ne touche que des comptes
  de bilan (`bilanSeulement`) : ni compte de résultat ni bouclement dans les étapes.
- Fin d'exercice (`exerciceFini`, `FinExercice.svelte`) : « Exercice terminé » sur la mission (et, sans journal, sous la fiche,
  la facturation ou le budget quand tout est juste, en entraînement seulement), avec « Exercice suivant »
  (`src/ui/liste-exercices.ts`) et « Exporter ma copie » ; en évaluation notée, « Saisie terminée » et l'export seulement.
  Fiche « Bilan d'ouverture » avec journal : la mission ouvre d'abord la fiche.
- Barre latérale repliable en icônes (« Replier le menu », préférence `prefs.menu` lue par `lireMenu`, `src/ui/disposition.ts`) :
  repliée par défaut entre 1440 et 1599 px ; dépliée par-dessus le contenu (Échap, focus rendu, contenu `inert`) ; libellés
  masqués visuellement mais lus, infobulle au survol et au focus (proposition A de `exercice-disposition.html`, 11.12.2026).
- Dénominations affichées : « 1ère CFC », « 2ème CFC », « Maturité professionnelle » (`LIBELLES_NIVEAU`,
  `LIBELLES_ANNEE`) ; les identifiants `CFC1` / `CFC2` du code ne changent pas.

## Saisie

- Journal (proposition A, 11.12.2026) : bandeau d'opérations au-dessus du verdict et de la saisie, tuiles boutons (état par
  la forme et un mot ; en évaluation seulement à faire, en cours, saisie ; une tabulation, flèches entre les tuiles),
  « Énoncé complet » dépliable, replié en « Opération N sur M » sous 700 px ; bilan en direct en colonne de droite dès
  1140 px de zone mesurée (sauf exercice avec pièces : pièce à côté de la grille dès 1100 px de zone, menu en icônes dès 1200 px de fenêtre, 30.12.2026), sinon replié sous la saisie.
- Grille de saisie en haut du journal ; saisie guidée par défaut, saisie rapide au choix de l'élève (pas sous 821 px,
  imposable par exercice). Tab entre les champs, Entrée valide ; différence débit / crédit en direct par la ligne d'équilibre.
- Champ compte = liste déroulante complète, groupée par classe, filtrée par la frappe (nom d'abord, numéro accepté) ;
  le nom avant le numéro. Chaque mot est cherché séparément. Tab et Entrée choisissent le seul compte qui correspond ou
  celui que l'élève a désigné ; entre plusieurs, aucun n'est retenu d'office (30.12.2026) ; champ vide : Tab passe.
- Saisie allégée (maquette `saisie-allegee.html`, 30.12.2026). Ordinateur : grille complète inchangée (date, pièce, libellé,
  débit, crédit, montant). Ligne d'équilibre dès la deuxième ligne ou en saisie rapide ; modèles en saisie rapide ;
  raccourcis repliés ; « Effacer la saisie » en lien ; avancement dans l'en-tête et le bandeau seulement. Téléphone, en
  entraînement : date et pièce sur une ligne avec « Modifier » ; en évaluation et sur énoncé papier, tous les champs.
- Dernière opération : l'élève lit son résultat, puis ouvre la balance par « Étape suivante » (30.12.2026), plus d'ouverture
  automatique.
- Bouclement : B1 juste seule est annoncée juste, avec la suite à passer (`etapesBouclementJustes`), plus « incomplète ».
- Écriture fausse en entraînement (saisie guidée) : elle reste dans la grille (`maintenue`), avec « Passer à la
  suivante » ; laissée telle quelle, elle ne peut pas être enregistrée à nouveau (un double clic ne compte qu'un essai).
  Libellé réclamé avant « Valider ». « Valider » visible sans défiler à 1366 × 650 à l'ouverture du journal.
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
  compte de résultat en une colonne ; fiches à remplir et listes de l'enseignant aussi en `table.empile` (`td.pleine` = toute la
  largeur) : aucun champ ne doit être atteint en défilant de côté.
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
