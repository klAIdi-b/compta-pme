# Avis d'un pédagogue sur la théorie et les exercices

Date : 28.11.2026. Commit relu : `372ab77` (branche `apercu`).

**Méthode.** Le sous-agent `pedagogue` (`.claude/agents/pedagogue.md`, lecture seule) a été lancé deux fois, chaque fois
avec un contexte neuf : une relecture de la théorie (30 chapitres de l'onglet Théorie, exportés en texte par script),
une relecture des exercices (45 exercices fournis, dossiers de pièces, 99 générateurs, 32 modules Apprendre et leurs
questions). Consigne : ne lire aucun rapport d'audit avant d'avoir rendu ses constats. Les recommandations qui
touchent une règle comptable ont été vérifiées par le sous-agent `expert-comptable` (essais avec le moteur, textes
de loi). Deux constats critiques ont été contrôlés dans le code par l'orchestrateur. Aucun fichier de l'application
n'a été modifié.

**Suites données (29.11.2026).** Actions 1 à 5 faites et fusionnées dans `main` (PR 35) ; action 6 (ordre des modules)
fusionnée avec les parcours ORFO 23 (PR 36). Pendant l'action 6, l'enseignant a fait vérifier le plan d'études cantonal
2025 et le manuel CREME : la « 2ème CFC » du logiciel a été réorganisée en 1ère CFC, 2ème CFC et option Finances, ce qui
change le cadre de plusieurs constats (T1, T6, T10 et les exercices de « 2ème CFC », désormais de l'option Finances ou
de la 2ème CFC selon le volume 3). Contenus nouveaux de 2ème CFC et niveau C4 fusionnés (PR 36 et 37). Actions 7 à 10
et les constats « Ensuite » restent à choisir. Le détail est dans `TRAVAIL_EN_COURS.md`.

**Notation.** T1 à T16 : constats sur la théorie. E1 à E15 : constats sur les exercices. « Expert » : avis du
sous-agent expert-comptable (exact, exact avec réserve, inexact).

**Comptages de départ.** Théorie : 9 chapitres en 1ère CFC, 8 en 2ème CFC, 13 en maturité, de 372 à 1'402 mots,
127 questions d'auto-vérification. Exercices : 1ère CFC 9 exercices (122 opérations), 2ème CFC 19 (228), maturité 17
(191), tous en entraînement. Apprendre : 32 modules (8, 10, 14), 32 modèles d'écritures simples, 44 générateurs
d'écritures composées, 23 générateurs de calculs.

---

## 1. Synthèse

La structure est saine : chaque chapitre suit le même gabarit (objectifs, termes, exemple résolu, cas contrastés,
erreurs fréquentes, questions masquées), Apprendre repose sur la récupération et l'espacement, et le journal donne
un retour précis et gradué. Les faiblesses sont surtout des écarts entre ce que la théorie enseigne et ce que les
exercices demandent ou acceptent, et des aides qui restent en place trop longtemps.

**1. Une règle enseignée est corrigée fausse (T2).** La théorie passe un rabais obtenu en 2000 / 4209 ; l'exercice
de 2ème CFC Vuilleumier (op. 8) et la leçon de 2ème CFC passent 4200. L'expert l'a vérifié par essai : la réponse
conforme au cours est refusée. À corriger en premier, effort faible.

**2. La synthèse de 2ème CFC donne la réponse à sa propre question (E1).** Son objectif est de reconnaître de quel
chapitre relève une opération ; chaque question affiche ce chapitre (« TVA · choisissez le compte de chaque ligne »).
Le seul module qui mélange les notions perd ce qui fait l'intérêt du mélange. Effort faible.

**3. En 2ème CFC et en maturité, les écritures composées d'Apprendre restent entièrement échafaudées (E2, E3, E4).**
Côtés, montants et nombre de lignes sont toujours donnés ; l'élève ne choisit que les comptes. Une notion peut être
« réussie une fois » sans une seule écriture entièrement juste, et une erreur n'y reçoit aucune explication, alors
que le moteur a déjà les explications des erreurs typiques de 2ème CFC. Rien ne fait le pont avec les exercices
complets, où rien n'est donné.

**4. Des notions de 2ème CFC manquent dans la théorie ou y sont incomplètes (T1, T3).** Le chapitre TVA ne traite ni
les rabais, ni les remises, ni les retours avec correction de la TVA, que le cours prévoit en 2ème CFC et que
l'exercice Vuilleumier demande. Les transitoires n'ont aucun exemple résolu sur un produit, et une phrase d'erreur
n'est vraie que pour une charge à payer (confirmé par l'expert).

**5. L'élève est mal orienté (T4, T13, E5).** « Revoir la théorie » renvoie 70 % des opérations de 1ère CFC vers le
chapitre générique du journal et envoie la récupération d'une créance amortie vers les amortissements ; le lien vers
un module ouvre Apprendre sans ouvrir le module ; l'ordre des modules contredit les prérequis (« Classer les
pièces », censé venir avant toute écriture, arrive en dernier en 1ère CFC ; « Les classes » vient après Sociétés en
maturité).

---

## 2. Théorie : constats détaillés

### Chapitres de 1ère CFC

