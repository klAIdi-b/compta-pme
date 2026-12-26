---
paths:
  - "src/engine/**"
  - "src/data/**"
  - "src/pdf/**"
  - "tests/**"
  - "scripts/**"
---

# Règles comptables du projet (détail)

Règles validées par l'enseignant, dans leur version actuelle. Elles complètent la section « Règles comptables
essentielles » de `CLAUDE.md`. Ne rien inventer : en cas de doute, demander.

## Plan comptable

- Plan du cours, numérotation PME du manuel E&S (pas le plan LPG) : `src/data/plan-pme.csv`, numéros et intitulés
  alignés sur le cours, sans recopier l'annexe du manuel. Types : actif, passif, charge, produit, bouclement
  (classe 9). `niveau_min` : CFC1, CFC2, MP ou `-` (non utilisé par défaut, activable par l'enseignant).
- Titres de groupes du bilan et du compte de résultat : classes du plan du cours (actifs circulants, immobilisés ;
  capitaux étrangers à court et à long terme ; capitaux propres ; chiffre d'affaires ; charges de marchandises et de
  services ; charges de personnel ; autres charges d'exploitation ; amortissements ; charges et produits financiers ;
  hors exploitation ; exceptionnels ; impôts).
- `niveau` d'un exercice (CFC1, CFC2, MP) règle les comptes et fonctions disponibles ; l'enseignant ajoute ou masque
  des comptes par exercice (`comptesAjoutes`, `comptesMasques`). 3720 Prestations propres ouvert dès la 1ère CFC
  (prélèvements de marchandises 2850/3720).
- L'élève ne modifie jamais le plan comptable.

## Écritures courantes et conventions du cours

- Facture d'un fournisseur hors marchandises : 2010. Frais de transport sur la facture du fournisseur de marchandises :
  4270 / 2000, 2010 admis en variante (décision de l'enseignant du 01.12.2026, Torréfaction Ducret). Transport facturé à part par un transporteur : 4270 / 2010, 2000 admis en variante (décision du 03.12.2026). Escompte au paiement en écriture composée : 2000/1020 + 4209,
  ou 1020 + 3209/1100. Déductions : 3209 accordées, 4209 obtenues ; frais : 3210 de ventes, 4270 d'achats.
- TVA : 1170 IP s/marchandises et services, 1171 IP s/investissements et autres charges d'exploitation (abréviation du
  site : ACE, décision du 24.12.2026 ; le manuel écrit AGE) ; escompte
  avec correction de la TVA (option Finances et maturité) : accordé 3209 + 2200 au débit, obtenu 4209 + 1170 au crédit.
- Amortissements direct et indirect, fonds d'amortissements cumulés en xxx9, linéaire ou dégressif, prorata temporis.
- Transitoires 1300 / 2300 avec extourne au 01.01 passée par l'élève. Les quatre cas du manuel (E&S vol. 3, ch. 24) :
  produit à recevoir 1300 / 6950, charge payée d'avance 1300 / charge, produit reçu d'avance (escomptes à accorder)
  3209 / 2300, charge à payer charge / 2300. 6950 Produits financiers ouvert dès la 2ème CFC pour ce cas (décision de
  l'enseignant du 28.11.2026, comme le manuel).
- Ducroire 3805 / 1109 par ajustement de la différence ; utilisation de la provision lors d'une perte (1109 / 3805, méthode du manuel) admise, l'ajustement de clôture étant alors corrigé d'après les utilisations de l'élève (décision du 30.11.2026, `correction.ts`) ; 1108 Créances douteuses ; pas de correction de TVA sur une
  perte sur créance (simplification du cours, art. 41 LTVA, écrite comme telle) ; créance amortie un exercice
  précédent puis récupérée : 1020/8510 ; frais de poursuite avancés : 1100.
- Salaires : retenues 5200 / dettes par assurance, net 5200/1020, charges patronales 5270 / dettes. Cotisations
  données par l'énoncé ; taux AVS/AI/APG 5,3 % + 5,3 %, AC 1,1 % + 1,1 % (donnés). LPP d'après les paramètres de
  2022, dits comme tels. Non repris dans les exercices du site : LAA AANP, allocations familiales versées avec le
  salaire. Option Finances, comme les corrigés CREME de l'enseignant (décision du 03.12.2026) : allocation familiale
  versée avec le salaire au débit de 2172, solde de la caisse réglé dans un sens ou dans l'autre (à Genève, la caisse la
  verse en principe directement à l'employé, art. 11A RAF, J 5 10.01 : l'énoncé dit qui la verse) ; retenue LAA (AANP)
  au crédit de 5270, prime payée 5270/1020 ; frais d'administration AVS dans la part de l'employeur ; LPP sur le
  salaire coordonné (théorie : déduction de 2027, 2'240.00 par mois) ; frais non soumis compris dans le débit de 5200 ;
  assurance-maternité genevoise laissée de côté, et dite comme telle (décision du 26.12.2026).
- Abonnements : 6500 et 6700 admis tous les deux (`EcritureCorrigee.variantes`).
- Frais bancaires (tenue de compte, virements, cartes) : 6900 au corrigé, 6500 admis en variante (décision du
  04.12.2026) ; les intérêts restent en 6900 seul. Impôt anticipé d'une raison individuelle : 1176 seul, 2850 non
  admis (décision du 04.12.2026).
- Escomptes à accorder au bouclement (Apprendre, palier 3) : calculés sur les ventes TVA comprise (décision du
  04.12.2026).
- Comptes ouverts en 1ère CFC à montant donné par `comptesAjoutes` : 6800 Amortissements et 6900 Charges financières
  (frais bancaires), confirmé par l'enseignant le 02.12.2026 (Cabinet Keller, Atelier Vélo Gilliéron, Fleurs Rochat).
- Écritures composées : toujours admises quand elles sont justes. Mouvements d'un même compte regroupés en un seul
  montant (banque au net, reprise d'un véhicule 1530/1020 pour la différence) : justes partout (décision de
  l'enseignant du 02.12.2026, qui remplace celle du 01.12.2026), à condition de garder tous les comptes du corrigé
  (9000/2800 direct sans le privé reste faux ; B1 et B2 en une seule écriture composée 9000 / 2850 + 2800 est
  juste, décision du 02.12.2026) ; le passage par un compte intermédiaire reste faux.
- Rabais ou remise obtenu sur marchandises : 4209 dans les corrigés, la théorie et Apprendre ; 4200 admis en variante
  dans les exercices (décision de l'enseignant du 29.11.2026, Maison Vuilleumier op. 8).
- Provisions : dissolution permise, pas obligatoire (art. 960e al. 4 CO) ; dissolution au crédit du compte de charge
  d'origine.
- Option Finances (corrigés CREME de l'enseignant, décision du 01.12.2026 : seulement les comptes de ces corrigés) :
  intérêts, coupons et dividendes reçus en écriture composée Banque ou Poste 65 % et 1176 Créances AFC 35 % /
  6950 Produits financiers 100 % (6952 reste le compte des titres en maturité) ; 1060 et 1176 ouverts par
  `comptesAjoutes`. Escompte avec correction de la TVA admis dans l'option Finances (même décision).
- Conventions gardées comme telles et écrites dans les énoncés : « la TVA est laissée de côté » ; impôt anticipé
  d'une raison individuelle en 1176 (art. 30 LIA) ; intérêt d'un compte courant généré toujours supérieur à 200.00
  (art. 5 LIA).
- Degré d'autofinancement : (réserves issues du bénéfice + bénéfice reporté) / capitaux propres ; société : bénéfice
  de l'exercice compris ; raison individuelle : non.

## Bouclement (moteur)

- `resultatAVirer()` (résultat des charges et produits moins ce qui est déjà passé par la classe 9) sert au bilan, à
  `estBoucle()` et aux écritures attendues ; `resultatExercice()` reste le bénéfice de l'exercice.
- Écritures de bouclement = pièces hors énoncé qui touchent 9000 ou virent entre privé et capital
  (`estEcritureBouclement`) ; une clôture complète des comptes de gestion par 9000 est mise de côté
  (`clotureDeGestionPar9000`), une clôture partielle reste fausse.
- Accompagnement en entraînement : « Besoin d'aide ? » en deux niveaux (la règle, puis les comptes par leur nom, sans
  montants), aides enregistrées dans `suivi.Bouclement.aides`, sans effet sur les points. Rien à virer mais un virement passé : diagnostic `inutile`, faux en entraînement comme à la
  note (01.12.2026). `bouclementAutomatique`
  (désactivé par défaut) : jamais corrigé ni noté. Barème `Bouclement` 3 points par défaut ; points seulement à partir
  de la moitié des opérations saisies.

## TVA et formulaire officiel

- Décompte simplifié : TVA due − impôt préalable. Méthode au brut : option d'exercice seulement.
- Décompte TVA en ligne de l'AFC, méthode effective (mêmes chiffres que le formulaire 0550 ; `formulaire-tva.ts`,
  option `formulaireTva`) : chiffres 200, 220, 235, 289, 299, 303/313/343, 399, 400, 405, 479, 500 ou 510, libellés
  officiels mot pour mot ; d'après les écritures de la période, hors décompte, regroupées par pièce ; vente sans TVA
  = 220 ; escompte ou rabais avec correction = 235 ; vente à plusieurs taux répartie ligne par ligne ; vente avec TVA
  hors classe 3 comptée (contre-prestation = montant TVA comprise en 10xx ou 11xx − TVA). Impôt des comptes et impôt
  de l'AFC (prestations × taux) admis tous les deux à 5 centimes en 303/313/343, 399, 500 et 510 (décision du
  06.12.2026). Hors formulaire, comme au cours : ch. 230, 415, 910, pertes sur créances (décision du 06.12.2026).
  Contrôlé en entraînement et, après « Terminer et voir la correction », en évaluation formative ; jamais noté.
- Montants hors taxe des manuels conservés, TVA recalculée aux taux actuels.

## Maturité (F&C profil M, validé)

- Devises : achat payé au cours vente, vente encaissée au cours achat ; différence de change dans 4200 ou 3200, sans
  compte de change ; cours donnés par la pièce.
- Raison individuelle : salaire du propriétaire 5200/2850, intérêt du capital 6900/2850 (facultatifs) ; revenu de
  l'entrepreneur = salaire + intérêt + résultat.
- Immeubles : usage mixte 7500 / 7510 (classe 7, après l'EBIT ; loyers encaissés 7500 aussi en 1ère CFC « Pour aller
  plus loin », Architecture Dumont, décision du 01.12.2026) ; loyers internes 6000/7500 et 2850/7500 ; dépense
  qui augmente la valeur → 1600 ; annuité = intérêt (6900, 7510 ou 8000 selon l'immeuble) + remboursement 2401 ;
  locatif hors exploitation 8000 / 8100.
- Fondation et augmentation : souscription 1850/2800 ; libération au crédit de 1850 (créances apportées au brut en
  1100, ducroire 1109, net à 1850) ; frais → 6550 (art. 959 al. 2 CO) ; agio → 2900, libéré entièrement ; bons de
  participation 1860 / 2810.
- Réserves latentes : création par amortissement excessif, stock sous-évalué, ducroire ou provision surévalués ;
  dissolution au crédit du compte de charge d'origine (1109/3805, 1509/6800, 2600/6100, 1200/4280) ; bénéfice réel =
  comptable + variation des réserves latentes. Calculs hors journal seulement dans le corrigé PDF
  (`COMPLEMENTS_CORRIGE`).
- Répartition (`repartition.ts`) : 5 % après compensation des pertes ; plafond 50 % du capital inscrit pour les
  réserves légales issues du capital et du bénéfice (20 % holding) ; tantièmes refusés sous 5 % de dividende
  (art. 677 CO). Le manuel E&S 2022 enseigne encore l'ancienne règle (art. 671, superdividende) : ne pas la reprendre.
- Titres (ch. 54) : 1060 au prix d'achat frais compris, sans l'intérêt couru d'une obligation, payé au vendeur au débit
  de 6952 (décision du 26.12.2026) ; vente créditée au net de frais (1020/1060) ; 6940 charges des
  titres ; 6952 produits des titres ; dividendes reçus 1176 ; différence de cours à la clôture d'après l'inventaire ;
  moins-values toujours comptabilisées, plus-values au choix.
- Tableaux (`tableaux.ts`) : compte de résultat à plusieurs degrés (plan PME ch. 56) ; flux de trésorerie par la
  méthode indirecte (liquidités 1000 à 1059) ; seuil de rentabilité (`parametres.seuil`).
- EBIT = « résultat d'exploitation » (terme usuel, décision du 25.12.2026) ; distinct du « résultat net d'exploitation », après
  charges et produits financiers. Le ratio garde son nom du cours, « Taux de marge économique ».
- Analyse (`analyse.ts`) : ratios du cours, ROI sur actif moyen, tolérance 0,1 point.

## Contenus pédagogiques

- Dossiers de pièces (`src/data/dossiers/`) : une entreprise fictive, 10 à 12 pièces, « pièces seules » (l'énoncé
  décrit le document, jamais l'écriture) ; PDF élève et corrigé par `npm run dossiers`.
- Exercices : entreprise fictive, situation de départ, corrigé complet et testé (équilibré, `controlerExercice` sans
  erreur). Théorie : les blocs validés de `CHAPITRES_VALIDES` restent intacts ; tout calcul écrit en toutes lettres
  est revérifié par `tests/theorie-verification.test.ts`.
- Variante d'évaluation (`variante.ts`) : montants × 2 ou 3, refusée avec une fiche Facturation ou Budget,
  pièces à TVA arrondie signalées ; opérations à réécrire signalées (`operationsAReecrire`).

## Fiches et calculs

- Tri des pièces (`tri.ts`, « Comme en entreprise », 02.12.2026) : motifs à comptabiliser, doublon, dépense privée payée
  hors de l'entreprise, déjà comptabilisée l'année précédente, rien à comptabiliser (offre ; bulletin de livraison, joint
  à sa facture) ; une dépense privée payée par l'entreprise se comptabilise (2850) ; journal ouvert seulement après un
  tri juste ; indice puis « Voir la solution » sur un choix faux ; entraînement seulement (pas d'évaluation, pas de
  variante), tri non noté.
- Contrôle des factures (genre `factures` de la même fiche, Sport Brunner, accord du 03.12.2026 sans maquette) :
  conforme, quantité facturée différente de la quantité livrée, prix différent de la commande ou de l'offre, erreur de
  calcul, remise ou escompte convenu oublié, doublon ; chaque facture se comptabilise telle que reçue (sauf le doublon),
  puis la note de crédit obtenue après réclamation ; mêmes indice, solution et fermeture du journal que le tri. Note de
  crédit qui corrige la facture (quantité, prix, calcul) : 2000/4200, 4209 admis en variante (décision du 03.12.2026).
- Fiches CFC (`fiches-cfc.ts`) : bilan d'ouverture (capital non donné ; seule, sans opération, depuis le 01.12.2026 ; pas de variante d'évaluation ;
  avec `inventaires`, montants tirés de documents d'inventaire et totaux contrôlés d'après les montants de l'élève), marge brute (CAB, CAN, PRAMA, PRAMV),
  échelle des prix (PAB → PVB, chaque étape au centime).
- Facturation (`facturation.ts`) : échéance date + 30 jours, escompte jusqu'à date + 10 jours, TVA et montant avec
  escompte arrondis aux 5 centimes ; escompte non accepté : seul le montant reçu est encaissé, le solde reste en
  1100 ; facture de services en 2010 ; montants comparés au centime ; points : facture 3, paiement 2, contrôle 3.
- Budget (`budget.ts`) : écart = effectif − budget ; écart en % au dixième ; produit plus élevé favorable, charge plus
  élevée défavorable ; points : budget 3, comparaison 3.
- Calculs d'Apprendre (`calculs.ts`) : tolérances 5 centimes et 0,1 point ; intérêts en année commerciale 30/360.
- Modèles d'écritures générées (Apprendre) : comptes et côtés repris d'une écriture d'un corrigé validé (test).

## Simulateur d'entreprise

Règles validées dans `docs/simulateur-cahier-des-charges.md` (§ 12 à 18) : stock au prix d'achat moyen pondéré,
crédit du grossiste jusqu'au tour suivant, client insolvable 3805/1100 sans correction de TVA, ducroire 5 % au 31.12
(3805/1109), emprunt 4 % en maturité (intérêts 6900/1020), véhicule amorti en direct dégressif 40 % au prorata.

## Correction automatique (moteur)

- Points partiels (écriture d'au moins trois comptes ou côtés) : barème × (lignes justes − lignes en trop) / lignes
  attendues, arrondi au demi-point inférieur.

- « Bonne classe mais mauvais compte » = même premier chiffre. Une opération incomplète n'est pas une erreur.
- Diagnostics : `inversee`, `inversee_compte`, `nette` (plus produit depuis le 02.12.2026 : mouvements regroupés justes),
  `intermediaire` (mêmes soldes, aller et retour sur un compte : faux), `annulation` (écriture annulée à la main au lieu
  d'« Extourner » : faux), depuis le 01.12.2026 ;
  montant, TVA oubliée ; indice du 2e niveau après deux essais faux.
- `champJuste` et `lireNombre` acceptent l'apostrophe typographique, les espaces insécables et « CHF ».
- Bénéficiaire d'un paiement comparé sans accents, forme juridique ni faute de frappe (`textesProches`).

## Contenus construits sur les manuels

Mêmes écritures, noms et montants changés (décision du 27.11.2026) ; anciens identifiants redirigés par
`ANCIENS_IDS` (`src/ui/lien.ts`) ; une copie rendue avec un ancien identifiant est refusée avec un message.
Correspondance : Favre Événements → Golay Événements ; Vinothèque des Pâquis → Cave des Eaux-Vives ; Maison Lacroix →
Maison Vuilleumier ; Matériaux Brodard → Matériaux Jaquier ; Imprimerie du Mont-Blanc → Imprimerie des Délices ;
Truffaz Transports → Transports Monnier ; Lambert Horlogerie → Horlogerie Perrin ; Zéphyr Automation SA → Alizé
Robotique SA ; Rive Gauche Participations SA → Arve Placements SA ; Garage du Pont-Rouge → Garage de la Praille ;
Hi-Fi Plainpalais → Son & Image Servette ; Électroménager du Rhône → Électroménager des Acacias ; Confiserie du
Bourg-de-Four → Pâtisserie du Molard. Les dossiers Électroménager des Acacias et Cycles du Léman (facturation) sont en
maturité niveau 1 (escompte avec TVA).

## Classement des exercices

`filiere` (CFC ou MP), `difficulte` (niveau) et `chapitres` du manuel. CFC : 1 Bases, 2 TVA, 3 Clôture, 4 Synthèse ;
parcours (décision du 29.11.2026, d'après le manuel CREME, vol. 3) : 2ème CFC (`parcours: 'cfc2'`) pour le budget, les
marchandises (Cave des Eaux-Vives, Son & Image Servette) et la clôture (transitoires, provisions et ducroire,
amortissements, prorata compris depuis le 30.11.2026 : Délices, Mandement, Mabillard) ; `plusLoin` pour ce qui dépasse
le volume 3 (vente d'une immobilisation, créances douteuses, 8510, salaire du propriétaire : Grandjean, Sport-Évasion,
Jaquier, Meubles Confort, Perrin ; en 1ère CFC : Architecture Dumont) ; option Finances par
défaut pour les autres contenus CFC de niveau 2 à 4 (TVA comptabilisée, salaires, synthèses). Théorie : Amortissements,
Transitoires, Créances et Provisions (depuis le 30.11.2026 ; 2600, 2660, 2690 en 2ème CFC, 2640 Provision pour impôts
en maturité ; provision pour litige 8500 / 2660 comme les manuels) en 2ème CFC ; Marchandises en deux chapitres depuis le 25.12.2026 : « achats, ventes et déductions » (`marchandises`, 1ère CFC ; rabais et escomptes « Au programme de 2ème CFC ») et « stock et marge brute » (`stock`, visible dès la 1ère CFC, au programme de 2ème CFC) ; Échelle des prix,
vente d'une immobilisation et créances douteuses « Pour aller plus loin ». MP : 1 Opérations financières et commerciales, 2 Clôture de
l'entreprise individuelle, 3 Société anonyme, 4 Titres et immeubles, 5 Analyse financière, 6 Synthèse. Exercices de
démonstration : Cycles du Léman (1ère CFC, bénéfice 3'530.00), Papeterie de l'Arve (2ème CFC, 9'582.20), Lémantec SA
(maturité, 76'415.00).
