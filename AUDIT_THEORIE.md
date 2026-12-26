# Audit comptable de la théorie (24.12.2026)

Demande de l'enseignant. L'audit n'a modifié aucun texte : ce document propose, l'enseignant tranche. Le 24.12.2026, avec son
accord, les parties A et B ont été appliquées, B6 (nom de l'EBIT) le 25.12.2026. Les parties C et D attendent sa décision.

## Ce qui a été contrôlé

- Les 30 chapitres de la théorie et les leçons d'Apprendre, lus en entier.
- Les écritures, comptes en T et bilans des 30 chapitres : tous équilibrés, tous les comptes existent dans le plan du
  cours (contrôle automatique).
- Les calculs, refaits de tête à la lecture : aucune erreur trouvée.
- Les règles, comparées à `.claude/rules/comptabilite.md`, au moteur et, par recherche, à des corrigés.
- Les articles cités, lus sur Fedlex le 24.12.2026 : CO 632, 656b, 671, 672, 677, 725 à 725b, 773, 777c, 801, 957, 957a,
  958, 958f, 959c, 960a, 960b, 960e ; LTVA 10, 25, 35, 41 ; LIA 5, 13, 24, 30 ; LT 16 et 17.

Les conventions déjà validées ne sont pas reprises comme des erreurs (2000 et 2010, 1176 pour une raison individuelle,
différences de change en 4200 et 3200, 8510, pas de correction de la TVA sur les pertes, 9000/2970).

## A. À corriger : le texte est inexact ou se contredit

| N° | Chapitre et endroit | Texte actuel | Problème | Proposition |
|---|---|---|---|---|
| A1 | Cadre légal, 1ère CFC (`theorie.ts` l. 105, `theorie-cfc1.ts` l. 113) | « c'est la taille de l'entreprise qui compte, plus sa forme juridique », puis les personnes morales y sont « toujours soumises, quelle que soit leur taille » | Les deux phrases se contredisent : la forme juridique compte encore. Et l'art. 957 al. 2 CO prévoit la comptabilité simplifiée pour certaines associations et fondations. | « L'obligation dépend de la forme juridique et du chiffre d'affaires. […] Les SA et les Sàrl y sont toujours soumises, quelle que soit leur taille. » Dans le tableau : « les SA et les Sàrl » au lieu de « toutes les personnes morales ». |
| A2 | Analyse, maturité (`theorie.ts` l. 2298) | CAN = ventes − déductions accordées − pertes sur créances | Le chapitre Marchandises (l. 885), les leçons et le moteur déduisent aussi les frais de ventes ; le chapitre Marchandises et le moteur ajoutent les prestations propres. Un élève qui suit ce tableau trouve un autre CAN que le logiciel. | Reprendre la formule du chapitre Marchandises. |
| A3 | Sociétés, maturité (`theorie.ts` l. 1728) | Le capital-participations « ne peut pas dépasser le double du capital-actions » | Depuis 2023, le double ne vaut que pour les bons non cotés ; pour les bons cotés en bourse, la limite est de dix fois (art. 656b al. 1 CO). | « … le double du capital-actions (dix fois pour les bons cotés en bourse, art. 656b CO). » |
| A4 | TVA, option Finances (`theorie-cfc2.ts` l. 157, `lecons-cfc.ts` l. 97) | L'escompte avec correction de la TVA « est vu en maturité » | Contraire à votre décision du 01.12.2026, qui l'admet dans l'option Finances. Je n'y ai toutefois trouvé aucun exercice qui le demande. | **Fait le 24.12.2026** (décision de l'enseignant) : écriture ajoutée au chapitre TVA et à la leçon. |
| A5 | Amortissements, 2ème CFC (`theorie-cfc2.ts` l. 229, `lecons-cfc.ts` l. 170) | « Le prorata ne concerne que l'année de l'achat. » | Un bien vendu en cours d'année s'amortit aussi au prorata jusqu'à la vente. Et un bien acheté en cours d'année et amorti en linéaire a une dernière année partielle. | Texte appliqué : pour une vente en cours d'année, « l'énoncé dit s'il faut aussi un prorata » (Menuiserie Grandjean : fourgon vendu, consigne « sans prorata »). |
| A6 | Rémunération du propriétaire, maturité (`theorie.ts` l. 1622) | « le solde du compte Privé est viré au capital, comme le résultat » | Laisse croire que le résultat va directement au capital. Au cours, il passe d'abord par le Privé (9000/2850, puis 2850/2800), et 9000/2800 est compté faux. | « Au bouclement, le résultat est viré au compte Privé, puis le solde du Privé est viré au capital. » |

## B. À préciser : juste sur le fond, formulation trompeuse

| N° | Chapitre et endroit | Problème | Proposition |
|---|---|---|---|
| B1 | Évaluation (`theorie.ts` l. 2055) : « Les risques futurs probables sont couverts par des provisions » | L'art. 960e al. 2 CO exige un événement passé. Un simple risque futur n'oblige pas à constituer une provision. | « Une perte probable due à un événement passé est couverte par une provision. » |
| B2 | Évaluation (`theorie-mp.ts` l. 570) : le coût est « la valeur la plus haute » possible au bilan | L'exception des actifs cotés (art. 960b CO) est donnée ailleurs dans le chapitre, pas dans la définition. | Ajouter « sauf pour les titres cotés ». |
| B3 | Créances (`theorie.ts` l. 1365) : « une créance déjà amortie » payée plus tard va en 8510 | La règle du cours vise une créance amortie un exercice précédent ; seul l'exemple le dit. | « … une créance amortie lors d'un exercice précédent ». |
| B4 | Provisions (`theorie.ts` l. 1424) : « classe 26 » | La classe est donnée par le premier chiffre : 26 est un groupe de la classe 2. | « groupe 26 ». |
| B5 | Compte de résultat (`theorie.ts` l. 639) : « Autres charges d'exploitation (ACE) » | Le compte 1171 et les chapitres TVA écrivent « AGE ». | **Fait le 24.12.2026** (décision de l'enseignant) : « ACE » partout, intitulés de 1171 et 6700 compris. |
| B6 | Analyse et Résultat à degrés (`theorie.ts` l. 2301 et 2152) : EBIT nommé « résultat d'exploitation », puis « résultat économique » | Deux noms pour la même grandeur, à côté du « résultat net d'exploitation », qui en est une autre. | Fait le 25.12.2026 : « résultat d'exploitation » partout (terme usuel, choix de l'enseignant), avec une phrase qui le distingue du résultat net d'exploitation. |
| B7 | Immeubles (`theorie-mp.ts` l. 392) : « plus-value » = dépense qui augmente la valeur | Dans le chapitre Titres, une plus-value est un gain de cours. | « Dépense à plus-value ». |
| B8 | Cadre légal (`theorie-cfc1.ts` l. 86) : comptes annuels = bilan et compte de résultat | L'art. 958 al. 2 CO y ajoute l'annexe ; une raison individuelle en est en général dispensée (art. 959c al. 3). | Ajouter « et, pour les sociétés, l'annexe ». |
| B9 | Évaluation (`theorie-mp.ts` l. 614) : « groupes non cotés à l'étranger » | Phrase ambiguë, déjà signalée le 28.11.2026 et non tranchée. | « PME et groupes suisses », comme dans la leçon. |
| B10 | TVA (`theorie-cfc2.ts` l. 44, `lecons-cfc.ts` l. 36) : « Le grossiste reverse ces 48.60 » | Le grossiste déduit lui aussi son impôt préalable ; les 48.60 arrivent en plusieurs fois. | « Le grossiste et ses propres fournisseurs reversent ces 48.60. » |