**T2. Le rabais obtenu ne prend pas le même compte dans la théorie, la leçon et l'exercice.** Critique, effort faible.
- Où : `theorie-cfc1.ts` l. 600 (contraste « Un retour / Un rabais »), `theorie.ts` l. 776 à 791 ;
  `exercices-manuel.ts` l. 261 (Vuilleumier, op. 8) ; `lecons-cfc.ts` l. 92 à 102 (leçon 6).
- Preuve : théorie `s('2000', '4209', 300)` ; corrigé `D('2000', 648.6), C('4200', 600), C('1170', 48.6)`.
- Fondement : cohérence entre l'enseignement et l'évaluation ; un retour contradictoire ruine la confiance dans la
  règle (solidement établi).
- Recommandation : aligner le corrigé et la leçon sur 4209, règle du cours.
- Expert : **exact, erreur critique.** Règle `.claude/rules/comptabilite.md` l. 32 (« 3209 accordées, 4209
  obtenues ») ; Cave des Eaux-Vives op. 16 l'applique déjà. Essai : avec 4209, `diagnostiquer` rend `compte_classe`.
  Correction proposée : `C('4209', 600)` et « Déductions obtenues 600.00 » dans la leçon. Une variante admise en 4200
  est défendable en pratique : à vous de l'accepter ou non. Montants justes (648.60 × 8,1 / 108,1 = 48.60).

**T5. La confusion 1520 / 1521, règle explicite du projet, n'est traitée nulle part.** Important, effort faible.
- Où : aucun chapitre ; candidats : `credit` (à côté du contraste 2000 / 2010) ou `bilan`.
- Preuve : « 1520 » et « Machines de bureau » n'apparaissent dans aucun texte de théorie ; les exercices utilisent
  1520 six fois et 1521 vingt et une fois ; la liste déroulante montre les deux.
- Fondement : cas contrastés pour deux catégories voisines (établi, nuancé).
- Recommandation : un bloc contraste « 1520 / 1521 » avec un exemple chacun et une question discriminante.
- Expert : **exact.** Exemples sûrs : 1520 calculatrice, machine à affranchir, destructeur de documents ; 1521
  ordinateur, écran, serveur, imprimante. Cas limite à trancher : la leçon de 1ère CFC (`lecons-cfc1.ts` l. 299)
  range une photocopieuse en 1520, alors qu'un appareil multifonction en réseau imprime.

**T6. Des chapitres de 1ère CFC citent des notions de 2ème CFC.** Important, effort faible.
- Où : `resultat` (« Amortissement des machines », « Intérêts reçus sur le compte bancaire ») ; `marchandises`
  (pertes sur créances, 3805) ; `bilan` (« actifs transitoires ») ; `cadre-legal` (« écritures de régularisation »).
- Fondement : n'afficher que ce qui sert au niveau (charge cognitive, solidement établi ; règle du projet).
- Recommandation : remplacer par des opérations de 1ère CFC (vente à crédit pour un produit sans encaissement) ou
  marquer « vu en 2ème CFC ». Blocs validés : à vous soumettre.

**T7. Le chapitre Comptes a un tableau des soldes ambigu et deux méthodes de raisonnement.** Important, effort faible.
- Où : `comptes`, tableau « Les quatre types de comptes » (`theorie.ts` l. 398 à 404) ; `journal`, « Lire et
  rédiger une écriture ».
- Preuve : colonne « Solde final » : « au crédit » pour l'actif, alors que la section suivante dit « solde
  débiteur » ; `comptes` enseigne trois questions, `journal` dit « posez-vous deux questions » ; produits « classes 3
  et 8 ».
- Fondement : une seule procédure pour les novices (charge cognitive, solidement établi).
- Recommandation : colonne « SF inscrit au », mention du solde débiteur ou créditeur ; trois questions partout ;
  une note sur les comptes correctifs (3209, 4209).
- Expert : **exact avec réserve.** Produits aussi en classes 6 et 7 (6950 en 2ème CFC, 6952 et 7500 en maturité) ;
  en 1ère CFC seuls des produits de classe 3 sont ouverts. Proposition : « surtout classe 3 ; aussi 6, 7 et 8 ».

**T8. Deux versions de la règle légale de tenue de la comptabilité.** Confort, effort faible.
- Où : `theorie.ts` l. 106 (« dépasse 500'000 francs »), l. 188 et `theorie-cfc1.ts` l. 113 (« atteint ») ;
  `bilan` l. 190 (« recettes et des dépenses » sans le patrimoine).
- Fondement : éviter une redondance non identique (solidement établi).
- Recommandation : un seul énoncé, dans le 1er chapitre, auquel `bilan` renvoie.
- Expert : **exact.** Art. 957 CO, texte français : « supérieur à 500 000 francs » ; al. 2 : « recettes et des
  dépenses ainsi que du patrimoine ». La version allemande dit « mindestens » : conseil « dépasse », comme le texte
  français, à votre décision. Texte officiel Fedlex non lu (reproduction lue le 28.11.2026).

**T9. Le chapitre Privé contredit, sans le signaler, ce qu'apprend la maturité.** Confort, effort faible.
- Où : `prive`, 1er paragraphe (`theorie.ts` l. 660) ; `proprietaire` [MP] (salaire 5200 / 2850).
- Preuve : « Le propriétaire d'une raison individuelle ne reçoit pas de salaire de son entreprise ».
- Fondement : éviter une conception qu'il faudra déconstruire (établi).
- Expert : **exact.** Formulation proposée : « Le propriétaire d'une raison individuelle n'est pas un employé de son
  entreprise : il est rémunéré par le bénéfice. Pour ses besoins, il prélève de l'argent ou des biens (débit de
  2850 Privé). » En maturité, ajouter qu'on peut comptabiliser un salaire du propriétaire, écriture interne.

