# Travail en cours

Ce fichier sert à reprendre le travail si une session s'interrompt. Il ne garde que ce qui est en cours et ce qui
attend une décision ; les chantiers terminés sont dans `docs/historique.md`. Lire d'abord `CLAUDE.md`.

## En cours

- Audit de la saisie (demande de l'enseignant du 30.12.2026). Fusionné dans `main` le 30.12.2026 (PR 71) : recherche de compte
  mot par mot (`src/ui/recherche-compte.ts`), aucun compte retenu d'office entre plusieurs, clic sur un compte choisi qui le
  remplace, montants « 4800.- » et « CHF 4800 » acceptés, champs à 16 px et croix à 44 px au doigt. Test d'écran `eleve`
  (« Tab choisit… ») adapté à cette décision, qui remplace celle du 15.11.2026.
  Maquette `saisie-allegee.html` appliquée sur `apercu` (accord du 30.12.2026), l'ordinateur gardant sa grille complète.
  Vérifié : pièces, correction d'une écriture avec TVA, évaluation EVAL- jusqu'à la note, bouclement B1 et B2. Trouvé et
  corrigé : B1 juste annoncée « incomplète ». Tests d'écran adaptés : `saisie-pro` (modèles en saisie rapide), `eleve` et
  `parcours-essentiel` (« Modifier » sur téléphone).
  Balance ouverte par le bouton « Étape suivante » et non plus seule (décision du 30.12.2026).
  Audit du reste (30.12.2026) : les 73 exercices à journal joués (deux après le tri des pièces) avec leur corrigé, tout est juste et le bilan s'équilibre ;
  315 pièces affichées en entier à 1366, 1280 et 390 px (38 factures étaient coupées au téléphone) ; pièce à côté de la grille dès un
  portable de 1280 px ; relevé bancaire de « Papeterie Bonnet » lisible en entier ; 37 modules d'Apprendre joués.
  Reste : essai sur un vrai téléphone ; facturation, budget, salaire et simulateur seulement survolés.
- Audit du parcours de l'élève (demande de l'enseignant du 29.12.2026, « Corrige tout » et publication pour les élèves le
  30.12.2026, fusionné dans `main` le même jour, PR 70) : seules les opérations justes comptent dans l'avancement ; question sur la règle quand débit et crédit sont
  inversés (`questionInversion`) ; saisie resserrée sur téléphone, modèles sous un bouton, raccourcis clavier masqués ;
  consignes « opérations de l'énoncé » ; nom facultatif en entraînement, demandé à l'export (`identite.svelte.ts`) ;
  libellé facultatif en entraînement ; titres sans répétition ; page Apprendre raccourcie, leçons en parties repliées,
  module compté dans son année. Tests d'écran adaptés à ces décisions : `ecran-exercice` (libellé) et `nouveautes` (règle
  des 8 points lue au début de la série). À observer en classe : le nom facultatif sur un ordinateur partagé.