## C. Ce qui manque

| N° | Chapitre | Manque | Intérêt |
|---|---|---|---|
| C1 | Salaires, option Finances | Cotisation de l'employeur à la caisse d'allocations familiales (5270/2172), alors que des exercices la demandent (Salon Ferreira, Pâtisserie du Molard). Manquent aussi les points de vos conventions du 03.12.2026 : allocation versée avec le salaire, LAA (AANP), LPP sur le salaire coordonné, frais d'administration AVS. | **Fort** : l'élève doit passer 2172 sans l'avoir vu dans la théorie. **Allocations familiales ajoutées le 25.12.2026** (texte accepté) ; **LAA (AANP), LPP sur le salaire coordonné et frais d'administration AVS ajoutés le 26.12.2026** (texte accepté). |
| C2 | Transitoires, 2ème CFC | Escomptes à accorder au bouclement (3209/2300) : cas du manuel, demandé dans Apprendre. | Moyen. **Ajouté le 26.12.2026** (texte accepté). |
| C3 | Titres, maturité | Le bordereau d'achat d'obligations est calculé, mais aucune écriture ne suit. Le traitement de l'intérêt couru payé n'est dit nulle part. | Moyen. **Ajouté le 26.12.2026** : intérêt couru payé au débit de 6952 (règle de l'enseignant, texte accepté). |
| C4 | Intérêts, maturité | Franchise de 200 francs par année civile (art. 5 LIA). Elle figure dans les leçons, pas dans la théorie. | Moyen |
| C5 | Intérêts, maturité | Pour une raison individuelle, c'est le propriétaire qui demande le remboursement de l'impôt anticipé (art. 30 LIA) ; 1176 est une convention du cours. La leçon le dit, pas la théorie. | Faible |
| C6 | Sociétés, maturité | Le titre annonce la Sàrl, mais son capital minimal manque : 20'000 francs, entièrement libérés (art. 773 et 777c CO). | Moyen |
| C7 | Sociétés, maturité | Risque d'insolvabilité (art. 725 CO), premier signal d'alerte depuis 2023. | Faible |
| C8 | Flux de trésorerie, maturité | Méthode indirecte : un gain sur la vente d'une immobilisation se retire du bénéfice, une perte s'y ajoute. | Moyen |
| C9 | TVA, option Finances | Décompte annuel possible sur demande jusqu'à 5'005'000 francs de chiffre d'affaires (art. 35 LTVA, depuis 2025). | Faible |

## D. Convention à confirmer

- **Frais d'une augmentation de capital.** Le cours les passe en charge (6550) et met tout l'agio en réserve. L'art. 671
  al. 1 ch. 1 CO affecte à la réserve l'agio « sous déduction des frais d'émission ». La règle du cours a été validée : je
  propose de la garder, avec une phrase qui signale la différence.

## Confirmé à la source

- Seuil de 500'000 francs (957), dix ans de conservation (958f), 20 % et 50'000 francs à la fondation (632), réserve légale
  de 5 % jusqu'à la moitié du capital (672), tantièmes (677), perte de capital et surendettement (725a, 725b).
- TVA : 8,1 %, 2,6 % et 3,8 % (25) ; assujettissement dès 100'000 francs (10).
- Impôt anticipé de 35 % (LIA 13). Droit de timbre de 0,075 % par partie pour un titre suisse (LT 16 et 17).
- AVS/AI/APG 5,3 % et AC 1,1 % par partie en 2026 : d'après un extrait du tableau de l'OFAS, pas le document entier.

## Limites

- Les corrigés n'ont pas tous été relus un à un : seuls les points ci-dessus y ont été cherchés.
- Les taux forfaitaires du ducroire (5 % et 10 %, 15 % d'après le manuel) ne sont pas contrôlés à une source officielle.
- La base exacte du droit de timbre d'une obligation (avec ou sans l'intérêt couru) reste à vérifier auprès de l'AFC. La loi
  parle de « contre-valeur » sans préciser.
- Taux AVS et AC de 2027 : non vérifiés.