**T10. Le chapitre Marchandises est trop dense pour un seul chapitre.** Important, effort moyen.
- Où : `marchandises`, 12 sections, environ 1'350 mots, 4 tableaux d'écritures, 2 exemples, 5 questions.
- Preuve : quatre comptes, retours, rabais, remises, escomptes, frais, prélèvements, variation du stock, résultat à
  deux degrés, CAB, CAN, PRAMA, PRAMV, inventaire. Seul contraste : retour / rabais ; rien n'oppose rabais et
  escompte (écriture composée au paiement).
- Fondement : découper une notion complexe (solidement établi) ; cas contrastés (établi, nuancé).
- Recommandation : deux chapitres, comme pour `credit` et `prive` (« Achats, ventes, déductions et frais » ; « Stock,
  marge brute et compte de résultat à deux degrés »), un contraste rabais / escompte, des questions après chaque
  partie.

**T16. Le chapitre Bilan garde un nom de personne que l'exercice lié a changé.** Confort, effort faible.
- Où : `bilan`, « Des inventaires au bilan » ; `comptes`, « Raisonner en trois questions ».
- Preuve : « Mme Favre ouvre une agence d'événements », alors que l'exercice lié est `exercice-cfc1-golay-evenements`.
- Recommandation : Mme Golay, ou un nom neutre (cohérence, et transformation des contenus tirés des manuels).

### Chapitres de 2ème CFC

**T1. Les rabais et remises avec correction de la TVA n'ont aucune théorie en 2ème CFC.** Critique, effort moyen.
- Où : chapitre `tva` (`theorie.ts` l. 1035 à 1167, `theorie-cfc2.ts` l. 18 à 130). Seul traitement : `interets`
  [MP], « Escomptes et rabais ».
- Preuve : `CLAUDE.md` les prévoit en 2ème CFC ; Vuilleumier op. 8 et la leçon 6 les demandent ; le chapitre
  `facturation` calcule l'escompte sur le TTC sans donner l'écriture.
- Fondement : prérequis et exemple résolu avant la pratique (solidement établi).
- Recommandation : une section « Rabais, remises et retours avec TVA » (un exemple achat, un exemple vente, deux
  questions), avec un contraste qui dit ce qu'on fait de l'escompte en 2ème CFC.
- Expert : **exact.** Écritures au net, 8,1 % : rabais ou remise obtenu 2000 / 4209 + 1170 ; retour au fournisseur
  2000 / 4200 + 1170 ; rabais ou remise accordé 3209 + 2200 / 1100 ; retour d'un client 3200 + 2200 / 1100 (1171
  pour un investissement ou une autre charge). Aucun exercice de 2ème CFC ne passe d'escompte en présence de TVA ;
  écrire un escompte « avec TVA mais sans correction » serait faux fiscalement (art. 41 LTVA, texte non lu) : en
  2ème CFC, la TVA doit rester hors de l'énoncé, ou l'escompte attendre la maturité.

**T3. Transitoires : aucun exemple sur un produit, une phrase d'erreur inexacte.** Important, effort moyen.
- Où : `transitoires`, « Principe », « Extourne au 1er janvier » ; erreur fréquente `theorie-cfc2.ts` l. 258.
- Preuve : 612 mots, un seul exemple résolu, tous les exemples sur des charges ; le dossier lié École Babel contient
  un produit reçu d'avance (`S('3400', '2300', 6000)`) ; l'extourne parle du « loyer de décembre » alors que les
  exemples portent sur l'assurance et l'électricité ; « Sans extourne […] la charge est comptée à double ».
- Fondement : cas contrastés (établi, nuancé) ; exemples résolus (solidement établi).
- Recommandation : grille 2 × 2 (charge ou produit ; payé d'avance ou pas encore payé) avec l'écriture de chaque
  case, un exemple résolu sur un produit, extourne accordée à ses exemples, phrase corrigée.
- Expert : **exact.** Phrase proposée : « Sans extourne, le compte transitoire reste ouvert et le résultat de
  l'année suivante est faux : une charge ou un produit y manque (montant payé ou reçu d'avance) ou y est compté deux
  fois (montant à payer ou à recevoir). » Quatre écritures justes (`theorie.ts` l. 1290 à 1293). Exemples sûrs :
  intérêts courus 1300 / 6950 ; écolages reçus d'avance 3400 / 2300 (3400 à ouvrir par `comptesAjoutes`). À vous
  soumettre : les « escomptes à accorder » (3209 / 2300) sont rangés parmi les produits reçus d'avance
  (`comptabilite.md` l. 37, `apprendre.ts` l. 253) ; l'écriture est juste, le classement discutable (usage E&S).