- Nouveau nom « Débit ou Crédit ? », sous-titre « les deux, mon capital » (demande de l'enseignant du 29.12.2026) : logo,
  favicon, PDF, Word, guide et messages ; tests d'écran `eleve` et `enseignant` adaptés au nouveau nom. Fusionné dans
  `main` le 30.12.2026 sur accord de l'enseignant. Le test de contraste de la page Exercices
  (`accessibilite.spec.ts:19`) échouait par moments : fondu du menu mesuré en plein changement, supprimé le 30.12.2026.
- Théorie, clarté (`RELECTURE_THEORIE.md`, accord de l'enseignant du 25.12.2026) : points 1 à 10 appliqués, chapitre
  Marchandises séparé en `marchandises` et `stock`, tests adaptés avec son accord (`tests/theorie.test.ts`,
  `e2e/nouveautes.spec.ts`). Fusionné dans `main` le 25.12.2026 sur accord de l'enseignant (PR 61). Points 11 à 34 fusionnés dans `main` le 25.12.2026 sur son accord (PR 62). EBIT nommé « résultat d'exploitation » partout (choix de l'enseignant du 25.12.2026), fusionné dans `main` le même jour (PR 63). Partie C : section sur les allocations familiales ajoutée au chapitre Salaires le 25.12.2026 (texte accepté), fusionnée dans `main` le même jour (PR 64) ; section sur la LPP, la LAA et les frais AVS ajoutée le 26.12.2026 (texte accepté ; déduction de coordination de 2027, à revoir quand elle change), fusionnée dans `main` le même jour (PR 65) ; section sur les escomptes à accorder ajoutée au chapitre Transitoires le 26.12.2026 (texte accepté), fusionnée dans `main` le même jour (PR 66). Deux phrases sur ce cas ajoutées à la leçon `transitoires-ecritures` (acceptées le 26.12.2026), fusionnées dans `main` le même jour (PR 67). Section « L'écriture d'achat et l'intérêt couru » ajoutée au chapitre Titres (maturité) le 26.12.2026 (texte accepté, règle de l'enseignant : débit de 6952), sur `/apercu/`, pas dans `main`. EN ATTENTE : fusion dans `main` ; règle à confirmer pour l'intérêt couru reçu à la vente d'une obligation ; reste de la partie C de `AUDIT_THEORIE.md`.
- Espace enseignant, éditeur et leçon (points 7 à 9 du second audit, maquette `enseignant-editeur-lecon.html` validée le
  24.12.2026) : fusionné dans `main` le 24.12.2026 sur accord de l'enseignant (PR 60). Tests d'écran `enseignant`, `partage`, `distribution`,
  `simulateur` et `simulateur-en-ligne` adaptés à la nouvelle navigation (accord de l'enseignant du 24.12.2026).
- Audit du reste du site du 24.12.2026 (« Corrige tout ») : fusionné dans `main` le 24.12.2026 sur accord de l'enseignant (PR 59). Faits : boutons de l'onglet
  « Dossiers » dans leur carte ; fiches (répartition, analyse, TVA, budget, stock, débiteurs, créanciers) et listes de l'enseignant
  lisibles sur téléphone ; débiteurs sans défilement de côté dès 701 px ; premier rang lisible à la projection du simulateur ; sujets
  des dossiers PDF à la ligne, totaux sur la dernière page seulement, PDF et Word aux couleurs de la charte ; avertissement
  « corrigé public » en évaluation (`operationsPubliques`) ; fin marquée pour la facturation et le budget sans journal.
  À VALIDER : maquette `enseignant-editeur-lecon.html` (espace enseignant en trois onglets et « Plus », éditeur aux réglages
  repliés, série accessible en haut d'une leçon). Rien n'est programmé avant l'accord de l'enseignant.
- Écran d'exercice, audit du 24.12.2026 (« Corrige tout ») : dix points faits, fusionnés
  dans `main` le 24.12.2026 sur accord de l'enseignant (PR 58). À observer en classe. Défauts : écriture fausse gardée dans la grille, fiche « Bilan d'ouverture »
  ouverte en premier, barre « Étape suivante » et fiches lisibles sur téléphone, libellé réclamé avant « Valider », en-tête
  qui ne sort plus de l'écran. Simplifications (sans maquette séparée : `/apercu/` en tient lieu) : « Valider » visible sans défiler sur un portable, menu
  en étapes et « Plus », fin marquée avec « Exercice suivant », étapes vides retirées, visite qui commence par la première
  écriture. Limite : en évaluation, sans corrigé, les étapes vides restent. Tests : `e2e/ecran-exercice.spec.ts`, `tests/fin-exercice.test.ts`.
- Navigation simplifiée (demande du 23.12.2026 : les élèves ne trouvaient pas les exercices sous « Comptabilité » ; maquette
  `navigation-simple.html` validée le 23.12.2026) : Accueil, Exercices, Cours, Évaluation, Mes dossiers ; fenêtre de départ ;
  accueil raccourci ; page Évaluation sans exercice d'entraînement. Tests d'écran adaptés avec l'accord
  de l'enseignant ; fusionnée dans `main` le 23.12.2026 sur son accord (PR 57). À observer en classe. Les consignes et feuilles déjà
  distribuées citent encore « Comptabilité » : « J'ai reçu un exercice » est sur l'accueil, Exercices et Mes dossiers.
- Apparence claire par défaut (décision de l'enseignant du 11.12.2026), « Comme l'appareil » et « Sombre » au choix,
  préférence existante gardée ; fusionnée dans `main` (PR 55). Renommage du dépôt en TaCompta écarté pour l'instant
  par l'enseignant (l'adresse du site changerait ; il faudrait une redirection depuis l'ancienne adresse).
- Écran d'exercice, nouvelle disposition (proposition A de `exercice-disposition.html`, choisie par Claude sur
  délégation de l'enseignant le 10.12.2026) : bandeau d'opérations en tuiles au-dessus de la saisie, bilan en
  direct en colonne de droite quand la zone atteint 1140 px, barre latérale repliable en icônes (`prefs.menu`,
  repliée par défaut entre 1440 et 1599 px). Fusionnée dans `main` le 11.12.2026 sur accord de l'enseignant (PR 54). À voir : badge
  « Entraînement » qui passe à la ligne à 1440 px avec un long niveau ; petits blocs du bilan sans nom sur téléphone.
- Charte commune Geist (demande du 10.12.2026, maquette validée le 10.12.2026 : `identite-geist.html`, sources
  `docs/identite-geist/` ; remplace « Partie double »). Étapes 1 (charte, polices Geist et Geist Mono, logo « ta »
  + étiquette « COMPTA »), 2 (maquette autonome) et 3 (accueil et interface, compteur « sans-faute d'affilée » en
  entraînement seulement, `src/engine/serie.ts`) commitées sur `apercu` et publiées, puis fusionnées dans `main` le 10.12.2026 à la demande de l'enseignant
  (PR 53).
  À décider : disposition de l'écran d'exercice de la maquette (opérations à gauche, bilan à droite), gardée telle
  quelle faute de place pour la barre latérale ; libellé du compteur ; carte « Votre progression » (notions
  « réussie une fois » ou « confirmée ») face à la carte « Apprendre » qui compte aussi les notions à raviver ;
  « Prochaine étape » vers la théorie ou vers Apprendre. Petits défauts relevés : focus invisible sur `main`,
  focus perdu après la visite guidée, logo de 22 px de haut, cibles de 34 px au toucher au journal, Geist Mono
  appliqué à quelques phrases de l'accueil, vide sous le programme à 1280 px.
- TaCompta, direction « Partie double » (demande du 08.12.2026 ; maquettes `partie-double.html` et
  `tacompta-variantes.html` ; direction, mode sombre adouci, police Bricolage Grotesque, Helvetica dans les PDF et
  adaptation des deux tests d'écran au nom acceptés le 08.12.2026). Étape A (thème, code couleur des côtés, ligne
  d'équilibre, mode sombre avec `ChoixTheme.svelte`) et étape B (nom, logo `Marque.svelte`, favicon, PDF, Word,
  guide, présentation, README, CLAUDE.md, agents) commitées sur `apercu` (8738491), publiées et fusionnées dans `main` le 09.12.2026 à la demande de
  l'enseignant (PR 52). Délai des tests unitaires porté à 15 s (accord du 09.12.2026). Gardés pour
  plus tard : bilan en direct de l'élève sur l'accueil, barre de navigation en bas sur téléphone (rôle de « Plus »).
  À décider : « 1ère CFC » aussi dans l'en-tête des PDF, du Word, de l'accueil et de l'espace enseignant
  (`etiquetteNiveau`, testée) ; titre de l'export de relecture (`tests/relecture.test.ts` attend « Compta PME ») ;
  palette du guide autonome et des fiches imprimées du simulateur. Dépôt GitHub non renommé.
- Fusions dans `main` : PR 49 (salaires de l'option Finances), PR 50 (décisions du 04.12.2026), PR 51 (lot 4,
  formulaire TVA).
- Refonte de la page d'accueil (demande du 29.11.2026 ; maquette `accueil-reference.html` validée le 29.11.2026),
  fusionnée dans `main` le 29.11.2026 sur l'accord de l'enseignant (PR 38) : « Votre année » (1ère CFC, 2ème CFC, option Finances, maturité,
  choix retenu dans `prefs.parcours`) ; programme de l'année d'après le sommaire de la théorie (`src/data/programme.ts`,
  Marchandises repris en 2ème CFC, CREME vol. 3, ch. 22), avec le nombre d'exercices par chapitre et l'état des notions
  d'Apprendre ; portes chiffrées par année ; frise Cycles du Léman (« 1ère CFC », « 2ème CFC ») avec le simulateur ;
  bandeau « Pour les enseignants » visible pour tous ; pied de page factuel, sans lien vers le code (licence non
  décidée). Seuil du test de hauteur sur téléphone relevé de 2400 à 3600 px (accord de l'enseignant). `presentation.html`
  (ancienne page de présentation, orpheline et périmée) remplacée par une redirection vers l'accueil (décision du
  29.11.2026), fusionnée dans `main` (PR 38).
  Retouches du 30.11.2026 (demande de l'enseignant), fusionnées dans `main` sur son accord (PR 39) : mention
  du manuel retirée de l'en-tête du programme ; chaque ligne du programme ouvre son chapitre de théorie.
- Avis du pédagogue (demande du 28.11.2026) : sous-agent `pedagogue` créé et commité ; rapport `AVIS_PEDAGOGUE.md`
  écrit, commité le 29.11.2026 sur l'accord de l'enseignant. Dix actions prioritaires, menées une à une sur `apercu` dans
  l'ordre choisi par l'enseignant. Actions 1 à 5 fusionnées dans `main` le 29.11.2026 à la demande de l'enseignant
  (PR 35) ; actions 6 à 10 à venir.
  Action 1 (29.11.2026) : rabais obtenu en 4209 Déductions obtenues, règle du cours, dans le corrigé de
  Maison Vuilleumier (op. 8), la leçon 6 de 2ème CFC et le générateur TVA d'Apprendre ; 4209 ajouté aux comptes des
  modules `tva-ecritures` et `synthese-cfc2`. 4200 admis en variante de l'op. 8 (décision de l'enseignant du
  29.11.2026) : les copies déjà rendues en 4200 restent justes. Apprendre n'a pas de variantes : 4209 seul. La version
  réservée de Maison Lacroix (hors dépôt, 4200) n'est pas modifiée. Commitée (5027625).
  Action 2 (29.11.2026, commitée) : dans « Synthèse de la 2ème CFC », le chapitre d'une écriture composée n'est
  plus affiché avec la question (consigne « Choisissez le compte de chaque ligne ») ; il apparaît dans le retour
  (« Chapitre : … ») et dans la réponse projetée ; rappel reformulé. Champ `chapitreMasque` du module. Les questions de
  calcul gardent leur intitulé. Commitée (94e352a).
  Action 3 (29.11.2026, commitée) : dans Apprendre, une écriture composée fausse reçoit le « Pourquoi ? » des
  erreurs typiques (`erreurTypique`, textes déjà validés pour le journal) et le raisonnement pas à pas
  (`raisonnementEcriture`, absent pour les comptes correctifs), comme l'écriture simple. Aucun texte nouveau. Deux
  règles restreintes (moteur, valable aussi au journal) : « paiement en charge » seulement si le corrigé crédite une
  liquidité (pas pour un rabais obtenu) ; « charge en investissement » jamais pour un amortissement. Tests ajoutés.
  Action 4 (29.11.2026, commitée) : lien « Revoir la théorie » du journal (`theorie-index.ts`) : thèmes Privé
  (2850) et Achats et ventes à crédit (1100, 2000, 2010), repli sur « Charges, produits et compte de résultat »
  pour les classes 3 à 8 ; créance amortie récupérée (8510 sans immobilisation) vers les pertes sur créances ;
  escompte ou rabais avec TVA en maturité vers le chapitre Intérêts, escomptes et frais d'achat. En 1ère CFC, le
  chapitre générique du journal passe de 85 à 17 opérations sur 122. Tests ajoutés.
  Action 5 (29.11.2026, commitée) : petites corrections de la théorie, dont douze blocs de `CHAPITRES_VALIDES`
  (accord de l'enseignant par le choix de l'action). Art. 957 CO : « dépasse 500'000 francs » et « recettes et
  dépenses ainsi que du patrimoine » (décision « normes suisses » ; texte de Fedlex, état au 01.10.2026) ;
  propriétaire « rémunéré par le bénéfice » ; tableau des types de comptes avec « SF inscrit au » et « Solde »,
  comptes correctifs 3209, 3210, 3805 et 4209 ; trois questions aussi au journal ; notions de 2ème CFC remplacées
  (tableau de l'effet d'une opération) ou marquées dans les chapitres de 1ère CFC ; contraste 1520 / 1521 au chapitre
  Bilan (photocopieuse gardée en 1520, décision de l'enseignant) ; renvoi du chapitre Salaires précisé ; Mme Favre
  devenue Mme Golay (théorie et leçon de 1ère CFC). Vérifié par l'expert-comptable.
  Action 6 (29.11.2026, commitée) : ordre explicite des modules d'Apprendre (`ORDRE_MODULES`) : 1ère CFC dans
  l'ordre du cours, « Classer les pièces » avant la synthèse ; 2ème CFC dans l'ordre des chapitres, livres auxiliaires
  après les créances, déclaration de salaire après les salaires, synthèse en dernier ; maturité dans l'ordre du plan
  d'études MP (1.1 à 9.4). Progression par identifiant : rien n'est perdu. Test ajouté.
  Action 7 (29.11.2026, commitée) : une notion d'Apprendre n'est réussie qu'avec au moins la moitié des écritures
  composées entièrement justes (le prorata reste la règle des points) ; message du bilan de série, guide et CLAUDE.md
  à jour. Notions déjà réussies : rien n'est retiré.
  Action 9 (29.11.2026) : chapitre Transitoires d'après CREME, vol. 3, ch. 23 : les quatre cas avec une
  écriture chacun, le raisonnement en quatre questions, la contrepartie toujours une charge ou un produit, un exemple
  résolu sur un produit (intérêt couru), phrase sur l'extourne corrigée, une question sur un produit reçu d'avance.
  Vérifié par l'expert-comptable. Action 10 (29.11.2026) : paliers des écritures composées d'Apprendre
  d'après la maquette `public/maquettes/paliers-ecritures.html` validée le 29.11.2026 : palier 1 (comptes, inchangé),
  palier 2 (côté et compte), palier 3 (côté, compte et montant d'après un énoncé chiffré, lignes dans n'importe quel
  ordre, 5 centimes de tolérance) pour TVA, amortissements, transitoires, créances et ducroire, salaires. Paliers
  facultatifs : réussite, meilleur score et révision restent au palier 1 ; plus haut palier gardé dans la progression
  (`palier`, champ facultatif : anciennes progressions lues). Tests `tests/paliers.test.ts`.
  Actions 7 à 10 fusionnées dans `main` le 29.11.2026 sur l'accord de l'enseignant (PR 38).
  Action 8 (29.11.2026) : chapitre TVA, section « Rabais, remises et retours avec TVA » (exemple
  achat avec variante retour, exemple vente avec variante retour, 1171 et 2010 pour un investissement, contraste avec
  l'escompte, à retenir), une erreur fréquente, un objectif ; question 648.60 remplacée par une question sur un retour
  d'un client (cinq questions au plus). Vérifié par l'expert-comptable et le pédagogue.
  Escomptes à accorder du palier 3 : ventes de décembre TVA comprise (décision du 04.12.2026, énoncé précisé).
- Reprise des cours de 2ème CFC de l'enseignant (demande du 30.11.2026) : inventaire des ch. 22 à 25 et de la révision
  dans le dossier réservé à l'école (`inventaire-cours-2cfc`). Première reprise (commitée et publiée sur la prévisualisation le 30.11.2026) : exercice du 19 octobre,
  ops 1 à 10, transformé en « Droguerie Mabillard — les quatre cas de transitoires » (2ème CFC, 16 opérations dont l'extourne et le paiement de l'intérêt hypothécaire ; prêts
  hors bilan, prime du véhicule 6200 avec 6300 admis : décisions du 30.11.2026) ; règle des mois de l'enseignant
  ajoutée au chapitre Transitoires (contraste et erreur fréquente). Vérifié par l'expert-comptable.
  Suite (30.11.2026, commitée et publiée sur la prévisualisation ; décisions de l'enseignant : « oui à tout ») : ducroire par utilisation admis
  (`correction.ts`, ajustement de clôture corrigé d'après les utilisations de l'élève, contraste dans le chapitre
  Créances) ; provisions en 2ème CFC (chapitre après Créances, 2600, 2660, 2690 en CFC2, exemple et question impôts
  remplacés par une provision pour litige 8500 / 2660) ; prorata en 2ème CFC (Délices et Mandement au programme) ;
  exercices Quincaillerie Dunand (créances, pour aller plus loin), Épicerie Bonvin (synthèse de clôture d'après CREME
  24.13), Ordinateurs Chevalley (12.c, sans l'op. de rectification) et Maroquinerie Favez (Récit de journalisation) ;
  Apprendre : calcul « transitoire-calcul » (cas, mois, montant) dans le module Transitoires, module
  « Marchandises : rabais, escomptes, frais et stock » avec leçon et calcul de marge brute. Maquette
  `facturation-complements.html` (frais de port, note de crédit, escompte dès la livraison, « Aucune facture » et
  plusieurs crédits) en attente de validation avant le dossier de facturation.
- Reprises, lots A à C (demande du 01.12.2026 : « tous les lots à la suite sans interruption »).
  Lot A : module Apprendre « Documents de vente et paiements » (2ème CFC ; reconnaître un document, mention
  obligatoire qui manque, déroulement d'une vente et d'un achat, payer en sécurité ; leçon) d'après CREME, vol. 3,
  ch. 25, p. 68 à 78 ; théorie : offre (ou devis), règle des quatre yeux, plafonds, contrôle d'exécution, cinq moyens
  de payer. Lot B : exercice « Fleuriste Bovard » (huit transitoires de l'ancien ex. 192, extourne d'ouverture ;
  6900 et 7500 ajoutés), calcul « tableau d'amortissement » sur trois exercices, ducroire à deux taux (5 % suisses,
  10 % étrangers) et phrase de théorie nuancée sur les taux admis par le fisc. Lot C : « Torréfaction Ducret »
  d'après Café Mocca (ec8c12, corrigé du manuel absent, écritures établies et vérifiées par l'expert-comptable ;
  au programme). Librairies Boldi : source introuvable (disque E: absent, pas dans le corrigé CREME). Décisions du
  01.12.2026 : Bovard au programme avec 7500 ; Ducret au programme ; transport sur la facture du fournisseur de
  marchandises en 4270 / 2000 (2010 en variante) ; acompte publicitaire en 6600.
- Module Facturation (demande du 30.11.2026 : niveau professionnel, exercices du manuel CREME, ch. 25). Maquette
  `facturation-module.html` validée le 30.11.2026 (l'élève passe les écritures au journal) ; règles de TVA vérifiées par
  l'expert-comptable (port au taux de la livraison, taux normal si deux taux ; rabais et TVA par taux ; frais de rappel
  soumis à la TVA ; client à l'étranger sans TVA suisse). Étape 1 (commitée et publiée sur la prévisualisation le 30.11.2026) : documents de vente
  (`documents-vente.ts`, `qr-facture.ts`, `pdf/facture.ts`, `DocumentsVente.svelte`), exercice « Animalerie du Rhône »
  d'après ec8c54 ; en évaluation, le document attendu est retiré du fichier de l'élève. Étape 2 (commitée et publiée sur la prévisualisation le 30.11.2026) :
  débiteurs (`Debiteurs.svelte`, `situationDebiteur`, `calculRappel`, `champsDebiteurs`) : encaissements rattachés
  à une facture ou à aucune, situations (note de crédit, plusieurs encaissements, escompte au comptant), rappels avec
  frais TVA comprise (taux normal supposé) et PDF ; exercice « Animalerie du Rhône — contrôle des débiteurs » d'après
  ec8c57. Étape 3 (commitée et publiée sur la prévisualisation le 30.11.2026) : créanciers (`Creanciers.svelte`, `calculCreancier`) : contrôle commande,
  réception et facture, montant dû après note de crédit, escompte dès la facture, la livraison ou la note de crédit,
  ordres de paiement, factures ouvertes au 31.12 ; exercice « Animalerie du Rhône — factures des fournisseurs »
  d'après ec8c58. Étapes 4 et 5 (30.11.2026, faites d'une traite sur demande de l'enseignant, publiées sur la
  prévisualisation) : articles et stock (`ArticlesStock.svelte`, `calculStock`), note de crédit, pièces à traiter
  (`PiecesATraiter.svelte`, ordre de priorité non corrigé), éditeur du module dans l'espace enseignant
  (`EditeurFacturation.svelte` : fichiers de base, documents à établir ; débiteurs, créanciers, stock et pièces en
  données JSON) ; exercices « mouvements et état du stock » (d'après ec8c56) et « situation complète du 15 septembre »
  (d'après ec8c60) ; test d'écran `e2e/facturation.spec.ts`. Décisions de l'enseignant du 30.11.2026 : module en
  2ème CFC ; devis seulement si le plan d'études ou le manuel le demandent (vérifié : le plan d'études CFC dit « créent
  des documents de facturation et des ordres de paiement » ; le manuel CREME, ch. 25, ne fait que classer le devis
  parmi les documents, ec8c53 : pas de devis à établir) ; messages ciblés seulement s'ils apportent quelque chose sans
  surcharger ; pas d'essai avec une application bancaire pour le moment ; priorités : seules les urgences sont corrigées
  (`urgente`, `saisiePieces`) ; depuis le 01.12.2026, une pièce à traiter laissée sans priorité rend l'urgence fausse
  (les pièces « Information » peuvent rester sans numéro). Espace « Facturation » dans le bandeau (maquette
  `onglet-facturation.html` validée le 30.11.2026 : visible pour tous, évaluations dans cet espace, exercices du module
  retirés du catalogue de Comptabilité) : Exercices par étape, Mes documents, Évaluation (publié le 30.11.2026).
  Formulaires de l'éditeur pour pièces, débiteurs, créanciers et stock (`EditeurFacturationAvance.svelte`, 01.12.2026,
  sans maquette à la demande de l'enseignant ; JSON sous « Données brutes » ; `controlerModuleFacturation` bloque
  numéros vides, doublons et renvois orphelins). Restent : messages ciblés (« la TVA porte aussi sur le port ») ;
  lecture du code QR par une application bancaire non encore essayée ; fusionné dans `main` le 01.12.2026 sur l'accord de l'enseignant (PR 41).
- Programme ORFO 23 (demande du 29.11.2026 ; étapes 1 à 4 fusionnées dans `main` le 29.11.2026 sur
  l'accord de l'enseignant, PR 36) : le plan d'études cantonal 2025 et le manuel CREME placent en 2e année
  seulement budget, facturation et paiements ; TVA comptabilisée, clôture et salaires sont dans l'option Finances
  (3e année). Maquette `public/maquettes/parcours-orfo23.html` validée le 29.11.2026, avec les décisions : « Option
  Finances (3e année) » ; « Pour aller plus loin » replié ; rabais, escomptes, stock et marge en « pour aller plus
  loin » en 1ère CFC ; SÀN / SPB par défaut. Étape 1 faite et commitée : parcours des exercices et des chapitres,
  catalogue CFC en trois onglets, Apprendre et Théorie rangés par parcours, SÀN / SPB, guide.
  Étape 2 (29.11.2026, commitée) : textes de 1ère CFC alignés sur CREME, vérifiés par l'expert-comptable :
  SÀN (solde à nouveau) et SPB (solde pour balance, et non « pour bilan ») dans la théorie, les leçons, Apprendre
  et le guide ; V/R pour les charges et les produits ; revenu global du propriétaire dans le chapitre Privé (en
  1ère CFC, seul le résultat passe au Privé) ; tableau « Effet d'une opération » rétabli (amortissement, intérêts).
  À trancher : 1520 (absent du manuel de 1re année, contraste 1520 / 1521 au chapitre Bilan) ; 6800 et 6950 au
  niveau CFC2 dans le plan alors que le manuel de 1re année les cite ; Horlogerie Perrin (option Finances) passe
  5200/2850 et 6900/2850, rémunération du propriétaire classée en maturité.
  Étape 3 (29.11.2026, commitée) : classement revu d'après CREME, vol. 3 (2e année, Partie VIII) : ch. 22
  (marchandises, CAB à marge brute) et ch. 23 (transitoires, provisions et ducroire, amortissements direct ou indirect,
  linéaire ou dégressif) sont au programme commun de 2e année ; ch. 24 budgets, ch. 25 facturation et paiements.
  2ème CFC : 6 exercices au programme, 7 « pour aller plus loin » (prorata, créances douteuses, 8510, salaire du
  propriétaire) ; modules et chapitres Amortissements, Transitoires, Créances ; sections avancées de Marchandises
  « Au programme de 2ème CFC ». Option Finances : TVA comptabilisée, salaires, coûts, synthèses.
  Questions à l'enseignant : groupe Option Finances d'Apprendre ouvert pour un élève de niveau 2ème CFC ; Transports
  Monnier (intérêt couru au prorata) au programme de 2ème CFC ; provisions (vol. 3 : ducroire et entretien) rangées en
  maturité dans le logiciel.
  Étape 4 (29.11.2026, commitée ; contenus choisis par l'enseignant) : exercice « fiche sans journal »
  `facturation-cfc2-cycles-du-leman-mars` (mêmes données que le dossier de maturité) ; modules Apprendre « Budget et
  décompte » et « Factures et paiements » (générateurs `budgetEcart`, `factureCalcul`, `paiementSituation`) et leurs
  leçons ; section « Les documents d'une vente » du chapitre Facturation ; rubrique TVA masquée sans opérations.
  Vérifié par l'expert-comptable et le pédagogue. Niveau C4 ajouté le 29.11.2026 (fusionné dans `main`, PR 37) à la demande de
  l'enseignant : `budgetAnalyse` (poste à examiner, son écart, cause déduite des chiffres pour quantités et prix,
  mesure à recommander ; une question sur trois) et `paiementMesure` (mesure selon la situation, libellés sans
  justification, mesure voisine toujours proposée) ; leçons complétées. Proposé par le pédagogue, non fait : un cas à
  deux factures du même client. L'exemple du chapitre Facturation passe une écriture avec TVA (notion de l'option Finances).
  Manuel de l'option Finances non disponible : contenus E&S gardés.
- Logiciel comptable professionnel (`VISION_LOGICIEL.md`) : V1 à V5 dans `main`. Maquette V6 (variantes par élève,
  `public/maquettes/variantes-eleve.html`) en attente de validation. Import d'un énoncé (demande du 29.11.2026) :
  maquette `public/maquettes/import-enonce.html` validée le 29.11.2026 (pdf.js accepté, OCR des PDF scannés en
  deuxième étape, texte des opérations gardé tel quel, corrigé saisi dans le journal) ; réalisé sur `apercu`, publié
  sur la prévisualisation : `src/engine/import-enonce.ts` (reconnaissance, rattachement aux comptes, contrôle des montants),
  `src/io/lire-document.ts` (Word, LibreOffice, texte, PDF par pdf.js « legacy »), `ImportEnonce.svelte`, montants à
  vérifier dans l'éditeur, guide. Fusionné dans `main` le 29.11.2026 avec les parcours ORFO 23 (PR 36), sur l'accord de l'enseignant. Reste : OCR si demandé.

- Exercices de 1ère CFC tirés des cours de l'enseignant (demande du 01.12.2026) : inventaire des 29 fiches du chapitre
  « exercices » de 1ère CFC (CREME, vol. 1, Partie IV) et propositions (lots A à D) dans le dossier réservé à l'école
  (`inventaire-cours-1cfc/propositions-1cfc.md`). Réponses de l'enseignant du 01.12.2026 : 6800, 6900 et 6950 peuvent
  rester dans les exercices de 1ère CFC sans opération obligatoire sur ces comptes (sens à confirmer) ; petit objet en
  charge mais compte de bilan admis, 1520 ou 1521 admis, logiciel 1521 ou 6570 admis ; produits de location et frais de
  matériaux comme les manuels ; prêt d'un proche 2010 ou 2500 ; exercice de bilan seul permis ; organisation en
  étapes acceptée.
  Lot A fait sur `apercu` : `src/data/exercices-cfc1.ts` (Électro-Service Morand et Bijouterie Lombard,
  bilan seul ; Nettoyages Pittet, Droguerie Vernet, Cordonnerie Baud, comptes de bilan), `tests/exercices-cfc1.test.ts` ;
  `controlerExercice` accepte un exercice sans opération avec la fiche « Bilan d'ouverture » (menu « Fiches » et bouton
  « Ouvrir : Bilan d'ouverture ») ; comptages des tests `parcours-orfo23` et `classement` mis à jour. Vérifié
  par l'expert-comptable et le relecteur (corrections appliquées) ; un exercice sans opération n'a pas de variante
  d'évaluation (`varianteSure`, test `audit2` complété) ; limite connue : son énoncé ne s'imprime pas en PDF. Maquette `public/maquettes/exercices-1cfc.html` (étapes 1 à 4).
  Lot B fait sur `apercu` (01.12.2026, l'enseignant a choisi le lot B avant la maquette) : Épicerie
  Ferreira (9 op.), Chaussures Rey (10 op., caisse 1520 ou 1521, décoration de vitrine 6600 avec 6700 et 1510
  admis), Morel Conseils (13 op., 3400 comme Atelier Lumen, 6800, 6900, 6950 par `comptesAjoutes`, amortissement direct à montant donné)
  dans `exercices-cfc1.ts` ; dossier de pièces Mode Marchand (11 pièces, remise au net, 3209 admis) dans
  `src/data/dossiers/cfc1-cours.ts`. Vérifié par l'expert-comptable et le relecteur (corrections appliquées).
  Lot C fait sur `apercu` (01.12.2026) : Jardins Pasche et Atelier de couture Nguyen (journal seul),
  Fiduciaire Ramseyer, Physiothérapie Aubert (cycle complet), Cabinet médical Keller (comptes tenus jusqu'au 30.11
  par des écritures automatiques R1 à R10, comme une balance de vérification). `varianteExercice` multiplie aussi les
  écritures automatiques. Intérêts créditeurs toujours sous 200.00, même en variante × 3 (impôt anticipé). Vérifié
  par l'expert-comptable et le relecteur (corrections appliquées) : les PDF de l'énoncé et du corrigé impriment les
  écritures déjà passées ; correctif ancien : une variante d'évaluation ne multiplie plus les dates des textes
  (« 31.12.2026 », « au 31.12 », « du 01.07 ») et multiplie les montants à apostrophe typographique.
  Lot D fait sur `apercu` (01.12.2026) : Architecture Dumont, « Pour aller plus loin » (fiche 34) :
  plans 3400, matériaux 4200/3200, loyers encaissés 7500 comme les manuels (règle du cours, décision du
  01.12.2026), crochet d'attelage 1530 (6200 admis). Vérifié par l'expert-comptable et le relecteur (corrections
  appliquées). Comptages : 1ère CFC 22, groupe CFC niveau 1 : 24.
  Questions laissées à l'enseignant : apport du propriétaire 2850 en variante ? caisse enregistreuse en 1510 ? vente
  par carte en 1020/3200 ? ventes d'immobilisations à leur valeur au bilan en 1ère CFC (Pasche, Nguyen) ?
  Corrections du 01.12.2026 (« corrige tout ») : diagnostics `intermediaire` et `annulation` (toujours faux, messages
  propres) ; bouclement noté faux s'il est passé alors que rien n'était à virer ; énoncé et corrigé PDF d'un bilan
  seul (inventaire alphabétique, bilan à compléter sur une page) ; variantes 2850 (apport, Baud, consigne de
  bouclement ajoutée) et 1510 (caisse, Rey). Le prêt hypothécaire passé par la banque reste faux (règle du compte
  intermédiaire) ; ventes d'immobilisations à la valeur au bilan et vente par carte gardées comme les fiches. Maquette `exercices-1cfc.html` validée le 01.12.2026 et appliquée : onglet « 1ère CFC » en quatre étapes
  numérotées (`src/data/etapes-cfc1.ts`, `Accueil.svelte`), « Au programme » pour un exercice sans étape, « Pour aller
  plus loin » inchangé ; la recherche garde l'ancien affichage. Commité (8236705) et fusionné dans `main` le
  01.12.2026 à la demande de l'enseignant (PR 43), site des élèves vérifié.

- Option Finances tirée des cours de l'enseignant (01.12.2026) : inventaire des 9 corrigés (CREME c53, c54, c112,
  c136, c165, c167, c184, c236, exercice Lambert) et propositions dans le dossier réservé
  (`inventaire-cours-finances/propositions-finances.md`). Réponses de l'enseignant : comptes ouverts seulement s'ils
  figurent dans ses corrigés (1176, 6950, 1060) ; escompte avec correction de la TVA admis dans l'option Finances ;
  salaires comme le corrigé c136 ; vente d'immobilisation au programme (c167) ; SA et titres en option Finances ;
  organisation en étapes (maquette `etapes-finances.html`, à valider).
  Lot A (commité ba3e028, fusionné dans `main` le 02.12.2026, PR 44) : Imprimerie Rossetti (intérêts, coupons, dividendes, impôt anticipé ;
  `src/data/exercices-finances.ts`), module Apprendre « Intérêts et impôt anticipé » (générateur `impot-anticipe`,
  leçon). Vérifié par l'expert-comptable et le relecteur (corrections appliquées). Reste : lots B (TVA, escomptes avec
  TVA), C (salaires), D (amortissements et vente), E (SA et titres) ; étapes après validation de la maquette.
  Impôt anticipé d'une raison individuelle : 1176 seul, 2850 non admis (décision du 04.12.2026).
- Facturation plus proche de la pratique (demande de l'enseignant du 01.12.2026, construit sans maquette à sa demande) :
  onglet « Données de base » du module (liste de prix, clients, conditions ; PDF et CSV pour Excel,
  `src/engine/donnees-base.ts`, `DonneesBase.svelte`) ; bons de commande, bulletins de livraison et de retour en PDF
  (`src/pdf/document-recu.ts`) ; articles choisis par « code · désignation ». Relu, corrections appliquées. Commité (ba3e028), fusionné dans `main` le 02.12.2026 (PR 44).
  Pistes suivantes proposées : niveau « contrôle » (facture préparée depuis le bulletin, écarts à trouver) ; fichier
  des fournisseurs dans les données de base.
- Rubrique « Comme en entreprise » (demande de l'enseignant du 01.12.2026, construite sans maquette à sa demande) :
  espace Comptabilité, page `entreprise` (`modes.ts`, `BandeauRubriques.svelte`, `Accueil.svelte`), champ
  `entreprise` des exercices (affichés seulement là côté élève, hors du programme de l'accueil), carte « Comment se
  passe la comptabilité dans une PME ». Premier exercice : Atelier Vélo Gilliéron, relevé bancaire de mars (1ère CFC,
  `src/data/exercices-entreprise.ts`), vérifié par l'expert-comptable et le relecteur. Deuxième exercice (02.12.2026) :
  Papeterie Bonnet, bilan à partir d'inventaires (fiche « Bilan d'ouverture » avec `inventaires` : l'élève tire les
  montants de huit documents ; totaux contrôlés d'après ses propres montants), vérifié et relu. Un exercice sans
  journal ne laisse plus ouvrir par l'adresse ou Ctrl + K une vue hors du menu. Commité (24e8c73). Troisième exercice
  (02.12.2026) : Librairie Mendes, la boîte de pièces de janvier (12 pièces, fiche « Tri des pièces » `src/engine/tri.ts`,
  `FicheTri.svelte` ; journal fermé tant que le tri n'est pas juste ; 7 pièces à comptabiliser). Commité (40b1d3b). Les trois exercices sont fusionnés dans `main` le 02.12.2026 (PR 44), site des élèves vérifié. Entraînement seulement : indice et solution sur un choix faux, pas de variante ni d'évaluation. Quatrième exercice (02.12.2026) : Fleurs Rochat, contrôler les comptes avant de boucler (1ère CFC ; R1 à R12
  passées jusqu'au 28.12, cinq documents de contrôle au 31.12, écarts à comptabiliser, puis bouclement noté ; bénéfice
  16'085.40), vérifié par l'expert-comptable et relu. Mouvements d'un même compte regroupés en un seul
  montant (banque au net, reprise d'un véhicule) justes partout si tous les comptes du corrigé restent (`correction.ts`,
  décision du 02.12.2026 ; bouclement B1 + B2 en une écriture composée admis ; consigne de Ducret op. 7 retirée) ; 6800 et 6900 en 1ère CFC confirmés (02.12.2026) ; tests de comptage passés à 28 et 26 avec accord. Cinquième exercice (02.12.2026) : Épicerie Lachat, les travaux de clôture (2ème CFC ;
  stock 1200/4280, acte de défaut de biens, ducroire 5 %, assurance payée d'avance, charge à payer, amortissement
  indirect, bouclement avec capital en baisse ; bénéfice 24'760.00), vérifié et relu (test de comptage 2ème CFC passé à 21 avec accord). Correction du moteur :
  la note (`notation.ts`) appliquait deux fois l'ajustement du ducroire après une utilisation (réponse juste refusée).
  Lachat (décisions du 02.12.2026) : facture de janvier 6400/2010 admise en variante ; total « Amortissement 2026 »
  retiré du tableau, l'élève calcule les 10 %.
  À venir : versions « pièces » des exercices.
  Sixième à neuvième exercices et règle du transport facturé à part (4270/2010, 2000 admis) : publiés sur la
  prévisualisation et fusionnés dans `main` le 03.12.2026 à la demande de l'enseignant (PR 48), site des élèves vérifié.
  Évaluations notées (03.12.2026, hors dépôt, dossier réservé à l'école) : huit évaluations en versions A et B, dont
  deux de l'option Finances (salaires d'après le corrigé c136, TVA d'un trimestre d'après le c112) ; les quatre
  évaluations CFC rapprochées des fiches du cours ; vérifiées par l'expert-comptable. À reporter dans
  `.claude/rules/comptabilite.md` (ligne des salaires) : conventions du c136 validées le 03.12.2026 pour l'option
  Finances (allocation familiale versée avec le salaire au débit de 2172 ; retenue LAA AANP au crédit de 5270, prime
  5270/1020 ; frais d'administration AVS ; LPP sur le salaire coordonné ; frais non soumis dans 5200).
  Sixième et septième exercices (03.12.2026, propositions validées par l'enseignant) :
  Comptoir Berthoud, les pièces de marchandises de mars (2ème CFC ; 12 pièces : transport 4270, retour, rabais et
  escompte obtenus et accordés, retour d'un client, frais de ventes, prélèvement ; contrôle final des factures
  ouvertes ; rabais obtenu en 4200 et transport en 2010 admis), vérifié par l'expert-comptable, quatre corrections
  appliquées ; Sport Brunner, les factures à contrôler (vérifié par l'expert-comptable et relu) (2ème CFC ; fiche « Contrôle des factures », genre `factures`
  de la fiche de tri `src/engine/tri.ts`, sans maquette à la demande de l'enseignant ; six factures comparées à la
  commande, au bulletin de livraison ou à l'offre : conforme, quantité, prix, calcul, remise oubliée, doublon ;
  factures comptabilisées telles que reçues, puis quatre notes de crédit, 4209 admis en variante pour les corrections
  de facture, décision du 03.12.2026 ; dettes fournisseurs 10'405.00). Tests de
  comptage passés à 30 et 23 (un exercice de plus chacun, accord de l'enseignant du 03.12.2026).
  Huitième et neuvième exercices (03.12.2026, propositions validées par l'enseignant, option Finances) :
  Salon Ferreira, les salaires de novembre (version A, le mois : un coiffeur au mois avec avance, une coiffeuse à
  l'heure d'après le relevé des heures, retenues à calculer, charges de l'employeur avec allocations familiales 2172,
  paiement des trois caisses ; dettes sociales égales aux factures, puis soldées) ; Fromagerie Vuagnat, le décompte TVA
  du 3e trimestre (écritures récapitulatives R1 à R8 aux taux de 2,6 % et 8,1 %, formulaire de l'AFC, décompte
  2200/1170, 2200/1171, 2200/2205, paiement ; comptes de TVA soldés). Test de comptage de l'option Finances : 9 → 11
  (accord de l'enseignant du 03.12.2026).
  Écran TVA : « Décompte de TVA d'après les soldes actuels » masqué quand le formulaire de l'AFC est demandé
  (décision du 04.12.2026, `Tva.svelte`).
  Frais bancaires : 6500 admis en variante de 6900 (décision du 04.12.2026) dans les six opérations de frais
  (Vélo Gilliéron, Fleurs Rochat, Lémantec, Terroirs du Monde avec intérêts en 6900, Zufferey, Optique Rhône).
- Liste des exercices : blocs repliés par défaut dans tous les onglets et espaces, ouverts pendant une recherche
  (demande de l'enseignant du 01.12.2026, `Accueil.svelte`) ; test d'écran `eleve.spec.ts` adapté (ouvre l'étape).

## Prochaine étape

- Feuille de route `VISION_LOGICIEL.md` : V1 à V5 fusionnées dans `main` le 27.11.2026 (PR 31). V6 (variantes par
  élève) et suivantes : sur maquette, quand l'enseignant le demandera.

## En attente d'une décision de l'enseignant

- Audit comptable de la théorie (24.12.2026, `AUDIT_THEORIE.md`) : parties A et B appliquées, escompte avec TVA ajouté à
  l'option Finances, « ACE » partout. À trancher : manques (partie C, textes à soumettre), frais
  d'augmentation de capital (partie D).
- Droits de publication des contenus construits sur les manuels, puis licence du dépôt.
- Relecture guidée des contenus « à relire » (décision du 27.11.2026) : l'expert-comptable vérifie un lot, puis
  l'enseignant ne tranche que les points qui demandent son avis ; la mention tombe lot par lot, à son accord. Lots :
  1. erreurs typiques et bilan par notion ; 2. modules d'écritures de 2ème CFC et de maturité ; 3. modules de calcul
  (plan d'études complet) ; 4. formulaire TVA ; 5. leçons de 1ère CFC ; 6. leçons de 2ème CFC et option Finances ;
  7. leçons de maturité ; 8. refonte de l'interface ; 9. propositions jamais validées et points de maturité
  ci-dessous.
  Lot 1 fait le 27.11.2026, fusionné dans `main` sur l'accord de l'enseignant (PR 33) : six défauts corrigés (écriture inversée sans explication de confusion,
  encaissement et amortissement sous condition, « Cette opération concerne », phrase du ducroire, 2205 hors de la
  notion TVA) ; notions rangées par nature, salaire de 1ère CFC en « Charges et produits », notion « Intérêts et frais
  bancaires » en maturité, « moyen de paiement » renvoyé au chapitre Bilan ; texte 1170 / 1171 gardé ; pas de
  nouvelle erreur typique. Consigne de l'enseignant : suivre ce que font les manuels du cours.
  Lot 2 fait le 28.11.2026, fusionné dans `main` avec le lot 3 (PR 34) : réponse juste acceptée quand deux montants d'un même côté sont égaux
  (moteur et affichage d'Apprendre), intérêt couru remplacé par les salaires dus au 31.12 en 2ème CFC, « réserves
  libres », réserve légale à 5 % du bénéfice ; produits transitoires ajoutés d'après le manuel (3209 / 2300 et
  1300 / 6950), 6950 ouvert dès la 2ème CFC ; « LPP (montant donné par la caisse) » dans Apprendre (la démo de
  2ème CFC garde « LPP 4 % ») ; rabais obtenu avec TVA ajouté (opération 8 de Maison Vuilleumier) ; synthèse renommée
  « Synthèse de la 2ème CFC », objectif reformulé.
  Lot 3 (modules de calcul) fait le 28.11.2026, fusionné dans `main` (PR 34) : aucune erreur comptable ; taux AVS/AC 2026, droit de timbre 0,075 %
  (art. 16 et 17 LT), art. 725a et 725b CO et seuil de 200 francs de l'impôt anticipé (art. 5 LIA) confirmés, lus sur
  une copie non officielle (à recontrôler sur Fedlex) ; analytique : arrondis écrits dans l'énoncé, calcul sans arrondi
  accepté ; changement de méthode dans le sens du manuel (indirecte → directe, question, leçon et module) ; seuil de
  200 francs et « intérêt créancier » ; « situation la plus grave » pour la perte de capital ; base du droit de timbre
  précisée ; vocabulaire et deux décimales du manuel (cadence de rotation des stocks, durée moyenne de stationnement,
  rendements). Questions non tranchées (l'enseignant a demandé la fusion avant) : alléger les prix à rebours (lignes
  « 0 % ») et écrire « signe − si négatif » (free cash-flow, fonds propres) ; formulation de la question 1 des normes
  (« groupes non cotés à l'étranger »). La théorie (chapitre Seuil) et la leçon de maturité gardent « rotation du
  stock » et « durée de stockage » (leçon à revoir au lot 7).
  Lot 4 (formulaire TVA) fait le 06.12.2026 : l'expert-comptable a comparé le formulaire au décompte en ligne de l'AFC
  (méthode effective) ; les trois corrigés concordent (chiffre 500 = solde du décompte au journal). Corrigé : calcul
  par pièce (une vente ou un escompte décomposé faussait tout le formulaire), ventes à plusieurs taux et taux faux
  (399 égale toujours le 2200), période du décompte, libellés officiels mot pour mot, référence au décompte en ligne
  (le 0550 est la concordance annuelle), consigne « chiffres d'affaires hors TVA ». Décisions de l'enseignant du
  06.12.2026 : impôt des comptes et impôt de l'AFC admis tous les deux (303/313/343, 399, 500, 510) ; formulaire
  corrigé en formative après « Terminer » (déjà le cas, jamais noté) ; simplifications du cours gardées et écrites
  dans la consigne. Tests ajoutés (Fromagerie Vuagnat, pièce décomposée, deux taux, période, impôt de l'AFC).
- Propositions jamais validées : valeurs `niveau_min` du plan comptable ; classement des exercices.
- Théorie de maturité, à confirmer : impôt anticipé sur l'intérêt d'un compte courant (1176 / 6950) ; droit de
  timbre 0,075 % ; art. 725a et 725b CO.
- Méthode au brut en 2ème CFC (aujourd'hui option d'exercice seulement).
- Rappels de clôture par année (phase V5) : liste à fournir par l'enseignant.
- Parcours Apprendre : correspondance avec le plan de formation (document officiel à fournir) ; masquer certaines
  rubriques en 1re année.
- Amélioration de l'interface, étape 4 : vérification Lighthouse sur le site publié, à faire.
- Retours des collègues (fichier « Exporter mes remarques » de l'onglet Relecture) : à appliquer quand ils arrivent.
- Impression des énoncés depuis la liste (demande de l'enseignant du 02.12.2026, sans maquette à sa demande) : bouton
  « Imprimer l'énoncé » dans la barre de l'exercice choisi (`Accueil.svelte`), panneau `ImprimerExercice.svelte` chargé
  à la demande ; corrigé seulement avec l'espace enseignant déverrouillé ; exercice reçu par fichier : énoncé sans code
  papier. Les exercices sans journal (Facturation, Budget, `estSansJournal`) s'impriment aussi : situation, consignes,
  données de base et documents à établir (numéro et consigne seulement). Relu, corrections appliquées. Fusionné dans `main` le 02.12.2026 (PR 45), site des élèves vérifié.
  Non imprimé : les étapes débiteurs, créanciers, stock et pièces du module Facturation (faites dans le logiciel).
- Comparaison avec lacompta.ch (02.12.2026) : cours en ligne et Journalizer (environ 70 exercices de journal, correction
  à la fin, passage par un compte intermédiaire accepté ; licence sans modification). Idée retenue à la demande de
  l'enseignant : en fin de chapitre de théorie, « D'autres exercices sur ce chapitre » (`exercicesDuChapitre`,
  `programme.ts` ; quatre au plus, sans répéter « Pour s'exercer », classés par nombre d'opérations du chapitre ; un
  clic choisit l'exercice dans la liste, `etat.exerciceCible` ; année du lecteur, au moins deux opérations ou le quart de l'exercice, caché pendant une évaluation). Relu, corrections appliquées. Fusionné dans `main` le 02.12.2026 (PR 45), site des élèves vérifié. Idée en attente : une entreprise fil rouge
  dans les exemples de la théorie (contenu à soumettre chapitre par chapitre).

## Sorties de la page pendant une évaluation (02.12.2026)

- Publié sur la prévisualisation puis fusionné dans `main` le 02.12.2026 (PR 46, avec Fleurs Rochat, Épicerie Lachat
  et les écritures composées), sur accord de l'enseignant.

- Maquette `public/maquettes/sorties-evaluation.html` validée le 02.12.2026 (toutes les évaluations, notées et
  formatives ; seuil 2 s ; compteur visible ; plein écran facultatif). Réalisé : `src/engine/sorties.ts`,
  `SuiviSorties.svelte` (message au retour, plein écran quitté), compteur « Sorties » dans l'en-tête, avertissement et
  bouton plein écran sur « Votre mission », champ `sorties` de la copie (absent = « Non enregistré »), colonne et CSV de
  la synthèse des copies ; tests `tests/sorties.test.ts`. Limites : pas de blocage possible, téléphone
  invisible. Après relecture : transitions dans `transitionSortie` (moteur, testées) ; suivi monté à la racine (continue
  sur l'accueil, la théorie, Apprendre et le guide), message dans `AlerteSorties.svelte` ; fenêtre « Enregistrer sous »
  de l'export ignorée ; évaluation ouverte dans un autre onglet : avertissement « Recharger la page » et plus aucune
  écriture des sorties dans cet onglet ; reprise d'une copie : sorties réunies sans doublon, `suiviPartiel` si la copie
  n'avait pas de suivi ; compteur court sur téléphone. Théorie, Apprendre et autres dossiers fermés pendant une
  évaluation en cours (décisions de l'enseignant du 02.12.2026, `etat.retenuParEvaluation`) ; fin d'une évaluation
  notée par « Terminer l'évaluation » après l'export de la copie (`evaluationRendue`, saisie verrouillée, solutions
  jamais montrées). Énoncé papier en évaluation (code EVAL-, maquette
  `enonce-papier-evaluation.html` validée le 02.12.2026 : préfixe, toujours notée, copie sans préfixe signalée)
  réalisé, tests `tests/papier-evaluation.test.ts`, test d'écran `e2e/evaluation-fermee.spec.ts`. Après relecture :
  changement de nom d'élève retenu pendant une évaluation ; remise gardée à la reprise d'une copie et code papier déjà
  rendu refusé ; « Recommencer » masqué après la remise ; préfixe reconnu seulement avec séparateur ; code EVAL refusé
  dans l'éditeur ; « Terminer » demande un nouvel export après une sortie. Limite : un élève qui vide le stockage de
  son navigateur peut refaire l'évaluation (rien ne le détecte dans le navigateur ; l'heure d'export le montre). Échap quitte le plein écran (écrit dans le guide).

## Énoncé en Word et guide de l'évaluation (02.12.2026)

- Commité (b9bf42b), publié sur la prévisualisation le 02.12.2026, fusionné dans `main` le 03.12.2026 sur l'accord de
  l'enseignant (PR 47), site des élèves vérifié.

- Demande de l'enseignant du 02.12.2026 : énoncés téléchargeables en Word (mise en page du PDF parfois fautive, PDF
  non modifiable) et guide pour faire passer une évaluation et suivre les élèves.
- Réalisé : `src/pdf/word.ts` (document .docx minimal, archive faite par `src/io/zip.ts`, sans dépendance nouvelle),
  `src/pdf/dossier-word.ts` (`genererWordDossier`, même contenu que `genererPdfDossier` : code, situation, consignes
  communes `consignesEnonce`, bilan d'ouverture, écritures déjà passées, opérations, une pièce par page dans un cadre ;
  bilan seul et fiches sans journal comme le PDF). Bouton « Énoncé modifiable (Word) » à côté de « Imprimer l'énoncé
  (PDF) » dans `ImprimerExercice.svelte` (sans maquette : un bouton à côté d'un bouton existant). Tests
  `tests/dossier-word.test.ts`. Guide : section enseignant « Faire passer une évaluation et suivre les élèves ».
- Ouverture dans Word confirmée par l'enseignant le 02.12.2026 (exemple Épicerie Lachat, énoncé d'évaluation).
