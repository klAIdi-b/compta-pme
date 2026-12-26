// Théorie enrichie de la 2ème CFC (modèle du 24.11.2026). Cinq chapitres validés enrichis sans rien retirer (TVA,
// amortissements, transitoires, pertes sur créances et ducroire, salaires) et trois chapitres nouveaux, qui expliquent des
// rubriques existantes du logiciel : facturation et paiements, budget et écarts, marge contributive et répartition des coûts.
// Texte original ; comptes du plan du cours disponibles en 2ème CFC ; règles du projet (CLAUDE.md) et du moteur
// (src/engine/facturation.ts, budget.ts, calculs.ts). Contenu validé par l'enseignant le 24.11.2026.
// Escompte avec correction de la TVA : dans le chapitre TVA de l'option Finances (décision de l'enseignant du 24.12.2026).
import type { Chapitre } from './theorie';
import { C, D, P, enrichir, p, r3, s } from './theorie-cfc1';

const vide = (id: string, titre: string, resume: string, sections: Chapitre['sections']): Chapitre => ({ id, titre, niveau: 'CFC2', resume, sections });

/** Remplace les chapitres de 2ème CFC par leur version enrichie et ajoute, après les salaires, les trois chapitres nouveaux. */
export function enrichirCfc2(chapitres: Chapitre[]): Chapitre[] {
  const de = (id: string) => chapitres.find((c) => c.id === id)!;

  const enrichis: Record<string, Chapitre[]> = {
    // ───────────────────────────────────────────────────────────────────────────────── TVA
    tva: [
      enrichir(de('tva'), {
        bases: ["LTVA art. 10 (assujettissement, seuil de 100'000 francs)", "LTVA art. 25 (taux de l'impôt)"],
        objectifs: [
          "Calculer la TVA à partir d'un montant hors taxe ou TVA comprise.",
          'Comptabiliser un achat et une vente avec TVA, au net et au brut.',
          "Établir le décompte d'une période et comptabiliser le paiement à l'AFC.",
          "Corriger la TVA lors d'un rabais, d'une remise ou d'un retour.",
        ],
        termes: [
          { terme: 'TVA', definition: 'taxe sur la valeur ajoutée, impôt de la Confédération sur la consommation.' },
          { terme: 'Assujetti', definition: 'entreprise qui doit facturer la TVA et la verser à la Confédération.' },
          { terme: 'Hors taxe (HT)', definition: 'prix sans la TVA.' },
          { terme: 'TVA comprise (TTC)', definition: 'prix payé par le client, TVA incluse.' },
          { terme: 'TVA due', definition: "TVA facturée aux clients, que l'entreprise doit reverser." },
          { terme: 'Impôt préalable (IP)', definition: "TVA payée aux fournisseurs, que l'entreprise peut déduire." },
          { terme: 'AFC', definition: 'Administration fédérale des contributions, qui encaisse la TVA.' },
          { terme: 'Décompte', definition: "calcul, à la fin d'une période, de ce que l'entreprise doit à l'AFC." },
        ],
        apres: {
          Principe: [
            p("La TVA est un impôt sur la consommation : c'est le client final qui la supporte. L'entreprise ne fait que l'encaisser pour la Confédération. Elle n'est donc pour elle ni un produit ni une charge."),
            {
              type: 'exemple',
              enonce: "Un magasin achète un vélo 600.00 hors taxe et le revend 1'000.00 hors taxe, au taux de 8,1 %.",
              calcul: [
                'Le magasin paie au grossiste 600.00 + 48.60 de TVA. Le grossiste et ses propres fournisseurs reversent ces 48.60.',
                "Il encaisse du client 1'000.00 + 81.00 de TVA.",
                'Il reverse 81.00 − 48.60 = 32.40.',
              ],
              conclusion: "La Confédération reçoit 48.60 + 32.40 = 81.00, soit 8,1 % du prix final. Le magasin n'a rien payé de sa poche.",
            },
            {
              type: 'contraste',
              cas: [
                { titre: 'Vous connaissez le hors taxe', texte: ['TVA = hors taxe × taux.', "1'000.00 × 8,1 % = 81.00."] },
                { titre: 'Vous connaissez le montant TVA comprise', texte: ['Le prix TVA comprise vaut 108,1 % du prix hors taxe : 100 % de prix et 8,1 % de TVA.', 'TVA = TTC × taux ÷ (100 + taux).', "1'081.00 × 8,1 ÷ 108,1 = 81.00."] },
              ],
            },
            {
              type: 'exemple',
              enonce: 'Une facture de 249.90 hors taxe, au taux de 8,1 %.',
              calcul: ['249.90 × 8,1 % = 20.2419, arrondi aux 5 centimes : 20.25.', 'Montant TVA comprise : 249.90 + 20.25 = 270.15.'],
            },
          ],
          'Comptes utilisés': [
            p("La TVA due est une dette : elle est au passif. L'impôt préalable est une créance envers l'AFC : il est à l'actif."),
            {
              type: 'contraste',
              cas: [
                { titre: '1170 IP s/marchandises et services', texte: ["Ce que l'entreprise achète pour le revendre, et les services liés à ces achats.", 'Exemple : la TVA sur une facture de vélos destinés à la vente.'] },
                { titre: '1171 IP s/investissements et ACE', texte: ["Ce qui sert au fonctionnement de l'entreprise : biens durables et autres charges d'exploitation.", "Exemple : la TVA sur une camionnette, une réparation, l'électricité."] },
              ],
            },
          ],
          'Comptabilisation au net': [
            {
              type: 'exemple',
              enonce: "Vente de marchandises à crédit, 2'000.00 hors taxe, TVA 8,1 %.",
              raisonnement: r3('Créances clients, Ventes de marchandises et TVA due.', 'Un actif, un produit et un passif.', 'Les trois augmentent : la créance au débit, la vente et la TVA due au crédit.'),
              calcul: ["TVA : 2'000.00 × 8,1 % = 162.00. Le client devra 2'162.00."],
              lignes: [D('1100', 2162), C('3200', 2000), C('2200', 162)],
              effets: { actif: "Créances clients + 2'162.00", passif: 'TVA due + 162.00', resultat: "Produits + 2'000.00" },
              conclusion: "Le résultat augmente de 2'000.00 seulement : la TVA n'est pas un produit.",
              variante: {
                enonce: "Achat d'une camionnette à crédit, 20'000.00 hors taxe, TVA 8,1 %.",
                texte: ["La TVA payée est un impôt préalable sur un investissement : 1'620.00. Ce n'est pas un achat de marchandises : la dette va dans Autres dettes."],
                lignes: [D('1530', 20000), D('1171', 1620), C('2010', 21620)],
              },
            },
            { type: 'retenir', texte: "Au net : le hors taxe dans le compte de charge, d'actif ou de produit ; la TVA dans son compte ; le total TVA comprise dans la créance, la dette ou la banque." },
          ],
          'Comptabilisation au brut': [
            {
              type: 'contraste',
              cas: [
                { titre: 'Au net : une écriture', texte: ["La vente de 2'162.00 TVA comprise est séparée tout de suite."], lignes: [D('1100', 2162), C('3200', 2000), C('2200', 162)] },
                { titre: 'Au brut : deux écritures', texte: ['À la facture, puis à la fin de la période.'], lignes: [...s('1100', '3200', 2162), ...s('3200', '2200', 162)] },
              ],
            },
            p('Le résultat final est le même. Seul le moment où la TVA est séparée change.'),
          ],
          'Décompte et paiement': [
            {
              type: 'exemple',
              enonce: "Fin du trimestre : TVA due 3'321.00 ; impôt préalable 810.00 sur les marchandises et 1'644.30 sur les investissements et autres charges.",
              calcul: ["À verser : 3'321.00 − 810.00 − 1'644.30 = 866.70."],
              lignes: [D('2200', 3321), C('1170', 810), C('1171', 1644.3), C('2205', 866.7)],
              effets: { actif: "Impôt préalable − 2'454.30", passif: "TVA due − 3'321.00 ; Dettes AFC + 866.70", resultat: 'Aucun effet' },
              conclusion: 'Après le décompte, le compte TVA due et les deux comptes d’impôt préalable sont à zéro.',
              variante: { enonce: "Paiement à l'AFC par la banque.", lignes: s('2205', '1020', 866.7) },
            },
            { type: 'compteT', compte: '2200', debit: [P('IP marchandises', 810), P('IP investissements', 1644.3), P('Dettes AFC', 866.7)], credit: [P('TVA du trimestre', 3321)] },
          ],
        },
        // Avis pédagogique, action 8 (29.11.2026) : écritures confirmées par l'expert-comptable (AVIS_PEDAGOGUE.md, T1).
        sections: [
          {
            titre: 'Rabais, remises, retours et escomptes avec TVA',
            blocs: [
              p("Un rabais, une remise ou un retour diminue une facture déjà comptabilisée. La TVA de cette facture diminue dans la même proportion : on corrige le compte de TVA en même temps que le hors taxe. Un rabais inscrit sur la facture elle-même se déduit avant la TVA : on comptabilise directement le montant net, sans correction."),
              {
                type: 'exemple',
                enonce: 'Des marchandises achetées à crédit sont abîmées : le fournisseur accorde un rabais de 324.30, TVA 8,1 % comprise.',
                raisonnement: r3(
                  'Dettes fournisseurs, Déductions obtenues et IP s/marchandises et services.',
                  'Un passif, un compte qui corrige les achats (charge) et un actif.',
                  "La dette diminue au débit ; les déductions obtenues réduisent les achats, au crédit ; l'impôt préalable diminue, au crédit.",
                ),
                calcul: ['TVA comprise : 324.30 × 8,1 ÷ 108,1 = 24.30.', 'Hors taxe : 324.30 − 24.30 = 300.00.'],
                lignes: [D('2000', 324.3), C('4209', 300), C('1170', 24.3)],
                conclusion: "L'impôt préalable baisse de 24.30 : l'entreprise ne peut déduire que la TVA sur le prix finalement dû au fournisseur.",
                variante: {
                  enonce: "Retour au fournisseur de marchandises défectueuses, 1'081.00 TVA 8,1 % comprise.",
                  texte: ["Un retour défait une partie de l'achat : le hors taxe, 1'000.00, va au crédit des achats de marchandises, la TVA, 81.00, au crédit de l'impôt préalable."],
                  lignes: [D('2000', 1081), C('4200', 1000), C('1170', 81)],
                },
              },
              {
                type: 'exemple',
                enonce: "L'entreprise accorde à un client une remise de 216.20, TVA 8,1 % comprise, sur une vente à crédit.",
                raisonnement: r3(
                  'Déductions accordées, TVA due et Créances clients.',
                  'Un compte qui corrige les ventes (produit), un passif et un actif.',
                  'Les déductions accordées réduisent les ventes, au débit ; la TVA due diminue, au débit ; la créance diminue, au crédit.',
                ),
                calcul: ['TVA comprise : 216.20 × 8,1 ÷ 108,1 = 16.20.', 'Hors taxe : 216.20 − 16.20 = 200.00.'],
                lignes: [D('3209', 200), D('2200', 16.2), C('1100', 216.2)],
                variante: {
                  enonce: 'Un client renvoie des marchandises, 540.50 TVA 8,1 % comprise.',
                  texte: ['Le retour défait une partie de la vente : le hors taxe, 500.00, au débit des ventes de marchandises, la TVA, 40.50, au débit de la TVA due.'],
                  lignes: [D('3200', 500), D('2200', 40.5), C('1100', 540.5)],
                },
              },
              p("Pour une facture d'investissement ou d'une autre charge d'exploitation, la dette est en 2010 Autres dettes : le hors taxe diminue le compte de l'investissement ou de la charge, et la TVA se corrige dans 1171 IP s/investissements et ACE."),
              p("L'escompte se corrige de la même façon, mais au moment du paiement : on paie moins que la facture, et la différence contient une part de TVA."),
              {
                type: 'exemple',
                enonce: "Paiement par la banque d'une facture de marchandises de 2'702.50 (2'500.00 + TVA 8,1 %), sous déduction de 2 % d'escompte.",
                raisonnement: r3(
                  'Dettes fournisseurs, Banque, Déductions obtenues et IP s/marchandises et services.',
                  'Un passif, un actif, un compte qui corrige les achats (charge) et un actif.',
                  "La dette s'éteint en entier, au débit ; la banque diminue, au crédit ; les déductions obtenues réduisent les achats et l'impôt préalable diminue, au crédit.",
                ),
                calcul: [
                  "Escompte TVA comprise : 2'702.50 × 2 % = 54.05.",
                  'TVA comprise dans l’escompte : 54.05 × 8,1 ÷ 108,1 = 4.05.',
                  'Escompte hors taxe : 54.05 − 4.05 = 50.00.',
                  "Montant payé : 2'702.50 − 54.05 = 2'648.45.",
                ],
                lignes: [D('2000', 2702.5), C('1020', 2648.45), C('4209', 50), C('1170', 4.05)],
                variante: {
                  enonce: "Un client paie par la banque une facture de 8'107.50 (7'500.00 + TVA 8,1 %), sous déduction de 2 % d'escompte.",
                  texte: ["Escompte TVA comprise : 162.15, dont 150.00 hors taxe au débit des déductions accordées et 12.15 de TVA au débit de la TVA due. La banque reçoit 7'945.35 ; la créance s'éteint en entier."],
                  lignes: [D('1020', 7945.35), D('3209', 150), D('2200', 12.15), C('1100', 8107.5)],
                },
              },
              {
                type: 'contraste',
                cas: [
                  { titre: 'Rabais, remise, retour', texte: ['La TVA se corrige toujours.', "On inscrit la TVA du rabais du côté opposé à celui de la facture."] },
                  { titre: 'Escompte', texte: ["La TVA se corrige aussi, au moment du paiement.", "En 2ème CFC, les écritures d'escompte se passent sans TVA."] },
                ],
              },
              { type: 'retenir', texte: "La TVA suit le hors taxe : quand le hors taxe d'une facture diminue, sa TVA diminue aussi, et on l'inscrit du côté opposé à celui de la facture." },
            ],
          },
        ],
        erreurs: [
          { erreur: 'Oublier la TVA.', correction: "Si l'entreprise est assujettie, chaque achat et chaque vente soumis portent une ligne de TVA." },
          { erreur: 'Appliquer le taux au montant TVA comprise.', correction: "8,1 % de 1'081.00 font 87.55, et non 81.00. À partir d'un montant TVA comprise, on multiplie par 8,1 et on divise par 108,1." },
          { erreur: 'Passer la TVA en charge ou en produit.', correction: "La TVA payée n'est pas un coût et la TVA encaissée n'est pas une vente : elles vont dans les comptes de TVA." },
          { erreur: "Se tromper de compte d'impôt préalable.", correction: "Marchandises et services d'un côté, investissements et autres charges d'exploitation de l'autre." },
          { erreur: 'Arrêter le décompte trop tôt.', correction: "Virer l'impôt préalable ne suffit pas : le solde de TVA due doit encore être viré à Dettes AFC." },
          { erreur: "Passer un rabais ou un retour sans corriger la TVA.", correction: "Le montant TVA comprise se décompose : le hors taxe dans le compte de déductions ou de marchandises, la TVA dans le compte de TVA de la facture d'origine." },
        ],
        questions: [
          { question: "Pourquoi la TVA encaissée auprès d'un client n'augmente-t-elle pas le bénéfice ?", reponse: "Parce qu'elle est due à la Confédération : elle est inscrite au passif, dans TVA due, et non dans un compte de produit." },
          { question: "L'entreprise reçoit une facture d'électricité de 300.00 hors taxe, à payer. Quelle écriture au net ?", reponse: 'Électricité, gaz 300.00 et IP s/investissements et ACE 24.30 au débit ; Autres dettes 324.30 au crédit.' },
          { question: "TVA due 2'430.00, impôt préalable 1'180.00 au total. Quel montant va dans Dettes AFC ?", reponse: "2'430.00 − 1'180.00 = 1'250.00." },
          { question: 'Après le décompte et avant le paiement, quels comptes de TVA ont encore un solde ?', reponse: 'Un seul : Dettes AFC.' },

          { question: "Un client renvoie des marchandises, 270.25 TVA 8,1 % comprise. Quelle écriture au net ?", reponse: 'Ventes de marchandises 250.00 et TVA due 20.25 au débit ; Créances clients 270.25 au crédit.' },
        ],
        liens: { module: 'tva-ecritures', exercices: ['prop-cfc2-electro-saleve-tva', 'dossier-cfc2-outils-et-cie-tva'] },
      }),
    ],

    // ─────────────────────────────────────────────────────────────────────────── Amortissements
    amortissements: [
      enrichir(de('amortissements'), {
        objectifs: [
          'Calculer un amortissement linéaire ou dégressif, avec ou sans prorata.',
          'Comptabiliser un amortissement selon la méthode directe ou indirecte.',
          "Calculer la valeur comptable d'une immobilisation.",
        ],
        termes: [
          { terme: "Valeur d'acquisition", definition: "ce que le bien a coûté le jour de l'achat." },
          { terme: 'Amortissement', definition: "perte de valeur d'un bien durable, enregistrée comme charge de l'exercice." },
          { terme: 'Valeur comptable', definition: "valeur d'acquisition moins les amortissements cumulés." },
          { terme: 'FAC', definition: "fonds d'amortissements cumulés : compte qui réunit les amortissements dans la méthode indirecte." },
          { terme: 'Prorata temporis', definition: "calcul en proportion du nombre de mois d'utilisation." },
        ],
        apres: {
          'Pourquoi amortir ?': [
            p("Sans amortissement, le bilan continuerait d'afficher le prix payé pour un véhicule qui a déjà roulé cinq ans. Et passer tout le prix en charge l'année de l'achat ferait porter à un seul exercice le coût d'un bien qui sert plusieurs années."),
            p("L'amortissement répartit ce coût sur les années d'utilisation. C'est une charge sans sortie d'argent : l'argent est sorti le jour de l'achat."),
          ],
          'Calcul : linéaire ou dégressif': [
            {
              type: 'exemple',
              enonce: "Véhicule acheté 32'000.00 le 1er janvier, amorti au taux de 25 %.",
              calcul: [
                "Linéaire : 32'000.00 × 25 % = 8'000.00 chaque année.",
                "Dégressif, 1re année : 32'000.00 × 25 % = 8'000.00 ; il reste 24'000.00.",
                "Dégressif, 2e année : 24'000.00 × 25 % = 6'000.00 ; il reste 18'000.00.",
                "Dégressif, 3e année : 18'000.00 × 25 % = 4'500.00 ; il reste 13'500.00.",
              ],
              conclusion: "En linéaire, la valeur comptable baisse de 8'000.00 par an. En dégressif, l'amortissement diminue d'année en année.",
            },
            {
              type: 'tableau',
              entetes: ['Année', 'Linéaire', 'Valeur comptable', 'Dégressif', 'Valeur comptable'],
              lignes: [
                ['1', "8'000.00", "24'000.00", "8'000.00", "24'000.00"],
                ['2', "8'000.00", "16'000.00", "6'000.00", "18'000.00"],
                ['3', "8'000.00", "8'000.00", "4'500.00", "13'500.00"],
              ],
            },
            {
              type: 'exemple',
              enonce: "Même véhicule, acheté le 1er octobre : amortissement linéaire de la première année.",
              calcul: ["Trois mois d'utilisation : 8'000.00 × 3 ÷ 12 = 2'000.00."],
              conclusion: "Les années suivantes, l'amortissement est compté en entier. Si le bien est vendu en cours d'année, l'énoncé dit s'il faut aussi un prorata.",
            },
          ],
          'Comptabilisation : directe ou indirecte': [
            {
              type: 'exemple',
              enonce: "Amortissement du véhicule, 8'000.00, méthode indirecte.",
              raisonnement: r3('Amortissements et FAC s/véhicules.', "Une charge et un compte correctif d'actif.", "La charge augmente au débit ; le fonds d'amortissements augmente au crédit."),
              lignes: s('6800', '1539', 8000),
              effets: { actif: "Valeur comptable du véhicule − 8'000.00", resultat: "Charges + 8'000.00 : le bénéfice diminue" },
              variante: { enonce: 'Le même amortissement, méthode directe.', texte: ['Le compte Véhicules est crédité directement.'], lignes: s('6800', '1530', 8000) },
            },
            {
              type: 'contraste',
              cas: [
                { titre: 'Méthode directe, après deux ans', texte: ["Véhicules : 16'000.00.", "Le compte montre la valeur comptable ; on ne voit plus le prix d'achat."] },
                { titre: 'Méthode indirecte, après deux ans', texte: ["Véhicules : 32'000.00 ; FAC s/véhicules : 16'000.00.", "Valeur comptable : 32'000.00 − 16'000.00 = 16'000.00. On voit le prix d'achat et ce qui est déjà amorti."] },
              ],
            },
          ],
          "Vente d'une immobilisation": [
            {
              type: 'exemple',
              enonce: "Le premier cas ci-dessus, pas à pas : machine achetée 20'000.00, amortie de 15'000.00, vendue 6'000.00.",
              calcul: [
                "Valeur comptable : 20'000.00 − 15'000.00 = 5'000.00.",
                "Résultat de la vente : 6'000.00 − 5'000.00 = 1'000.00 de bénéfice.",
                "La machine quitte le bilan : on solde son compte, 20'000.00 au crédit, et son fonds d'amortissements, 15'000.00 au débit.",
                "L'argent reçu, 6'000.00, va au débit de la banque ; le bénéfice, 1'000.00, au crédit de Produits exceptionnels.",
              ],
              conclusion: "Contrôle : 6'000.00 + 15'000.00 = 21'000.00 au débit ; 20'000.00 + 1'000.00 = 21'000.00 au crédit.",
            },
          ],
        },
        erreurs: [
          { erreur: "Calculer l'amortissement dégressif sur la valeur d'acquisition.", correction: 'Le taux dégressif s’applique à la valeur comptable du début de l’exercice.' },
          { erreur: "Oublier le prorata l'année de l'achat.", correction: "On ne compte que les mois d'utilisation : amortissement annuel × mois ÷ 12." },
          { erreur: 'Créditer la banque.', correction: "L'amortissement ne fait sortir aucun argent : on crédite l'immobilisation ou son fonds d'amortissements." },
          { erreur: "En méthode indirecte, créditer le compte de l'immobilisation.", correction: "Le compte du bien garde sa valeur d'acquisition ; c'est le compte FAC qui est crédité." },
        ],
        questions: [
          { question: "Une machine de 45'000.00 est amortie de 30 % en dégressif. Quel est l'amortissement de la 2e année ?", reponse: "1re année : 13'500.00, il reste 31'500.00. 2e année : 31'500.00 × 30 % = 9'450.00." },
          { question: "Mobilier de 9'000.00 acheté le 1er septembre, amorti linéairement de 10 %. Amortissement de l'année ?", reponse: "Amortissement annuel : 900.00. Quatre mois : 900.00 × 4 ÷ 12 = 300.00." },
          { question: "Machines et appareils 26'000.00, FAC s/machines et appareils 15'600.00. Quelle est la valeur comptable ?", reponse: "26'000.00 − 15'600.00 = 10'400.00." },
          { question: "L'amortissement fait-il sortir de l'argent de la banque ?", reponse: "Non : c'est une charge calculée. L'argent est sorti lors de l'achat." },
        ],
        liens: { module: 'amortissements-ecritures', exercices: ['prop-cfc2-imprimerie-mandement', 'dossier-cfc3-menuiserie-grandjean'] },
      }),
    ],

    // ─────────────────────────────────────────────────────────────────────────── Transitoires
    transitoires: [
      enrichir(de('transitoires'), {
        objectifs: [
          "Reconnaître une charge ou un produit à régulariser à la clôture.",
          'Passer les écritures de régularisation au 31 décembre.',
          'Extourner ces écritures au 1er janvier.',
        ],
        termes: [
          { terme: 'Régularisation', definition: "écriture de clôture qui rattache une charge ou un produit à l'exercice qu'il concerne." },
          { terme: 'Actif transitoire', definition: "avoir de l'entreprise à la clôture : une charge payée d'avance ou un produit à recevoir." },
          { terme: 'Passif transitoire', definition: "dette de l'entreprise à la clôture : une charge à payer ou un produit encaissé d'avance, ou des escomptes à accorder." },
          { terme: 'Extourne', definition: "écriture inverse, passée au 1er janvier." },
        ],
        apres: {
          'La méthode en quatre questions': [
            // Aide de l'enseignant pour le calcul des mois (cours de 2ème CFC, ch. 23), reprise le 30.11.2026.
            {
              type: 'contraste',
              cas: [
                { titre: "Payé ou reçu d'avance : on part du 31 décembre", texte: ["On compte les mois de l'exercice suivant, du 1er janvier à la fin de la période.", "Prime payée le 1er octobre pour douze mois : de janvier à septembre, neuf mois."] },
                { titre: "À payer ou à recevoir : on va jusqu'au 31 décembre", texte: ["On compte les mois de l'exercice, du début de la période au 31 décembre.", "Intérêt annuel payable chaque 30 septembre : d'octobre à décembre, trois mois."] },
              ],
            },
            p("La contrepartie d'un compte transitoire est toujours un compte de charge ou de produit : aucun argent ne bouge au 31 décembre."),
          ],
          'Exemples au 31 décembre': [
            {
              type: 'exemple',
              enonce: "Prime d'assurance de 1'560.00 payée le 1er octobre pour douze mois.",
              raisonnement: r3('Actifs transitoires et Assurances.', 'Un actif et une charge.', "L'actif augmente au débit ; la charge diminue au crédit."),
              calcul: ["Neuf mois concernent l'exercice suivant : 1'560.00 × 9 ÷ 12 = 1'170.00."],
              lignes: s('1300', '6300', 1170),
              effets: { actif: "Actifs transitoires + 1'170.00", resultat: "Charges − 1'170.00 : le bénéfice augmente" },
              conclusion: "Le compte Assurances ne montre plus que 390.00 : la part de l'exercice, trois mois.",
              variante: {
                enonce: "Le loyer de décembre, 2'800.00, n'est pas encore payé au 31 décembre.",
                texte: ["La charge existe, même sans paiement : on l'ajoute, avec une dette en face."],
                lignes: s('6000', '2300', 2800),
              },
            },
            { type: 'compteT', compte: '6300', debit: [P('Prime payée le 1er octobre', 1560)], credit: [P("Part de l'exercice suivant", 1170), P("Charge de l'exercice", 390)] },
            // Avis pédagogique, action 9 (29.11.2026) : les quatre cas, d'après le manuel CREME, vol. 3, ch. 23.
            {
              type: 'contraste',
              cas: [
                { titre: "Actif transitoire : charge payée d'avance", texte: ["Payée cette année, elle concerne en partie l'exercice suivant.", "Publicité de 9'600.00 payée le 1er août pour douze mois : sept mois concernent l'exercice suivant."], lignes: s('1300', '6600', 5600) },
                { titre: 'Actif transitoire : produit à recevoir', texte: ["Gagné cette année, il sera encaissé l'an prochain.", "Intérêt annuel de 4'000.00 d'un prêt accordé, encaissé chaque 31 mars : neuf mois sont courus au 31 décembre."], lignes: s('1300', '6950', 3000) },
                { titre: 'Passif transitoire : charge à payer', texte: ["Consommée cette année, elle sera payée l'an prochain.", "Salaires de décembre, 6'500.00, versés le 5 janvier."], lignes: s('5200', '2300', 6500) },
                { titre: "Passif transitoire : produit reçu d'avance", texte: ["Encaissé cette année, il concerne en partie l'exercice suivant.", "Intérêt de 3'000.00 reçu le 1er octobre pour six mois d'avance : trois mois concernent l'exercice suivant."], lignes: s('6950', '2300', 1500) },
              ],
            },
            {
              type: 'exemple',
              enonce: "Prêt de 60'000.00 accordé le 1er avril à 4 % ; l'intérêt annuel sera encaissé le 31 mars de l'année suivante.",
              calcul: [
                '1. Compte à corriger : Produits financiers.',
                "2. Déjà comptabilisé : rien, l'intérêt n'est pas encore encaissé.",
                "3. Part de l'exercice : neuf mois, du 1er avril au 31 décembre ; 60'000.00 × 4 % × 9 ÷ 12 = 1'800.00.",
                '4. Correction : un produit à recevoir, Actifs transitoires au débit, Produits financiers au crédit.',
              ],
              lignes: s('1300', '6950', 1800),
              effets: { actif: "Actifs transitoires + 1'800.00", resultat: "Produits + 1'800.00 : le bénéfice augmente" },
              conclusion: "L'exercice compte bien neuf mois d'intérêt, même si l'argent n'arrive qu'en mars.",
            },
          ],
          'Extourne au 1er janvier': [
            p("L'extourne d'une charge à payer évite de compter la charge deux fois. Quand le loyer de décembre sera payé en janvier, il s'inscrira au débit du compte Loyers, où l'extourne a laissé le même montant au crédit : les deux s'annulent."),
            { type: 'compteT', compte: '6000', debit: [P('Loyer de décembre, payé en janvier', 2800)], credit: [P('Extourne au 1er janvier', 2800)] },
          ],
        },
        sections: [
          {
            // Texte accepté par l'enseignant le 26.12.2026 (règle du 04.12.2026 : calcul sur les ventes TVA comprise).
            titre: 'Cas particulier : les escomptes à accorder',
            blocs: [
              p("Une facture de fin décembre peut offrir un escompte au client qui paie vite, par exemple 2 % à dix jours. Le client paiera en janvier et déduira alors son escompte. Mais la vente est déjà dans le chiffre d'affaires de l'année qui se termine : sans correction, ce chiffre d'affaires est trop élevé."),
              p("Au 31 décembre, on estime donc les escomptes qui seront déduits et on les comptabilise tout de suite : Déductions accordées au débit, Passifs transitoires au crédit. Ici, on ne compte pas de mois : on applique le taux d'escompte aux ventes concernées."),
              p("On classe ce cas avec les produits reçus d'avance, car l'écriture a la même forme. Mais rien n'a été encaissé : l'escompte concerne une vente de cette année."),
              {
                type: 'exemple',
                enonce: "Ventes à crédit de fin décembre : 24'500.00, TVA comprise, payables à dix jours avec 2 % d'escompte. Ces clients paient d'habitude dans le délai.",
                calcul: ["Escomptes à accorder : 24'500.00 × 2 % = 490.00."],
                effets: { passif: 'Passifs transitoires + 490.00', resultat: "Chiffre d'affaires − 490.00 : le bénéfice diminue" },
                variante: {
                  enonce: "Ventes à crédit de 36'000.00, même escompte ; on estime que la moitié sera payée dans le délai.",
                  texte: ["36'000.00 ÷ 2 × 2 % = 360.00."],
                },
              },
              {
                type: 'ecritures',
                exemples: [
                  { cas: '31.12 : escomptes à accorder', lignes: s('3209', '2300', 490) },
                  { cas: '01.01 : extourne', lignes: s('2300', '3209', 490) },
                  { cas: 'Janvier : les clients paient par la banque', lignes: [D('1020', 24010), D('3209', 490), C('1100', 24500)] },
                ],
              },
              p("Dans la nouvelle année, le compte Déductions accordées reçoit 490.00 au crédit, puis 490.00 au débit : il revient à zéro si l'estimation était exacte."),
              { type: 'compteT', compte: '3209', debit: [P('Escomptes déduits en janvier', 490)], credit: [P('Extourne au 1er janvier', 490)] },
              p('En 2ème CFC, ces écritures se passent sans TVA. Avec la TVA, une partie de l’escompte corrige la TVA due au moment du paiement.'),
              { type: 'retenir', texte: "L'escompte suit la vente. Il diminue le chiffre d'affaires de l'année où la marchandise a été vendue." },
            ],
          },
        ],
        erreurs: [
          { erreur: 'Confondre actif et passif transitoire.', correction: "Payé d'avance : l'entreprise a un avoir, c'est un actif. Pas encore payé : elle doit, c'est un passif." },
          { erreur: "Régulariser le montant entier au lieu de la part concernée.", correction: "Payé ou reçu d'avance : on compte les mois de l'exercice suivant, à partir du 31 décembre. À payer ou à recevoir : on compte les mois de l'exercice, jusqu'au 31 décembre." },
          { erreur: "Oublier l'extourne au 1er janvier.", correction: "Sans extourne, le compte transitoire reste ouvert et le résultat de l'année suivante est faux : une charge ou un produit y manque (montant payé ou reçu d'avance) ou y est compté à tort, alors qu'il l'a déjà été dans l'exercice précédent (montant à payer ou à recevoir)." },
          { erreur: "Attendre le paiement de janvier pour tenir compte de l'escompte.", correction: "La vente est de décembre : l'escompte se comptabilise au 31 décembre." },
          { erreur: 'Créditer la banque au 31 décembre.', correction: "Aucun argent ne bouge à la clôture : l'écriture oppose un compte transitoire et un compte de charge ou de produit." },
        ],
        questions: [
          { question: "Un loyer de 3'400.00 pour janvier a été payé le 28 décembre. Quelle écriture au 31 décembre ?", reponse: "Actifs transitoires / Loyers, 3'400.00." },
          { question: "L'électricité de décembre, estimée à 380.00, sera facturée en janvier. Quelle écriture ?", reponse: 'Électricité, gaz / Passifs transitoires, 380.00.' },
          { question: "Une prime d'assurance de 960.00 est payée le 1er mars pour douze mois. Quel montant régulariser ?", reponse: "Deux mois concernent l'exercice suivant : 960.00 × 2 ÷ 12 = 160.00." },
          { question: "Quel est l'effet sur le bénéfice d'une charge à payer comptabilisée au 31 décembre ?", reponse: 'La charge augmente : le bénéfice diminue.' },
          { question: "Le 1er décembre, un emprunteur verse 900.00 d'intérêts pour trois mois d'avance (décembre à février), comptabilisés en Produits financiers. Quelle écriture au 31 décembre ?", reponse: "Deux mois concernent l'exercice suivant : 900.00 × 2 ÷ 3 = 600.00, un produit reçu d'avance : Produits financiers / Passifs transitoires, 600.00." },
        ],
        liens: { module: 'transitoires-ecritures', exercices: ['prop-cfc2-imprimerie-mandement', 'dossier-cfc3-ecole-babel-transitoires'] },
      }),
    ],

    // ─────────────────────────────────────────────────────────────────── Pertes sur créances, ducroire
    creances: [
      enrichir(de('creances'), {
        objectifs: [
          'Comptabiliser une perte sur créance et une créance douteuse.',
          "Calculer et comptabiliser l'ajustement du ducroire.",
          "Comptabiliser l'encaissement d'une créance déjà amortie.",
        ],
        termes: [
          { terme: 'Débiteur', definition: "celui qui doit de l'argent ; ici, le client." },
          { terme: 'Créance douteuse', definition: 'créance dont le paiement est devenu incertain.' },
          { terme: 'Acte de défaut de biens', definition: "document officiel qui constate qu'une poursuite n'a pas permis de payer le créancier." },
          { terme: 'Ducroire', definition: 'estimation des pertes probables sur les créances clients.' },
        ],
        apres: {
          'Créances douteuses': [
            {
              type: 'exemple',
              enonce: "Une créance douteuse de 5'400.00 : le client verse finalement 1'900.00 par la banque, pour solde de tout compte.",
              raisonnement: r3('Banque, Pertes s/créances et Créances douteuses.', 'Un actif, un compte qui diminue le chiffre d’affaires et un actif.', "La banque et la perte augmentent au débit ; la créance douteuse s'éteint au crédit."),
              calcul: ["Perte : 5'400.00 − 1'900.00 = 3'500.00."],
              lignes: [D('1020', 1900), D('3805', 3500), C('1108', 5400)],
              effets: { actif: "Banque + 1'900.00 ; Créances douteuses − 5'400.00", resultat: "Pertes s/créances + 3'500.00 : le bénéfice diminue" },
            },
            p('Si l’entreprise avance des frais de poursuite, elle les ajoute à ce que le client lui doit : ils sont à la charge du débiteur.'),
            { type: 'ecritures', exemples: [{ cas: 'Frais de poursuite avancés par la banque, 70.00', lignes: s('1100', '1020', 70) }] },
          ],
          'Le ducroire': [
            {
              type: 'exemple',
              enonce: "Créances clients au 31 décembre 72'000.00 ; ducroire voulu 5 % ; ducroire existant 2'900.00.",
              calcul: ["Ducroire nécessaire : 72'000.00 × 5 % = 3'600.00.", "Il manque 3'600.00 − 2'900.00 = 700.00."],
              lignes: s('3805', '1109', 700),
              effets: { actif: 'Créances nettes − 700.00', resultat: 'Pertes s/créances + 700.00 : le bénéfice diminue' },
              variante: {
                enonce: "L'exercice suivant, créances de 56'000.00 ; le ducroire est de 3'600.00.",
                texte: ["Ducroire nécessaire : 56'000.00 × 5 % = 2'800.00. Il y a 800.00 de trop : on le diminue."],
                lignes: s('1109', '3805', 800),
              },
            },
            { type: 'compteT', compte: '1109', debit: [P('SPB', 3600)], credit: [P('SÀN', 2900), P('Ajustement', 700)] },
            { type: 'tableau', entetes: ['Au bilan', 'CHF'], lignes: [['Créances clients', "72'000.00"], ['Ducroire', "−3'600.00"], ['Créances nettes', "68'400.00"]] },
            // Taux admis par le fisc : manuel E&S 2022, vol. 3, ch. 24, § 1.3 ; formulation nuancée par l'expert-comptable (01.12.2026).
            p("Le taux du ducroire dépend du risque. En pratique, les administrations fiscales admettent souvent un ducroire forfaitaire d'environ 5 % des créances sur les clients suisses et 10 % sur les clients étrangers (le manuel cite 15 % pour les créances en monnaie étrangère) ; ces taux varient selon les cantons. Un ducroire plus élevé diminue le bénéfice imposable : il doit être justifié."),
            // Décision de l'enseignant du 30.11.2026 : la méthode du manuel (utilisation de la provision) est admise.
            p("Pendant l'année, une perte de 1'200.00 survient. Deux façons de faire sont admises ; elles donnent le même ducroire et la même perte au 31 décembre."),
            {
              type: 'contraste',
              cas: [
                { titre: 'Ajustement par différence', texte: ["La perte va en Pertes s/créances. Le ducroire n'est touché qu'au 31 décembre : il passe de 2'900.00 à 3'600.00, soit + 700.00."], lignes: [...s('3805', '1100', 1200), ...s('3805', '1109', 700)] },
                { titre: 'Utilisation de la provision (manuel)', texte: ["La perte est passée, puis couverte par le ducroire. Il reste 1'700.00 ; au 31 décembre, il faut 3'600.00 − 1'700.00 = 1'900.00."], lignes: [...s('3805', '1100', 1200), ...s('1109', '3805', 1200), ...s('3805', '1109', 1900)] },
              ],
            },
          ],
        },
        sections: [
          {
            titre: 'Perte, créance douteuse ou ducroire ?',
            blocs: [
              {
                type: 'tableau',
                entetes: ['Situation', 'Écriture'],
                lignes: [
                  ['La perte est certaine.', '3805 Pertes s/créances / 1100 Créances clients (ou 1108, si la créance était déjà douteuse)'],
                  ["Le paiement d'un client connu devient incertain (pour aller plus loin).", '1108 Créances douteuses / 1100 Créances clients'],
                  ["Au 31 décembre, on estime les pertes probables sur l'ensemble des clients : ici, le ducroire augmente.", '3805 Pertes s/créances / 1109 Ducroire'],
                ],
              },
            ],
          },
        ],
        erreurs: [
          { erreur: 'Repasser le ducroire entier chaque année.', correction: "On ne comptabilise que la différence entre le ducroire nécessaire et le ducroire existant." },
          { erreur: 'Traiter une créance douteuse comme une perte.', correction: "Le virement en Créances douteuses est un reclassement à l'actif : le résultat ne change pas." },
          { erreur: "Passer en vente l'encaissement d'une créance déjà amortie.", correction: "Ce n'est pas une vente de l'exercice : c'est un produit exceptionnel." },
          { erreur: 'Corriger la TVA sur une perte.', correction: 'Dans ce cours, la TVA n’est pas corrigée sur les pertes sur créances.' },
        ],
        questions: [
          { question: "Créances 85'000.00, taux 4 %, ducroire existant 2'500.00. Quelle écriture ?", reponse: "Nécessaire : 3'400.00. Il manque 900.00 : Pertes s/créances / Ducroire, 900.00." },
          { question: "Un client en faillite devait 1'730.00. Quelle écriture ?", reponse: "Pertes s/créances / Créances clients, 1'730.00." },
          { question: 'Un client dont la créance a été amortie l’an dernier verse 620.00 par la banque. Quelle écriture ?', reponse: 'Banque / Produits exceptionnels, 620.00.' },
          { question: 'Le ducroire a-t-il un solde débiteur ou créditeur ?', reponse: "Créditeur : c'est un compte de l'actif qui vient en diminution des créances." },
        ],
        liens: { module: 'creances-ecritures', exercices: ['prop-cfc2-sport-evasion-creances', 'dossier-cfc3-meubles-confort-creances'] },
      }),
    ],

    // ─────────────────────────────────────────────────────────────────────────── Salaires
    salaires: [
      enrichir(de('salaires'), {
        objectifs: [
          'Calculer un salaire net à partir du brut et des taux donnés.',
          "Comptabiliser le salaire, les retenues et les charges sociales de l'employeur.",
          'Établir la déclaration annuelle des salaires.',
        ],
        termes: [
          { terme: 'Salaire brut', definition: 'salaire convenu, avant les retenues.' },
          { terme: 'Retenues', definition: "cotisations de l'employé, prélevées sur son salaire par l'employeur." },
          { terme: 'Salaire net', definition: 'salaire brut moins les retenues.' },
          { terme: 'Charges sociales', definition: "cotisations payées par l'employeur en plus du salaire." },
          { terme: 'Masse salariale', definition: "somme des salaires bruts versés pendant l'année." },
        ],
        apres: {
          'Du brut au net': [
            {
              type: 'exemple',
              enonce: "Salaire brut de 6'200.00 ; retenues données par l'énoncé : AVS/AI/APG/AC 6,4 %, LPP 5 %.",
              calcul: ["Retenue AVS/AI/APG/AC : 6'200.00 × 6,4 % = 396.80.", "Retenue LPP : 6'200.00 × 5 % = 310.00.", "Salaire net : 6'200.00 − 396.80 − 310.00 = 5'493.20."],
            },
          ],
          Comptabilisation: [
            {
              type: 'exemple',
              enonce: "Le salaire brut de 6'200.00 vu plus haut, versé par la banque, en une écriture composée.",
              raisonnement: r3('Salaires, Dette AVS, Dette LPP et Banque.', 'Une charge, deux passifs et un actif.', 'La charge augmente au débit pour le brut ; les dettes augmentent et la banque diminue au crédit.'),
              lignes: [D('5200', 6200), C('2170', 396.8), C('2171', 310), C('1020', 5493.2)],
              effets: { actif: "Banque − 5'493.20", passif: 'Dettes envers les assurances + 706.80', resultat: "Charges + 6'200.00" },
              variante: {
                enonce: "Cotisations de l'employeur, aux mêmes taux.",
                texte: ["Elles s'ajoutent au salaire : le coût total de l'employé est de 6'906.80 pour le mois."],
                lignes: [D('5270', 706.8), C('2170', 396.8), C('2171', 310)],
              },
            },
            { type: 'compteT', compte: '2170', debit: [P('Paiement à la caisse', 793.6)], credit: [P("Retenue de l'employé", 396.8), P("Part de l'employeur", 396.8)] },
            {
              type: 'tableau',
              entetes: ['Point de vue', 'Montant', 'CHF'],
              lignes: [["L'employé", 'Salaire net reçu', "5'493.20"], ['Le contrat', 'Salaire brut', "6'200.00"], ["L'employeur", 'Brut + charges sociales', "6'906.80"]],
            },
            { type: 'ecritures', exemples: [{ cas: 'Avance sur salaire de 500.00 virée par la banque', lignes: s('1140', '1020', 500) }] },
          ],
        },
        sections: [
          {
            // Texte accepté par l'enseignant le 25.12.2026 (convention du 03.12.2026, corrigés CREME).
            // Genève : versement direct par la caisse, art. 11A RAF (J 5 10.01), état au 01.01.2026.
            titre: 'Les allocations familiales',
            blocs: [
              p("Un employé qui a des enfants à charge a droit à une allocation chaque mois. C'est la caisse d'allocations familiales qui la finance, pas directement l'entreprise. Deux cas existent :"),
              {
                type: 'liste',
                items: [
                  "À Genève, en principe, la caisse la verse directement à l'employé. L'entreprise ne comptabilise que sa cotisation.",
                  "Ailleurs en Suisse, en général, l'employeur la verse avec le salaire. Il l'avance pour la caisse : c'est le cas de l'exemple ci-dessous.",
                ],
              },
              p("Dans les deux cas, l'employeur paie à la caisse une cotisation calculée sur les salaires bruts, même si aucun employé n'a d'enfant. À Genève, l'employé ne paie rien : aucune retenue n'apparaît sur sa fiche de salaire."),
              p('Un seul compte suit les deux opérations, 2172 Dette ALFA : la cotisation due au crédit, les allocations avancées au débit.'),
              {
                type: 'exemple',
                enonce: "Le salaire brut de 6'200.00 vu plus haut, avec une allocation de 300.00 pour un enfant, versée par l'employeur. Cotisation de l'employeur : 2,4 % (montant et taux donnés par l'énoncé).",
                calcul: [
                  "Les retenues se calculent sur le salaire brut, sans l'allocation : 396.80 et 310.00.",
                  "Montant versé : 5'493.20 + 300.00 = 5'793.20.",
                  "Cotisation de l'employeur : 6'200.00 × 2,4 % = 148.80.",
                  "Coût total de l'employé pour le mois, avec cette cotisation : 6'906.80 + 148.80 = 7'055.60.",
                ],
              },
              {
                type: 'ecritures',
                exemples: [
                  { cas: 'Salaire et allocation versés par la banque', lignes: [D('5200', 6200), D('2172', 300), C('2170', 396.8), C('2171', 310), C('1020', 5793.2)] },
                  { cas: "Cotisation de l'employeur", lignes: s('5270', '2172', 148.8) },
                ],
              },
              p('Le règlement avec la caisse : on compare les deux côtés du compte 2172.'),
              {
                type: 'tableau',
                entetes: ['Salaires bruts du mois', 'Cotisation due', 'Allocations avancées', 'Solde', 'Écriture'],
                lignes: [
                  ["6'200.00", '148.80', '300.00', '151.20 à recevoir', '1020 / 2172'],
                  ["20'000.00", '480.00', '300.00', '180.00 à payer', '2172 / 1020'],
                ],
              },
              { type: 'retenir', texte: "L'allocation n'est pas une charge de l'entreprise. Sa charge est la cotisation (5270)." },
            ],
          },
          {
            // Texte accepté par l'enseignant le 26.12.2026 (convention du 03.12.2026, corrigés CREME).
            // Déduction de coordination de 2027 : OFAS, 26'880 francs. À revoir quand elle change.
            titre: 'LPP, LAA et frais AVS : un décompte plus détaillé',
            blocs: [
              p("Jusqu'ici, toutes les cotisations étaient calculées sur le salaire brut, pour simplifier. Voici trois particularités d'un vrai décompte. L'énoncé donne toujours les taux et les montants."),
              {
                type: 'liste',
                items: [
                  "LPP (caisse de pension) : elle se calcule en règle générale sur le salaire coordonné, c'est-à-dire le salaire brut moins la déduction de coordination. La partie déduite est déjà couverte par l'AVS. En 2027, la déduction est de 26'880 francs par an, soit 2'240.00 par mois.",
                  "LAA (assurance-accidents) : l'employeur paie la prime des accidents professionnels. Celle des accidents non professionnels est en principe à la charge de l'employé : elle est retenue sur son salaire.",
                  "Frais d'administration AVS : la caisse AVS les facture en plus des cotisations. L'employeur les paie seul.",
                ],
              },
              p("À Genève s'ajoute une petite cotisation cantonale d'assurance-maternité, payée à parts égales. Nous la laissons de côté."),
              {
                type: 'exemple',
                enonce: "Salaire brut de 6'200.00. AVS/AI/APG/AC 6,4 % ; LPP 5 % du salaire coordonné ; LAA, accidents non professionnels, 1 % ; frais d'administration AVS 0,25 % du salaire brut. Pour l'AVS/AI/APG/AC et la LPP, l'employeur paie autant que l'employé.",
                calcul: [
                  "AVS/AI/APG/AC : 6'200.00 × 6,4 % = 396.80.",
                  "Salaire coordonné : 6'200.00 − 2'240.00 = 3'960.00. LPP : 3'960.00 × 5 % = 198.00.",
                  "LAA : 6'200.00 × 1 % = 62.00.",
                  "Salaire net : 6'200.00 − 396.80 − 198.00 − 62.00 = 5'543.20.",
                  "Frais d'administration AVS : 6'200.00 × 0,25 % = 15.50. Part AVS de l'employeur : 396.80 + 15.50 = 412.30.",
                ],
                variante: {
                  enonce: "Même calcul de la LPP pour un salaire brut de 5'000.00.",
                  texte: ["(5'000.00 − 2'240.00) × 5 % = 138.00."],
                },
              },
              {
                type: 'ecritures',
                exemples: [
                  { cas: 'Salaire versé par la banque', lignes: [D('5200', 6200), C('2170', 396.8), C('2171', 198), C('5270', 62), C('1020', 5543.2)] },
                  { cas: "Part de l'employeur", lignes: [D('5270', 610.3), C('2170', 412.3), C('2171', 198)] },
                  { cas: "Prime LAA du mois, payée à l'assureur", lignes: s('5270', '1020', 120) },
                ],
              },
              p("Pourquoi la retenue LAA va-t-elle au crédit de Charges sociales ? L'entreprise paie la prime entière, 120.00, au débit de ce compte. L'employé en supporte 62.00 : la retenue diminue la charge. Il reste 58.00 à l'entreprise."),
              { type: 'retenir', texte: 'AVS sur le salaire brut, LPP sur le salaire coordonné. La retenue LAA diminue les charges sociales.' },
            ],
          },
          {
            titre: 'La déclaration annuelle des salaires',
            blocs: [
              p("Pendant l'année, l'employeur verse des acomptes à la caisse de compensation. À la fin de l'année, il déclare les salaires réellement versés : la caisse calcule ce qui est dû et réclame la différence, ou la rembourse."),
              p("Les cotisations AVS/AI/APG et AC se calculent sur la masse salariale. Elles sont payées pour moitié par l'employé et pour moitié par l'employeur."),
              {
                type: 'exemple',
                enonce: "Deux employés à 5'500.00 et 4'200.00 par mois, douze salaires ; taux donnés : AVS/AI/APG 5,3 % + 5,3 %, AC 1,1 % + 1,1 % ; acomptes versés 14'400.00.",
                calcul: [
                  "Masse salariale : 12 × 5'500.00 + 12 × 4'200.00 = 116'400.00.",
                  "AVS/AI/APG : 116'400.00 × 10,6 % = 12'338.40.",
                  "AC : 116'400.00 × 2,2 % = 2'560.80.",
                  "Total dû : 12'338.40 + 2'560.80 = 14'899.20. Solde à payer : 14'899.20 − 14'400.00 = 499.20.",
                ],
              },
            ],
          },
        ],
        erreurs: [
          { erreur: 'Passer en charge le salaire net seulement.', correction: 'Le compte Salaires est débité du brut : les retenues font partie du coût du salaire.' },
          { erreur: "Oublier la part de l'employeur.", correction: "L'employeur paie ses propres cotisations, en Charges sociales, en plus du salaire." },
          { erreur: "Passer l'allocation familiale en Salaires.", correction: "L'entreprise l'avance pour la caisse : elle va au débit de 2172 Dette ALFA." },
          { erreur: "Calculer la LPP sur le brut quand l'énoncé donne une déduction de coordination.", correction: "On retire d'abord la déduction, puis on applique le taux." },
          { erreur: "Retenir les frais d'administration AVS à l'employé.", correction: "L'employeur les paie seul." },
          { erreur: 'Passer une avance en charge.', correction: 'Une avance est un prêt à l’employé : Avances de salaire, à l’actif.' },
          { erreur: 'Utiliser des taux appris par cœur.', correction: "Les taux changent : on prend ceux de l'énoncé ou de la fiche de salaire." },
        ],
        questions: [
          { question: "Salaire brut 6'000.00, retenues AVS 384.00 et LPP 300.00. Quel est le net ?", reponse: "6'000.00 − 684.00 = 5'316.00." },
          { question: "Pourquoi la dette envers la caisse AVS est-elle le double de la retenue, sans frais d'administration ?", reponse: "Parce qu'elle réunit la retenue de l'employé et la cotisation de l'employeur, du même montant." },
          { question: "Masse salariale 84'000.00, taux total AVS/AI/APG 10,6 %. Quelle est la part retenue aux employés ?", reponse: "84'000.00 × 5,3 % = 4'452.00." },
          { question: "Salaires bruts 40'000.00, cotisation d'allocations familiales 2,4 %, allocations versées par l'entreprise 600.00. Que règle l'entreprise à la caisse ?", reponse: "960.00 − 600.00 = 360.00, écriture 2172 / 1020." },
          { question: "Le paiement à la caisse AVS est-il une charge ?", reponse: 'Non : la charge a été comptée avec le salaire. Le paiement éteint la dette.' },
        ],
        liens: { module: 'salaires-ecritures', exercices: ['prop-cfc2-jardins-morel-salaires', 'dossier-cfc3-boulangerie-au-bon-grain-salaires'] },
      }),

      // ───────────────────────────────────────────────────────────── Facturation et paiements (nouveau)
      enrichir(
        vide('facturation', 'Facturation et paiements', 'Établir une facture, payer celles que l’on reçoit, contrôler celles que l’on a envoyées.', [
          // 2ème CFC (manuel CREME, vol. 3, ch. 25 ; décision de l'enseignant du 29.11.2026).
          {
            titre: 'Les documents d’une vente',
            blocs: [
              p("Une vente laisse une suite de documents. Chacun a un rôle ; ceux qui servent de pièces justificatives (facture, note de crédit, relevé) se conservent dix ans (CO art. 958f)."),
              {
                type: 'liste',
                items: [
                  'Offre (ou devis) : proposition de prix faite au client, valable jusqu’à une date.',
                  'Bon de commande : ce que le client demande (articles, quantités, prix).',
                  'Bulletin de livraison : ce qui a été livré. Seule la marchandise livrée est facturée.',
                  'Facture : demande de paiement ; elle sert de pièce justificative au vendeur comme à l’acheteur.',
                  'Facture d’acompte : demande d’une partie du prix, pour une livraison qui s’étend sur une longue période.',
                  'Facture pro forma : facture provisoire, pour information, sans valeur de demande de paiement.',
                  'Note de crédit : facture négative, par exemple après un retour de marchandises.',
                  'Relevé de compte : récapitulatif des factures et des paiements d’un client, en général chaque mois.',
                ],
              },
              p("Depuis le 1er octobre 2022, la QR-facture remplace les anciens bulletins de versement : un récépissé et une section de paiement dont le code QR contient le bénéficiaire, son IBAN, le montant et la référence. On la paie par l'application de la banque, l'e-banking ou au guichet."),
              p("Côté client, l'entreprise établit la facture d'après la commande et la livraison, l'envoie, puis contrôle les paiements et relance les retards. Côté fournisseur, elle contrôle la facture reçue (commande, livraison), demande une note de crédit en cas d'écart, puis la paie à l'échéance, ou dans le délai d'escompte."),
            ],
          },
          {
            titre: 'Ce que contient une facture',
            blocs: [
              p("La facture réclame le prix d'une livraison ou d'un service. Elle sert de pièce justificative au vendeur comme à l'acheteur, et permet à l'acheteur assujetti de récupérer la TVA."),
              {
                type: 'liste',
                items: [
                  'Nom, adresse et numéro de TVA du fournisseur.',
                  'Nom et adresse du client.',
                  'Date ou période de la livraison.',
                  'Nature et quantité des marchandises ou des services.',
                  'Montant de la contre-prestation (le prix).',
                  'Taux et montant de la TVA.',
                ],
              },
              p("Le numéro de téléphone du client ou la signature du fournisseur peuvent y figurer, mais ne sont pas exigés."),
            ],
          },
          {
            titre: 'Calculer le total',
            blocs: [
              p('On calcule ligne par ligne, puis on applique le rabais, puis la TVA. La TVA est arrondie aux 5 centimes.'),
              {
                type: 'exemple',
                enonce: 'Facture du 3 mars : 4 casques à 120.00 et 2 antivols à 85.00 ; rabais de 10 % ; TVA 8,1 %.',
                calcul: [
                  'Casques : 4 × 120.00 = 480.00. Antivols : 2 × 85.00 = 170.00. Total brut : 650.00.',
                  'Rabais : 650.00 × 10 % = 65.00. Total net hors taxe : 585.00.',
                  'TVA : 585.00 × 8,1 % = 47.385, arrondi à 47.40.',
                  'Total à payer : 585.00 + 47.40 = 632.40.',
                ],
                lignes: [D('1100', 632.4), C('3200', 585), C('2200', 47.4)],
                conclusion: 'Le rabais se déduit avant la TVA : la TVA se calcule sur ce que le client paie réellement, hors taxe.',
              },
            ],
          },
          {
            titre: "L'échéance et l'escompte",
            blocs: [
              p("L'échéance est le dernier jour pour payer. Avec un délai de 30 jours, on ajoute 30 jours à la date de la facture."),
              p("Le vendeur peut offrir un escompte à qui paie vite, par exemple 2 % dans les 10 jours. L'escompte se calcule sur le total TVA comprise et s'arrondit aux 5 centimes. Le dixième jour est encore dans le délai."),
              {
                type: 'exemple',
                enonce: 'Facture du 3 mars, 632.40, payable à 30 jours, 2 % d’escompte à 10 jours.',
                calcul: ['Échéance : 3 mars + 30 jours = 2 avril.', "Escompte possible jusqu'au 13 mars compris.", 'Escompte : 632.40 × 2 % = 12.648, arrondi à 12.65.', 'Montant à payer avec escompte : 632.40 − 12.65 = 619.75.'],
              },
            ],
          },
          {
            titre: 'Payer une facture reçue',
            blocs: [
              p("L'ordre de paiement reprend exactement les indications de la facture : le bénéficiaire, son IBAN, la référence, la date d'exécution et le montant."),
              p("On ne déduit l'escompte que si le paiement part dans le délai. Passé ce délai, on paie le montant entier, au plus tard à l'échéance."),
              // Support du manuel CREME, vol. 3, ch. 25, p. 78 (repris le 01.12.2026).
              p("Pour payer en sécurité, l'entreprise fixe qui peut saisir un paiement et qui peut le valider. Règle des quatre yeux : une personne saisit, une autre valide. Au-delà d'un plafond de montant, un responsable valide. Après l'envoi, on contrôle que les paiements ont été exécutés et on corrige ceux qui sont erronés."),
              {
                type: 'liste',
                items: [
                  "Application de la banque sur le téléphone : on scanne le code QR, puis on valide.",
                  "E-banking : on scanne le code QR ou on saisit la référence, puis on valide. C'est le moyen le plus courant en entreprise.",
                  "eBill : la facture arrive directement dans l'e-banking ; on la vérifie et on l'approuve pour paiement.",
                  'Au guichet de la poste ou de la banque.',
                  'Par la poste : on envoie les QR-factures avec un ordre de paiement.',
                ],
              },
            ],
          },
          {
            titre: 'Contrôler les paiements reçus',
            blocs: [
              p('Pour chaque facture envoyée, on compare ce qui a été reçu à ce qui était dû, et la date du paiement aux délais.'),
              {
                type: 'tableau',
                entetes: ['Ce que le client a fait', 'Situation', 'Suite'],
                lignes: [
                  ['Montant entier', 'Payée', 'La créance est éteinte'],
                  ['Montant avec escompte, dans le délai', 'Payée, escompte justifié', 'La créance est éteinte'],
                  ['Montant avec escompte, après le délai', 'Escompte déduit hors délai', 'Le solde est à réclamer'],
                  ['Une partie seulement', 'Paiement partiel', 'Le solde est à relancer'],
                  ['Rien, échéance dépassée', 'Non payée, échue', 'À relancer'],
                  ['Rien, échéance à venir', 'Non payée, pas encore échue', 'Rien à faire pour le moment'],
                ],
              },
              {
                type: 'exemple',
                enonce: "Le client de la facture de 632.40 verse 619.75 le 20 mars, alors que l'escompte n'était valable que jusqu'au 13 mars.",
                calcul: ["L'escompte n'est pas accepté. Seul le montant reçu est encaissé.", 'Il reste 632.40 − 619.75 = 12.65 dans Créances clients.'],
                lignes: s('1020', '1100', 619.75),
              },
            ],
          },
        ]),
        {
          objectifs: [
            'Établir une facture : total, rabais, TVA, échéance, escompte.',
            'Préparer un ordre de paiement sans erreur.',
            "Contrôler si un client a payé ce qu'il devait, à temps.",
          ],
          termes: [
            { terme: 'Échéance', definition: 'dernier jour pour payer la facture.' },
            { terme: 'Rabais', definition: 'réduction accordée sur le prix, déduite avant la TVA.' },
            { terme: 'Escompte', definition: 'réduction accordée pour un paiement rapide.' },
            { terme: 'IBAN', definition: 'numéro international du compte bancaire du bénéficiaire.' },
            { terme: 'Facture échue', definition: "facture dont l'échéance est dépassée." },
          ],
          erreurs: [
            { erreur: 'Calculer la TVA avant le rabais.', correction: 'On déduit le rabais, puis on calcule la TVA sur le total net hors taxe.' },
            { erreur: "Calculer l'escompte sur le montant hors taxe.", correction: "L'escompte se calcule sur le total TVA comprise." },
            { erreur: "Déduire l'escompte après le délai.", correction: "Hors délai, l'escompte n'est plus dû : on paie le montant entier." },
            { erreur: "Recopier un IBAN ou une référence avec une erreur.", correction: 'Le paiement risque de ne pas arriver : on contrôle chaque caractère sur la facture.' },
          ],
          questions: [
            { question: 'Facture du 12 mai à 30 jours. Quelle est son échéance ?', reponse: 'Le 11 juin : il reste 19 jours en mai, puis 11 jours en juin.' },
            { question: 'Total net hors taxe 1’200.00, TVA 8,1 %. Quel est le total de la facture ?', reponse: "TVA : 97.20. Total : 1'297.20." },
            { question: "Facture de 540.50 TVA comprise, 2 % d'escompte. Combien paie-t-on dans le délai ?", reponse: 'Escompte : 10.81, arrondi à 10.80. À payer : 529.70.' },
            { question: "Un client paie avec l'escompte trois jours après le délai. Que fait-on ?", reponse: "On encaisse ce qu'il a versé et le solde reste dû : l'escompte n'est pas accepté." },
          ],
          liens: {},
        },
      ),

      // ─────────────────────────────────────────────────────────────────── Budget et écarts (nouveau)
      enrichir(
        vide('budget', 'Budget et analyse des écarts', 'Prévoir les produits et les charges, puis comparer avec ce qui s’est réellement passé.', [
          {
            titre: 'À quoi sert un budget ?',
            blocs: [
              p("Un budget est une prévision chiffrée : ce que l'entreprise pense vendre, ce qu'elle pense dépenser, et le résultat qu'elle en attend. Il sert à décider avant d'agir : cette action vaut-elle la peine ?"),
              p("Il sert ensuite de point de comparaison. Une fois l'action terminée, on met les chiffres réels en face des chiffres prévus."),
            ],
          },
          {
            titre: 'Préparer le budget',
            blocs: [
              p('On liste les produits attendus, puis les charges, poste par poste. Le résultat prévu est la différence entre les deux totaux.'),
              {
                type: 'exemple',
                enonce: "Une journée de promotion : ventes prévues 6'000.00 ; marchandises 3'200.00, location du stand 600.00, publicité 400.00.",
                calcul: ["Total des produits : 6'000.00.", "Total des charges : 3'200.00 + 600.00 + 400.00 = 4'200.00.", "Résultat prévu : 6'000.00 − 4'200.00 = 1'800.00."],
              },
            ],
          },
          {
            titre: "Comparer : l'écart",
            blocs: [
              p("L'écart est la différence entre le montant effectif et le montant du budget. On l'exprime aussi en pour cent du budget, à une décimale."),
              { type: 'retenir', texte: 'Écart = effectif − budget. Écart en % = écart ÷ budget × 100.' },
              {
                type: 'tableau',
                entetes: ['Poste', 'Budget', 'Effectif', 'Écart', 'Écart en %', 'Appréciation'],
                lignes: [
                  ['Ventes', "6'000.00", "6'600.00", '+600.00', '+10,0 %', 'Favorable'],
                  ['Marchandises', "3'200.00", "3'520.00", '+320.00', '+10,0 %', 'Défavorable'],
                  ['Location du stand', '600.00', '660.00', '+60.00', '+10,0 %', 'Défavorable'],
                  ['Publicité', '400.00', '400.00', '0.00', '0,0 %', 'Conforme'],
                  ['Résultat', "1'800.00", "2'020.00", '+220.00', '+12,2 %', 'Favorable'],
                ],
              },
              {
                type: 'contraste',
                cas: [
                  { titre: 'Un produit plus élevé que prévu', texte: ["L'entreprise a encaissé davantage : l'écart est favorable.", 'Le résultat s’apprécie de la même façon.'] },
                  { titre: 'Une charge plus élevée que prévu', texte: ["L'entreprise a dépensé davantage : l'écart est défavorable.", 'Un écart nul est conforme.'] },
                ],
              },
            ],
          },
          {
            titre: 'Chercher la cause',
            blocs: [
              p("Un écart ne dit pas pourquoi. Il faut revenir aux faits : a-t-on vendu plus de pièces, ou plus cher ? Le fournisseur a-t-il augmenté ses prix ? Une dépense a-t-elle été oubliée dans le budget ?"),
              p("Dans l'exemple, les ventes et les marchandises ont augmenté dans la même proportion : on a simplement vendu davantage. La location, elle, a coûté plus cher que prévu sans rien rapporter de plus."),
            ],
          },
        ]),
        {
          objectifs: ['Préparer un budget et calculer le résultat prévu.', 'Calculer un écart en francs et en pour cent.', 'Dire si un écart est favorable, défavorable ou conforme.'],
          termes: [
            { terme: 'Budget', definition: 'prévision chiffrée des produits et des charges.' },
            { terme: 'Effectif', definition: 'montant réellement constaté.' },
            { terme: 'Écart', definition: 'effectif moins budget.' },
            { terme: 'Favorable, défavorable', definition: "qui améliore le résultat par rapport à la prévision, ou qui le dégrade." },
          ],
          erreurs: [
            { erreur: "Calculer l'écart dans le mauvais sens.", correction: "L'écart est l'effectif moins le budget, jamais l'inverse." },
            { erreur: "Diviser l'écart par l'effectif.", correction: "Le pourcentage se calcule sur le budget : c'est lui la référence." },
            { erreur: 'Juger favorable tout écart positif.', correction: 'Un écart positif est favorable pour un produit, défavorable pour une charge.' },
          ],
          questions: [
            { question: "Budget des ventes 8'000.00, effectif 7'400.00. Quel est l'écart, et son appréciation ?", reponse: "−600.00, soit −7,5 % : défavorable, car c'est un produit." },
            { question: "Budget de publicité 500.00, effectif 450.00. Appréciation ?", reponse: 'Écart de −50.00, soit −10,0 % : favorable, car une charge plus basse améliore le résultat.' },
            { question: "Produits prévus 9'000.00, charges prévues 7'300.00. Quel est le résultat prévu ?", reponse: "1'700.00." },
            { question: 'Les ventes et le coût des marchandises augmentent tous deux de 10 %. Quelle est la cause la plus probable ?', reponse: 'Les quantités vendues ont augmenté.' },
          ],
          liens: { exercices: ['budget-cfc2-cycles-du-leman-journee', 'budget-cfc2-cycles-du-leman-trimestre'] },
        },
      ),

      // ─────────────────────────────────────── Marge contributive et répartition des coûts (nouveau, option Finances)
      enrichir(
        vide('couts', 'Marge contributive et répartition des coûts', 'Savoir ce que chaque vente laisse, à partir de combien l’entreprise gagne, et ce que coûte chaque secteur.', [
          {
            titre: 'Coûts variables et charges fixes',
            blocs: [
              p("Certains coûts suivent les ventes : chaque article vendu a coûté son prix d'achat. Ce sont les coûts variables. D'autres tombent quoi qu'il arrive : le loyer, les salaires fixes, les assurances. Ce sont les charges fixes."),
              {
                type: 'contraste',
                cas: [
                  { titre: 'Coût variable', texte: ['Il augmente avec chaque unité vendue.', 'Exemple : la marchandise, l’emballage.'] },
                  { titre: 'Charge fixe', texte: ['Elle ne dépend pas des quantités vendues.', 'Exemple : le loyer, un salaire mensuel.'] },
                ],
              },
            ],
          },
          {
            titre: 'La marge contributive',
            blocs: [
              p("La marge contributive est ce qui reste d'une vente une fois son coût variable payé. Elle sert d'abord à couvrir les charges fixes ; ce qui dépasse est le bénéfice."),
              {
                type: 'exemple',
                enonce: "Prix de vente 45.00, coût variable 27.00, charges fixes 9'000.00 ; 800 pièces vendues.",
                calcul: ['Marge contributive par pièce : 45.00 − 27.00 = 18.00.', "Marge contributive totale : 800 × 18.00 = 14'400.00.", "Résultat : 14'400.00 − 9'000.00 = 5'400.00 de bénéfice."],
              },
              { type: 'retenir', texte: 'Marge contributive par pièce = prix de vente − coût variable. Résultat = marge contributive totale − charges fixes.' },
            ],
          },
          {
            titre: 'Le seuil de rentabilité',
            blocs: [
              p("Le seuil de rentabilité est la quantité à vendre pour ne faire ni bénéfice ni perte : la marge contributive couvre alors exactement les charges fixes."),
              {
                type: 'exemple',
                enonce: 'Même produit : combien de pièces faut-il vendre pour couvrir les charges fixes ?',
                calcul: ["Seuil : 9'000.00 ÷ 18.00 = 500 pièces.", 'En dessous de 500 pièces : une perte. Au-dessus : un bénéfice.'],
                variante: { enonce: 'Le prix de vente baisse à 41.00.', texte: ["La marge par pièce tombe à 14.00. Nouveau seuil : 9'000.00 ÷ 14.00 = 642,9, soit 643 pièces."] },
              },
              { type: 'retenir', texte: 'Seuil = charges fixes ÷ marge contributive par pièce.' },
            ],
          },
          {
            titre: 'Répartir les charges indirectes',
            blocs: [
              p("Le loyer sert à la fois au magasin, au bureau et à l'entrepôt. Pour savoir ce que coûte chaque secteur, on répartit ces charges communes entre des centres de coûts, selon une clé en pour cent."),
              {
                type: 'tableau',
                entetes: ['Charge', 'Achat', 'Vente', 'Administration'],
                lignes: [
                  ['Loyer (25 % / 50 % / 25 %)', "7'000.00", "14'000.00", "7'000.00"],
                  ['Salaires (30 % / 45 % / 25 %)', "19'200.00", "28'800.00", "16'000.00"],
                  ['Total du centre', "26'200.00", "42'800.00", "23'000.00"],
                ],
              },
              p("Le loyer est de 28'000.00 et les salaires de 64'000.00. Le total des trois centres, 26'200.00 + 42'800.00 + 23'000.00 = 92'000.00, retrouve exactement le total des charges réparties."),
            ],
          },
        ]),
        {
          objectifs: ['Distinguer un coût variable d’une charge fixe.', 'Calculer une marge contributive, un résultat et un seuil de rentabilité.', 'Répartir une charge indirecte entre des centres de coûts.'],
          termes: [
            { terme: 'Coût variable', definition: 'coût qui augmente avec chaque unité vendue.' },
            { terme: 'Charges fixes', definition: 'charges indépendantes des quantités vendues.' },
            { terme: 'Marge contributive', definition: 'prix de vente moins coût variable.' },
            { terme: 'Seuil de rentabilité', definition: 'quantité vendue pour laquelle le résultat est nul.' },
            { terme: 'Centre de coûts', definition: "secteur de l'entreprise dont on veut connaître le coût." },
            { terme: 'Clé de répartition', definition: "règle de partage d'une charge, en pour cent." },
          ],
          erreurs: [
            { erreur: 'Diviser les charges fixes par le prix de vente.', correction: 'On divise par la marge contributive par pièce, pas par le prix.' },
            { erreur: 'Arrondir le seuil vers le bas.', correction: "À 642 pièces, il manque encore un peu de marge : on arrondit à la pièce supérieure." },
            { erreur: 'Une répartition dont le total ne retrouve pas la charge.', correction: 'Les pourcentages d’une clé font 100 % : la somme des parts est égale à la charge.' },
          ],
          questions: [
            { question: "Prix 60.00, coût variable 35.00, charges fixes 17'500.00. Quel est le seuil de rentabilité ?", reponse: "Marge par pièce : 25.00. Seuil : 17'500.00 ÷ 25.00 = 700 pièces." },
            { question: 'Avec les mêmes chiffres, quel est le résultat pour 900 pièces vendues ?', reponse: "900 × 25.00 = 22'500.00 de marge, moins 17'500.00 : bénéfice de 5'000.00." },
            { question: "Une assurance de 4'500.00 est répartie 10 % / 60 % / 30 %. Combien reçoit le deuxième centre ?", reponse: "4'500.00 × 60 % = 2'700.00." },
            { question: 'Le loyer augmente. Le seuil de rentabilité monte-t-il ou descend-il ?', reponse: 'Il monte : il faut vendre davantage pour couvrir des charges fixes plus élevées.' },
          ],
          liens: { module: 'marge-contributive' },
        },
      ),
    ],
  };

  return chapitres.flatMap((c) => enrichis[c.id] ?? [c]);
}