**T14. Le chapitre Salaires mélange deux exemples chiffrés.** Confort, effort faible.
- Où : `salaires`, « Du brut au net » (6'200.00, net 5'493.20) et « Comptabilisation » (6'000.00, net 5'316.00),
  puis « le salaire ci-dessus ».
- Fondement : attention partagée, un seul cas suivi (solidement établi).
- Recommandation : un seul cas à 6'200.00 partout (écritures à recalculer et à faire vérifier par l'expert).

### Chapitres de maturité

**T11. Des chapitres se recouvrent avec des noms et des formules différents.** Important, effort moyen.
- Où : `resultat-degres` et `analyse` ; `flux` et `analyse` ; `couts` [CFC2] et `seuil` ; `couts` et
  `analytique` ; `interets`, « Frais d'achat », qui répète `marchandises`.
- Preuve : EBIT « résultat économique » (`theorie.ts` l. 2136) et « résultat d'exploitation » (l. 2285) ; degré
  « Résultat net d'exploitation » absent d'`analyse` ; cash-flow « bénéfice + amortissements + provisions » (l. 2339)
  contre flux après variation du fonds de roulement (l. 2171) ; « cash flow » et « cash-flow ».
- Fondement : redondance et incohérence terminologique (solidement établi).
- Recommandation : une seule cascade de référence dans `resultat-degres`, vers laquelle `analyse` renvoie ; deux noms
  distincts pour les deux cash-flows ; une seule graphie ; `couts` présenté comme rappel en maturité.
- Expert : **exact avec réserve.** « Résultat d'exploitation » est la traduction courante de l'EBIT ; le degré de
  la l. 2137 devrait alors être renommé. Les deux cash-flows sont défendables : « cash-flow » (capacité
  d'autofinancement) et « flux de trésorerie d'exploitation ». La définition de référence est votre décision ;
  intitulés du plan PME et Swiss GAAP RPC 4 non vérifiés, à confronter au manuel F&C.

### Tous niveaux

**T4. « Revoir la théorie » renvoie surtout au chapitre générique, parfois au mauvais.** Important, effort faible.
- Où : `theorie-index.ts`, `THEMES` et `chapitrePourComptes`.
- Preuve (45 exercices simulés) : en 1ère CFC, 85 opérations sur 122 renvoient à `journal` ; `credit`, `prive`,
  `resultat` et `bilan` ne sont jamais proposés, même pour les sept opérations en 2010 de Golay Événements ; un
  escompte avec TVA en maturité renvoie à `tva`, qui n'en parle pas.
- Fondement : retour qui dit quoi revoir (solidement établi).
- Recommandation : thèmes `credit`, `prive`, `resultat` ; cas 1020 / 8510 vers `creances` ; 3209 ou 4209 avec TVA
  vers la section de l'escompte ; un test sur quelques opérations types.
- Expert : **exact.** 8510 Produits exceptionnels ; essai : 1020 / 8510 renvoie à `amortissements`. Il ne suffit pas
  de retirer 8510 du thème : une vente d'immobilisation (1020 / 1509 / 1500 / 8510) doit rester vers les
  amortissements. Voisin : 1020 / 6950 en 2ème CFC renvoie à `journal`, car le thème de 6950 est de maturité.

**T12. Aucun estompage dans les exemples résolus.** Important, effort faible.
- Où : `ChapitreTheorie.svelte`, bloc `exemple` et sa `variante` (une vingtaine de chapitres).
- Preuve : raisonnement, calcul, écriture et effets s'affichent ensemble ; la variante montre sa solution sans
  masque ; seules les 127 questions finales sont masquées.
- Fondement : exemple résolu puis problème à compléter (solidement établi) ; inversion de l'expertise (nuancé).
- Recommandation : masquer l'écriture de la variante derrière « Voir la solution ». Changement d'affichage : maquette
  d'abord.

**T13. Les liens « Pour s'exercer » ne mènent pas au bon endroit.** Important, effort moyen.
- Où : `ChapitreTheorie.svelte`, bloc `liens`.
- Preuve : le bouton appelle `etat.ouvrirRubrique('apprendre')` sans ouvrir le module ; `facturation` [CFC2] n'a aucun
  lien ; `couts` et `analytique` n'ont aucun exercice ; huit modules ne sont liés à aucun chapitre
  (`declaration-salaire`, `repartition-couts`, `compte-courant`, `perte-capital`, `amortissements-mp`,
  `classes-pme`, `livres-auxiliaires`, `synthese-cfc2`).
- Fondement : récupération juste après l'étude (solidement établi).
- Recommandation : ouvrir le module ciblé, plusieurs modules par chapitre, lier les modules orphelins.

**T15. Sommaire et plan du chapitre peu utilisables.** Confort, effort faible.
- Où : `Theorie.svelte`. Preuve : en maturité, liste plate de 30 titres sans titre d'année ; plan du chapitre (jusqu'à
  12 sections) non cliquable ; pas de recherche.
- Recommandation : sommaire groupé par année, sections cliquables. Maquette d'abord.

---

## 3. Exercices : constats détaillés

**E1. La synthèse de 2ème CFC affiche le chapitre qu'elle demande de reconnaître.** Critique, effort faible.
- Où : `apprendre.ts`, module `synthese-cfc2` ; `Apprendre.svelte` l. 555
  (`{q.sujet} · choisissez le compte de chaque ligne`).
- Preuve : objectif « Reconnaître de quel chapitre de 2ème CFC relève une opération » ; rappel « Lisez l'indice qui
  dit de quel chapitre relève l'opération ». Vérifié dans le code.
- Fondement : la pratique alternée apprend à choisir la procédure ; l'élève doit la choisir lui-même (établi, nuancé ;
  bien documenté pour des problèmes qui se ressemblent).
- Recommandation : consigne neutre dans ce module, chapitre montré seulement dans le retour ; éventuellement un
  premier champ noté « De quel chapitre relève l'opération ? ».

**E2. Côtés et montants toujours donnés dans les écritures composées.** Critique, effort moyen.
- Où : `ecritures-generees.ts` (« les montants et les côtés sont donnés ») ; tableau « Côté / Compte / Montant ».
- Preuve : les 44 générateurs donnent côté, montant et nombre de lignes, c'est-à-dire l'indice de 2e niveau que le
  journal ne montre qu'après deux essais faux. Les textes nomment souvent la réponse (« selon la méthode
  indirecte », « la provision doit augmenter ») ; dans le module amortissements, 6800 est le seul compte de charge de
  la liste. En choisissant sans lire le compte le plus fréquent de chaque côté, on obtient en moyenne 0,63 du crédit
  d'une question d'amortissements, 0,44 en salaires, 0,39 en transitoires et en créances.
- Fondement : estompage progressif puis pratique complète (solidement établi) ; inversion de l'expertise (nuancé).
- Recommandation : après une série réussie, un second palier où l'élève choisit côté et compte, puis un troisième où
  il calcule les montants à partir d'un énoncé chiffré (prorata d'une prime annuelle, par exemple). La première
  série garde la forme actuelle. Énoncés à prorata à faire vérifier par l'expert.

**E3. Une notion peut être « réussie » sans une écriture composée entièrement juste.** Important, effort faible.
- Où : `exercices-courts.ts`, `credit()` et `bilanSerie()`.
- Preuve : série de 2ème CFC : 7 écritures composées et 3 calculs ; 7 écritures de 4 lignes à 3 lignes justes
  (7 × 0,75) plus 3 calculs justes donnent 8,25 points : « réussie une fois », alors qu'au journal chacune serait
  « à revoir ».
- Fondement : le critère de réussite doit correspondre à la tâche visée (solidement établi). Le prorata est une règle
  validée ; seul son effet est signalé.
- Recommandation : garder le prorata pour les points, et exiger pour « réussie » qu'au moins la moitié des écritures
  composées soient entièrement justes. Décision de l'enseignant.

**E4. Aucune explication d'erreur sur les écritures composées d'Apprendre.** Important, effort faible.
- Où : `Apprendre.svelte` l. 251 (`typique` seulement pour `q.format === 'ecriture'`) ; `erreurs-typiques.ts`.
- Preuve : l'élève lit seulement « Le compte attendu figure à droite des lignes fausses. » Les règles
  `impot-prealable-investissement`, `amortissement-direct-au-lieu-indirect`, `ducroire-en-creances`,
  `actif-transitoire`, `passif-transitoire`, etc. existent et ne servent qu'au journal.
- Fondement : un retour qui explique fait mieux que la seule bonne réponse (solidement établi).
- Recommandation : appeler `erreurTypique` sur les lignes de la question composée et afficher « Pourquoi ? », avec
  le raisonnement quand il existe.

**E5. L'ordre des modules contredit les prérequis.** Important, effort faible.
- Où : `apprendre.ts` (`MODULES_CALCUL()` étalé à la fin) ; `Apprendre.svelte` l. 80 (`ORDRE`, numérotation et
  « Module suivant »).
- Preuve : 1ère CFC, « Classer les pièces » (« avant toute écriture ») en 8e et dernière position ; 2ème CFC, « Livres
  auxiliaires » et « Déclaration de salaire » après la synthèse ; maturité, « Les classes » (MP 1.1) après Sociétés et
  Titres.
- Fondement : prérequis avant d'avancer, synthèse en dernier (solidement établi).
- Recommandation : un ordre explicite par niveau. La progression est enregistrée par identifiant : rien n'est perdu.

**E6. Des notions des leçons de 1ère CFC ne sont jamais pratiquées dans les séries.** Important, effort moyen.
- Où : `MODELES` de `apprendre.ts` ; `lecons-cfc1.ts`.
- Preuve : aucun modèle n'utilise 3209, 4209 ou 4280 (1200 n'est qu'un distracteur) ; aucune écriture composée en
  1ère CFC, alors que la leçon « comptes » a une partie « Quand une opération touche plus de deux comptes » ; ni
  bouclement, ni fortune nette. Ce qui n'est pas pratiqué ne passe pas en révision.
- Fondement : alignement objectifs, enseignement, tâches (solidement établi).
- Recommandation : vous proposer des modèles repris des corrigés validés : rabais accordé, escompte, variation du
  stock, écriture composée simple, bouclement.
- Expert : **exact avec réserve.** Conformes et ouverts en 1ère CFC : 3209 / 1100 ; 1020 + 3209 / 1100 ; 1200 / 4280 et
  4280 / 1200 ; 9000 / 2850 et 2850 / 2800, avec les sens inverses (2850 / 9000, 2800 / 2850). À écarter : honoraires
  1100 / 3400 (3400 non ouvert en 1ère CFC). Point technique : les modèles de 1ère CFC n'ont que deux comptes ; une
  écriture composée demande un format nouveau.

**E7. Les écritures fausses à repérer ne visent pas les confusions du module.** Important, effort moyen.
- Où : `exercices-courts.ts`, `falsifier()`.
- Preuve : la falsification est une inversion ou une liquidité remplacée par une autre ; le module « factures » vise
  2000 / 2010 sans jamais en proposer la confusion ; idem pour « prive » et « charges-produits ».
- Fondement : distracteurs tirés des erreurs réelles et cas contrastés (établi, nuancé).
- Recommandation : falsifications déclarées par module, tirées des règles de `erreurs-typiques.ts`, au moins une
  question sur deux.

**E8. Une seule formulation par modèle, et des textes qui contiennent la réponse.** Important, effort moyen.
- Où : `MODELES` ; `trier()` dans `calculs.ts`.
- Preuve : 32 modèles, un texte chacun, souvent identique à celui des exercices (prime d'assurance de Cycles du
  Léman, op. 15) ; dans « Classer les pièces », le classeur « Marchandises » n'a qu'un modèle, qui porte le mot de la
  réponse ; les cas contrastés de la leçon (ordinateur revendu, utilisé, réparé, offert) ne sont jamais repris.
- Fondement : varier la présentation fait reconnaître la structure plutôt que la phrase (établi).
- Recommandation : deux ou trois formulations par modèle ; les cas contrastés de la leçon et des pièces réelles dans
  « Classer les pièces ».

**E9. Le module « Comptes de groupe et normes » répète forcément ses questions.** Important, effort faible à moyen.
- Où : `calculs.ts`, `QUESTIONS_NORMES` (6 questions de 3 choix), série de 10.
- Preuve : au moins 4 répétitions par série ; le contrôle des doublons compare choix compris, donc une question aux
  choix mélangés passe pour nouvelle ; un tiers de chances au hasard.
- Recommandation : banque d'au moins 15 questions (à vous soumettre), ou série de 6 sans répétition ; doublons
  comparés sans l'ordre des choix.

**E10. Les transitoires ne demandent aucun calcul ; la maturité manque de modules d'écritures.** Important, effort
élevé.
- Où : `transitoires-ecritures` (format `composee` seul) ; modules de maturité.
- Preuve : les 9 générateurs donnent le montant tout fait, alors que la difficulté du chapitre est la part de
  l'exercice suivant. En maturité, 12 modules sur 14 sont des calculs ; rien pour les immeubles, les devises en
  écritures, les réserves latentes, le salaire et l'intérêt du propriétaire, l'escompte avec TVA, les ratios ; pas
  de synthèse ; répartition toujours sans perte reportée ni plafond atteint.
- Fondement : pratique répartie sur toutes les notions évaluées (solidement établi).
- Recommandation : vous proposer un calcul de prorata pour les transitoires, des modules « Immeubles » et « Ratios »,
  une synthèse de maturité, à construire sur les corrigés validés et à faire vérifier par l'expert.

**E11. En 1ère CFC, la difficulté ne progresse pas et certaines notions sont rares.** Important, effort faible à moyen.
- Où : champ `difficulte` des 9 exercices de 1ère CFC.
- Preuve : tous à `difficulte: 1` (le champ sert de catégorie, pas de difficulté) ; 10 opérations composées sur 122
  (8 %) ; Privé presque toujours en prélèvement, jamais de facture privée payée par l'entreprise ; rabais et escomptes
  dans 2 exercices seulement.
- Recommandation : un ordre conseillé dans les Bases (bilan, charges et produits, marchandises et déductions) sans
  changer les identifiants ; vous proposer un exercice plus riche en écritures composées et en opérations privées.

**E12. Les variantes ne changent que les montants.** Important, effort moyen.
- Où : `variante.ts`, `varianteExercice()`.
- Preuve : textes, ordre, comptes et forme identiques, montants multipliés par 2 ou 3 ; avec le corrigé public,
  l'élève retrouve chaque écriture. `operationsAReecrire` signale sans rien imposer.
- Fondement : une évaluation valide ne se réussit pas en recopiant.
- Recommandation : mélanger l'ordre des opérations ; exiger dans l'assistant la réécriture d'une part minimale
  (un tiers, par exemple) avant l'export noté. La renumérotation des pièces touche la règle « numéro de pièce =
  numéro de l'opération » : à vous soumettre.

**E13. Rien de prévu après une série ratée, ni pour l'élève à l'aise.** Important, effort moyen.
- Où : `Apprendre.svelte`, bilan de série (l. 812 à 845).
- Preuve : après un échec, « Nouvelle série » et « Revoir l'essentiel et l'exemple » ; l'entraînement guidé n'est
  proposé qu'à l'écran « découvrir » ; l'exemple travaillé est toujours le même (graine fixe) ; les 14 modules de
  calcul n'ont pas d'entraînement guidé ; aucun parcours plus exigeant.
- Fondement : exemples résolus et estompage pour les novices ; inversion de l'expertise (nuancé).
- Recommandation : après un échec, d'abord l'entraînement guidé du type de question raté, puis un nouvel exemple ;
  guidage par étapes pour les calculs ; pour l'élève à l'aise, le palier sans côtés de E2.

**E14. Les soldes à calculer sont toujours du côté normal du compte.** Confort, effort faible.
- Où : `exercices-courts.ts`, `questionSolde()`.
- Preuve : « débiteur » ou « créditeur » se déduit du seul type du compte ; le retour donne la règle sans le calcul.
- Recommandation : afficher le calcul chiffré dans le retour (« débit 6'300.00 moins crédit 1'500.00 = 4'800.00,
  solde débiteur ») ; varier les cas.
- Expert sur la proposition d'un compte Banque à solde créditeur : **à ne pas proposer tel quel.** Une dette envers
  la banque va en 2100 Banque (n/dette) ; le « découvert » des leçons est l'insuffisance de fortune nette, autre
  chose ; le moteur montrerait un 1020 créditeur en négatif à l'actif. Soit un exercice sur 2100, soit un énoncé qui
  demande où ce solde se présente au bilan. À vous soumettre.

**E15. La révision du module « Le bilan » ne fait jamais produire de réponse.** Confort, effort faible.
- Où : module `bilan` (formats `classer` et `variation`, 6 questions sur 10 à deux choix) ; `questionsRevision()`.
- Preuve : la série se réussit difficilement au hasard (environ 1 %) ; la révision tire deux questions de
  reconnaissance, réussie au hasard une fois sur 8, confirmée deux fois de suite avec environ 1,6 % de chances.
- Fondement : produire la réponse vaut mieux que la reconnaître (établi).
- Recommandation : un format de production (augmente ou diminue pour chaque compte touché, ou total du bilan après
  l'opération).

---

## 4. Ce qui fonctionne et doit être conservé

- Le gabarit des chapitres : objectifs, termes, exemple résolu avec les trois questions et l'effet sur le bilan et le
  résultat, erreurs fréquentes reliées au journal, questions à réponse masquée.
- Le contraste 2000 / 2010 et ses questions discriminantes, modèle à reproduire pour 1520 / 1521 et les transitoires ;
  les autres contrastes (charge ou investissement, net ou brut, amortissement direct ou indirect, raison individuelle
  ou SA, dette ou provision).
- Les exemples suivis d'un bout à l'autre (échelle des prix, décompte TVA avec compte en T, répartition art. 672 avec
  perte reportée) et la mention explicite des simplifications du cours.
- Dans Apprendre : réponses tirées avant la question (répondre toujours la même chose ne paie pas), minimum par type
  de question, révision réussie seulement si les deux questions sont entièrement justes, intervalles 1 à 30 jours,
  états « réussie une fois », « confirmée », « à raviver », entraînement guidé qui s'estompe sur trois questions.
- Au journal : diagnostics précis, indice de 2e niveau après deux essais, « Pourquoi ? », lien vers la théorie,
  solution masquée dès qu'on ressaisit, statut « Juste avec la solution », essais visibles par l'enseignant.
- Le raisonnement en trois questions sous la solution, absent à dessein pour les comptes correctifs.
- Les dossiers de « pièces seules », avec situation de départ et consignes explicites ; la question projetée sans
  réseau.
- Aucun neuromythe, aucun émoji, aucune gamification hors cadre.

---

## 5. Comparaison avec `AUDIT_COMPTA_PME_2.md` (26.11.2026)

Le second audit portait surtout sur la correction, l'évaluation et le signal de maîtrise ; la théorie n'y avait pas
été relue chapitre par chapitre. Le pédagogue n'a lu l'audit qu'après coup (lecture faite par l'orchestrateur).

**Nouveau.**
- Toute la relecture de la théorie, sauf les ponts : T1, T2, T3, T5 à T12, T14 à T16. En particulier l'écart
  4209 / 4200 (T2), qui produit une réponse juste refusée, du même ordre que les problèmes F1 à F3 de l'audit.
- E1 (la synthèse de 2ème CFC, créée après l'audit pour répondre à NEU10, affiche le chapitre).
- E3 (effet du prorata sur « réussie »), E5 (ordre des modules), E6 (notions de 1ère CFC jamais pratiquées), E7
  (falsifications sans lien avec les confusions visées), E11, E14.

**Confirme l'audit (problème toujours présent, en tout ou en partie).**
- NEU3 et PED3-08 (énoncés peu variés, calcul non exercé en 2ème CFC) : E2, E8, E10 (les transitoires restent sans
  calcul).
- PED3-07, NEU8 et PED3-05 (retour réduit à la bonne réponse) : E4. Les explications de 2ème CFC existent désormais
  au journal (relecture guidée, lot 1), mais pas dans les écritures composées d'Apprendre.
- NEU6 et PED3-10 (estompage court, pas de remédiation ni d'accélération) : T12, E13.
- PED3-11 (ponts incomplets) : T4, T13.
- NEU4 (banque « normes ») : E9, toujours 6 questions.
- ENS2 (variante déductible) : E12 ; la variante reste un multiple entier.
- PED3-13 (longue lecture) : T10, sous l'angle de la densité.

**Ce qui a changé depuis l'audit, et que le pédagogue range dans « à conserver ».** Solution masquée pendant la
correction (NEU7), indice de 2e niveau (PED3-04), révision à deux questions entièrement justes et trois états de
maîtrise (NEU2, NEU5), réponses équilibrées (NEU1).

**Contredit ou nuance l'audit.**
- Module « Le bilan » : l'audit mesurait 12 % de séries réussies au hasard et 71 % de révisions ; le pédagogue
  calcule environ 1 % et 1,6 % pour « confirmée ». Ce n'est pas une contradiction de méthode : les corrections
  des actions 7 et 8 ont fait effet. Reste que la révision ne fait que reconnaître (E15).
- L'audit écrivait que « les formats à saisir résistent à toutes les stratégies sans compréhension (0 % sur 4'000
  séries) ». Le pédagogue montre que dans les écritures composées, une stratégie sans lecture rapporte de 39 % à 63 %
  du crédit par question (E2) et que le prorata permet « réussie » sans écriture juste (E3). Les deux mesures ne
  portent pas sur la même chose (série entière contre crédit par question), mais le constat de l'audit était trop
  rassurant pour ces modules.
- L'audit recommandait une synthèse qui mêle les familles (action 15) ; elle existe, mais E1 montre qu'elle annule
  elle-même l'alternance.

---

## 6. Les 10 actions prioritaires

Classées par impact, puis par effort. Une action à la fois sur `apercu`, après votre choix.

| Rang | Action | Constats | Impact | Effort | Avis de l'expert |
|---|---|---|---|---|---|
| 1 | Rabais obtenu en 4209 dans Vuilleumier op. 8 et la leçon 6 de 2ème CFC ; décider si 4200 est admis en variante | T2 | Très fort | Faible | Exact, erreur critique |
| 2 | Synthèse de 2ème CFC : consigne neutre, chapitre montré seulement dans le retour | E1 | Fort | Faible | Sans objet |
| 3 | « Pourquoi ? » (erreurs typiques et raisonnement) sur les écritures composées d'Apprendre | E4 | Fort | Faible | Textes déjà validés au journal |
| 4 | « Revoir la théorie » : thèmes `credit`, `prive`, `resultat`, 8510 sans immobilisation vers `creances`, test | T4 | Fort | Faible | Exact, avec la règle pour la vente d'immobilisation |
| 5 | Petites corrections de texte de la théorie : 1520 / 1521 (T5), notions de 2ème CFC en 1ère CFC (T6), tableau des comptes et trois questions (T7), art. 957 CO (T8), propriétaire (T9), salaires à 6'200.00 (T14), Mme Favre (T16) | T5 à T9, T14, T16 | Moyen | Faible | Exact (formulations proposées en section 2) ; photocopieuse et « dépasse » à trancher |
| 6 | Ordre explicite des modules par niveau, synthèses en dernier | E5 | Moyen | Faible | Sans objet |
| 7 | « Réussie » seulement si la moitié des écritures composées sont entièrement justes | E3 | Fort | Faible | Sans objet ; décision de votre part |
| 8 | Théorie TVA de 2ème CFC : rabais, remises et retours avec correction, contraste avec l'escompte | T1 | Fort | Moyen | Exact ; écritures données ; escompte en 2ème CFC sans TVA dans l'énoncé |
| 9 | Transitoires : grille 2 × 2, exemple sur un produit, phrase sur l'extourne corrigée | T3 | Fort | Moyen | Exact ; classement de 3209 / 2300 à trancher |
| 10 | Écritures composées d'Apprendre : second palier sans côtés, puis montants à calculer | E2, E13 | Fort | Moyen | Énoncés à prorata à vérifier |

Les actions 1 à 4 corrigent ce qui est faux ou contre-productif ; 5 et 6 coûtent peu ; 7 à 10 demandent votre
décision ou du contenu nouveau, à vous soumettre avant écriture.

**Ensuite, sans ordre arrêté.** Variante de la théorie masquée (T12, maquette) ; liens vers le module ciblé et
modules orphelins (T13) ; falsifications tirées des erreurs typiques (E7) ; formulations multiples et cas contrastés
dans « Classer les pièces » (E8) ; nouveaux modèles de 1ère CFC (E6) ; banque « normes » (E9) ; Marchandises en deux
chapitres (T10) ; chapitres de maturité harmonisés (T11) ; ordre conseillé des exercices de 1ère CFC (E11) ;
variantes réécrites (E12) ; calcul chiffré des soldes (E14) ; format de production dans « Le bilan » (E15) ; sommaire
par année (T15) ; modules de maturité manquants (E10).

---

## Ce que cet avis n'a pas couvert

- L'affichage réel dans le navigateur (téléphone, projecteur) : lecture du code et des données seulement.
- Le détail opération par opération des 45 exercices (deux lus en entier, le reste compté par script), les fiches
  (facturation, budget, salaire, TVA, analyse, tableaux) et le rendu des pièces.
- Les textes officiels sur Fedlex (CO 957, LTVA 41, LAVS 9), illisibles sans JavaScript : reproductions lues.
- Les intitulés du plan PME pour les degrés de résultat, Swiss GAAP RPC 4, le texte du manuel sur les « escomptes à
  accorder ».
- Les retours des élèves et le temps de lecture réel : aucune donnée d'usage.
