// Théorie : rappels de cours rédigés pour l'application, en nos propres mots.
// Les manuels E&S (CREME-CIIP) sont protégés : aucune phrase, aucun exemple ni exercice n'en est repris.
// Numéros et intitulés de comptes : plan du cours (src/data/plan-pme.csv). Montants des exemples en francs.
// Contenu validé par l'enseignant le 07.11.2026 (THEORIE_VALIDEE).

import type { Niveau } from '../engine/plan';
import { RATIOS } from '../engine/analyse';
import { enrichirCfc1 } from './theorie-cfc1';
import { enrichirCfc2 } from './theorie-cfc2';
import { enrichirMp } from './theorie-mp';

/** Passe à true une fois le contenu relu et validé par l'enseignant (retire la mention « proposé »). */
export const THEORIE_VALIDEE = true;

/** Ligne d'un exemple d'écriture : une ligne simple (débit et crédit) ou une ligne d'écriture composée (un seul côté). */
export interface LigneExemple {
  debit: string | null;
  credit: string | null;
  montant: number;
}

export interface ExempleEcriture {
  cas: string;
  lignes: LigneExemple[];
}

/** Poste d'un compte en T ou d'un bilan dessiné : libellé et montant en francs. */
export interface PosteSchema {
  libelle: string;
  montant: number;
}

export type Bloc =
  | { type: 'p'; texte: string }
  | { type: 'liste'; items: string[] }
  | { type: 'ecritures'; titre?: string; exemples: ExempleEcriture[] }
  | { type: 'tableau'; entetes: string[]; lignes: string[][] }
  | { type: 'retenir'; texte: string }
  // ----- Modèle enrichi (24.11.2026) -----
  /** Vocabulaire du chapitre. */
  | { type: 'definitions'; termes: { terme: string; definition: string }[] }
  /** Exemple résolu pas à pas : les trois questions, le calcul, l'écriture, l'effet sur le bilan et le résultat. */
  | {
      type: 'exemple';
      enonce: string;
      raisonnement?: string[];
      calcul?: string[];
      lignes?: LigneExemple[];
      effets?: { actif?: string; passif?: string; resultat?: string };
      conclusion?: string;
      variante?: { enonce: string; texte?: string[]; lignes?: LigneExemple[] };
    }
  /** Deux notions qui se confondent, côte à côte. */
  | { type: 'contraste'; cas: { titre: string; texte: string[]; lignes?: LigneExemple[] }[] }
  /** Erreurs fréquentes ; `typique` renvoie à une erreur reconnue par le journal (src/engine/erreurs-typiques.ts). */
  | { type: 'erreurs'; items: { erreur: string; correction: string; typique?: string }[] }
  /** Compte en T : le solde est inscrit par l'auteur, les deux côtés ont le même total. */
  | { type: 'compteT'; compte: string; debit: PosteSchema[]; credit: PosteSchema[] }
  /** Bilan dessiné en deux colonnes (avant ou après une opération). */
  | { type: 'bilan'; titre: string; actif: PosteSchema[]; passif: PosteSchema[] }
  /** Questions d'auto-vérification, réponse masquée. */
  | { type: 'questions'; items: { question: string; reponse: string }[] }
  /** Pour s'exercer : module du parcours Apprendre et exercices du logiciel (identifiants). */
  | { type: 'liens'; module?: string; exercices?: string[] };

export interface Section {
  titre: string;
  blocs: Bloc[];
}

export interface Chapitre {
  id: string;
  titre: string;
  /** Niveau à partir duquel le chapitre est affiché (CFC1 ⊂ CFC2 ⊂ MP). */
  niveau: Niveau;
  resume: string;
  bases?: string[];
  /** Ce que l'élève sait faire à la fin du chapitre (modèle enrichi). */
  objectifs?: string[];
  /** Chapitre enrichi pas encore validé par l'enseignant : mention « À relire » affichée. */
  aRelire?: boolean;
  sections: Section[];
}

const s = (debit: string, credit: string, montant: number): LigneExemple[] => [{ debit, credit, montant }];
const D = (compte: string, montant: number): LigneExemple => ({ debit: compte, credit: null, montant });
const C = (compte: string, montant: number): LigneExemple => ({ debit: null, credit: compte, montant });

/** Chapitres validés par l'enseignant le 07.11.2026 : ils restent tels quels et servent de base aux chapitres enrichis. */
export const CHAPITRES_VALIDES: Chapitre[] = [
  // ───────────────────────────── CFC 1 ─────────────────────────────
  {
    id: 'cadre-legal',
    titre: 'Le cadre légal de la comptabilité',
    niveau: 'CFC1',
    resume: 'Qui doit tenir une comptabilité, selon quels principes, et combien de temps conserver les pièces.',
    bases: ['CO art. 957 à 958f (comptabilité commerciale et présentation des comptes)'],
    sections: [
      {
        titre: 'Qui doit tenir une comptabilité ?',
        blocs: [
          {
            type: 'p',
            texte:
              "L'obligation dépend de la forme juridique et du chiffre d'affaires de l'entreprise. Une raison individuelle " +
              "ou une société de personnes dont le chiffre d'affaires du dernier exercice dépasse 500'000 francs doit tenir " +
              "une comptabilité complète. Les SA et les Sàrl y sont toujours soumises, quelle que soit " +
              "leur taille (CO art. 957 al. 1).",
          },
          {
            type: 'p',
            texte:
              "En dessous de 500'000 francs, une raison individuelle peut se contenter d'une comptabilité des recettes, " +
              "des dépenses et du patrimoine (CO art. 957 al. 2). Elle doit tout de même être tenue avec soin.",
          },
        ],
      },
      {
        titre: 'Les principes de régularité',
        blocs: [
          {
            type: 'p',
            texte:
              'La comptabilité enregistre toutes les opérations qui permettent de connaître la situation économique de ' +
              "l'entreprise : son patrimoine, sa situation financière et ses résultats (CO art. 957a). Elle doit être :",
          },
          {
            type: 'liste',
            items: [
              'complète, fidèle et systématique : aucune opération n’est oubliée ni inventée ;',
              'justifiée : chaque écriture repose sur une pièce (facture, quittance, relevé bancaire…) ;',
              'claire et adaptée à la taille de l’entreprise ;',
              'traçable : on doit pouvoir remonter de l’écriture à la pièce, et inversement.',
            ],
          },
          {
            type: 'p',
            texte:
              "Pour établir les comptes annuels, le Code des obligations ajoute plusieurs principes (CO art. 958c), dont :",
          },
          {
            type: 'tableau',
            entetes: ['Principe', 'En clair'],
            lignes: [
              ['Clarté', 'Les comptes sont présentés de façon compréhensible.'],
              ['Intégralité', "Rien d'important ne manque."],
              ['Fiabilité', 'On peut se fier aux montants : ils sont justifiés et sans erreur importante.'],
              ['Importance relative', "On montre ce qui compte pour juger l'entreprise ; les détails sans importance peuvent être regroupés."],
              ['Prudence', "On ne se montre pas plus riche qu'on ne l'est."],
              ['Permanence des méthodes', "On garde la même méthode et la même présentation d'une année à l'autre, pour pouvoir comparer."],
              ['Interdiction de compenser', "On montre séparément un actif et un passif, une charge et un produit : on n'inscrit pas seulement leur différence."],
            ],
          },
          {
            type: 'retenir',
            texte:
              "Pas d'écriture sans pièce justificative. Les pièces et les comptes annuels se conservent 10 ans " +
              '(CO art. 958f).',
          },
        ],
      },
      {
        titre: "Continuité de l'exploitation et exercice comptable",
        blocs: [
          {
            type: 'p',
            texte:
              "Les comptes partent de l'idée que l'entreprise va poursuivre son activité (CO art. 958a). Ils sont " +
              "établis pour une période déterminée, en principe une année : l'exercice comptable (CO art. 958b). " +
              "Les charges et les produits sont rattachés à l'exercice qu'ils concernent, ce qui explique les écritures " +
              'de régularisation (transitoires, vues en 2ème CFC) au bouclement.',
          },
        ],
      },
    ],
  },
  {
    id: 'bilan',
    titre: 'Le bilan',
    niveau: 'CFC1',
    resume: "Ce que l'entreprise possède et comment elle le finance, à une date précise.",
    bases: ['CO art. 957 ss (obligation de tenir une comptabilité)', 'CO art. 959a (structure minimale du bilan)'],
    sections: [
      {
        titre: 'À quoi sert le bilan ?',
        blocs: [
          {
            type: 'p',
            texte:
              "Le bilan est une photographie du patrimoine de l'entreprise à un jour donné, par exemple au 31 décembre. " +
              "À gauche, l'actif montre comment les fonds sont utilisés : argent, créances, marchandises, machines, " +
              "véhicules. À droite, le passif montre d'où viennent ces fonds : dettes envers des tiers (capitaux étrangers) " +
              "et apport du propriétaire (capitaux propres).",
          },
          { type: 'retenir', texte: "Le total de l'actif est toujours égal au total du passif." },
        ],
      },
      {
        titre: 'Des inventaires au bilan',
        blocs: [
          {
            type: 'p',
            texte:
              "Avant de dresser le bilan, on recense tout ce que l'entreprise possède et tout ce qu'elle doit : ce sont " +
              "les inventaires (comptage de la caisse, relevés de la poste et de la banque, liste des marchandises, du " +
              "mobilier et des véhicules, factures pas encore encaissées ou pas encore payées). Chaque élément " +
              "d'inventaire est rattaché à un compte.",
          },
          {
            type: 'tableau',
            entetes: ["Élément d'inventaire", 'Compte'],
            lignes: [
              ['Billets et pièces dans le tiroir-caisse', '1000 Caisse'],
              ['Avoir sur le compte postal', '1010 Poste (CP)'],
              ['Solde en notre faveur à la banque', '1020 Banque (n/avoir)'],
              ['Factures envoyées aux clients, pas encore encaissées', '1100 Créances clients'],
              ['Marchandises destinées à la vente', '1200 Stock de marchandises'],
              ['Ordinateurs, imprimantes, logiciels', '1521 Infrastructure informatique'],
              ['Camionnette de livraison', '1530 Véhicules'],
              ['Factures de fournisseurs de marchandises à payer', '2000 Dettes fournisseurs'],
              ["Solde de l'hypothèque sur l'immeuble", '2401 Dettes hypothécaires'],
              ['Apports du propriétaire', '2800 Capital'],
            ],
          },
          {
            type: 'p',
            texte:
              "Exemple : Mme Golay ouvre une agence d'événements à Genève. Elle apporte 60'000.00 de fonds propres, " +
              "emprunte 35'000.00 à sa banque pour cinq ans et obtient 5'000.00 de crédit d'un fournisseur. Avec ces " +
              "100'000.00, elle achète du mobilier (40'000.00), du matériel informatique (22'000.00) et un véhicule " +
              "(20'000.00) ; elle dépose 15'000.00 sur son compte postal et garde 3'000.00 en caisse.",
          },
          {
            type: 'tableau',
            entetes: ['Actif (emplois des fonds)', 'Montant', 'Passif (sources des fonds)', 'Montant'],
            lignes: [
              ['Caisse', "3'000.00", 'Autres dettes', "5'000.00"],
              ['Poste', "15'000.00", 'Emprunt bancaire à long terme', "35'000.00"],
              ['Mobilier et installations', "40'000.00", 'Capital', "60'000.00"],
              ['Infrastructure informatique', "22'000.00", '', ''],
              ['Véhicules', "20'000.00", '', ''],
              ['Total', "100'000.00", 'Total', "100'000.00"],
            ],
          },
          {
            type: 'retenir',
            texte: "Le passif dit d'où viennent les fonds (les sources) ; l'actif dit à quoi ils ont servi (les emplois).",
          },
        ],
      },
      {
        titre: 'Les cinq masses du bilan',
        blocs: [
          {
            type: 'p',
            texte:
              "Le bilan se range en cinq grands groupes, appelés masses (CO art. 959a). À l'actif : ce qui se transforme vite en " +
              "argent, puis ce qui sert plus d'un an. Au passif : les dettes à payer dans les douze mois, les dettes à plus long " +
              'terme, puis les capitaux propres.',
          },
          {
            type: 'tableau',
            entetes: ['Actif', 'Passif'],
            lignes: [
              ['Actifs circulants : Caisse, Poste, Banque, Créances clients, Stock de marchandises (et, en 2ème CFC, Actifs transitoires)', 'Capitaux étrangers à court terme : Dettes fournisseurs, Autres dettes, Banque (n/dette)'],
              ['Actifs immobilisés : Machines et appareils, Mobilier et installations, Véhicules, Immeubles', 'Capitaux étrangers à long terme : Emprunt bancaire à long terme, Dettes hypothécaires'],
              ['', 'Capitaux propres : Capital (et Privé pour la raison individuelle)'],
            ],
          },
          {
            type: 'retenir',
            texte:
              "Actifs : du plus liquide au moins liquide. Dettes : de la plus exigible (à payer le plus tôt) à la moins exigible.",
          },
        ],
      },
      {
        titre: 'Fortune nette ou découvert',
        blocs: [
          {
            type: 'p',
            texte:
              "Les capitaux propres représentent la fortune nette de l'entreprise : ce qui resterait au propriétaire si " +
              "l'on vendait tous les actifs et payait toutes les dettes. On les calcule ainsi : capitaux propres = actifs " +
              "− capitaux étrangers. Si les dettes dépassent les actifs, il n'y a plus de fortune nette mais un découvert, " +
              "qui figure du côté de l'actif pour que le bilan reste équilibré.",
          },
          {
            type: 'tableau',
            entetes: ['Situation', 'Résultat du calcul', 'Place au bilan'],
            lignes: [
              ["Actifs 84'000.00, capitaux étrangers 61'500.00", "Fortune nette (capital) 22'500.00", 'Passif'],
              ["Actifs 84'000.00, capitaux étrangers 91'500.00", "Découvert 7'500.00", 'Actif'],
            ],
          },
        ],
      },
      {
        titre: 'Le plan comptable',
        blocs: [
          {
            type: 'p',
            texte:
              "Le plan comptable est la liste ordonnée de tous les comptes d'une entreprise. Le plan du cours suit le plan " +
              "comptable général PME : chaque compte porte un numéro, dont chaque chiffre précise sa place. Le premier " +
              "chiffre donne la classe, les deux premiers la masse, les trois premiers le groupe, les quatre chiffres le compte.",
          },
          {
            type: 'tableau',
            entetes: ['Numéro', 'Niveau', 'Exemple'],
            lignes: [
              ['1', 'Classe', 'Actifs'],
              ['10', 'Masse', 'Actifs circulants'],
              ['100', 'Groupe', 'Liquidités'],
              ['1000', 'Compte', 'Caisse'],
            ],
          },
          {
            type: 'tableau',
            entetes: ['Classe', 'Contenu', 'Famille'],
            lignes: [
              ['1', 'Actifs', 'Comptes du bilan'],
              ['2', 'Passifs (capitaux étrangers et capitaux propres)', 'Comptes du bilan'],
              ['3', "Chiffre d'affaires (ventes de marchandises et de prestations)", 'Comptes de gestion'],
              ['4', 'Charges de marchandises et de services', 'Comptes de gestion'],
              ['5', 'Charges de personnel', 'Comptes de gestion'],
              ["6", "Autres charges d'exploitation, amortissements, résultat financier", 'Comptes de gestion'],
              ['7', "Activités annexes d'exploitation", 'Comptes de gestion'],
              ['8', 'Hors exploitation, exceptionnels, impôts', 'Comptes de gestion'],
              ['9', 'Clôture (9000 Compte de résultat)', 'Comptes de clôture'],
            ],
          },
        ],
      },
      {
        titre: 'Les quatre variations du bilan',
        blocs: [
          {
            type: 'p',
            texte:
              "Une opération qui ne touche que des comptes du bilan peut faire varier son total, ou seulement changer sa " +
              "composition. Quand le total ne change pas, on parle de permutation.",
          },
          {
            type: 'tableau',
            entetes: ['Opération (exemple)', 'Effet', 'Total du bilan'],
            lignes: [
              ["Achat d'un scooter à crédit", 'Actif + et passif +', 'augmente'],
              ['Paiement par la poste de la facture du scooter', 'Actif − et passif −', 'diminue'],
              ['Retrait au guichet postal pour alimenter la caisse', 'Actif + et actif −', 'inchangé (permutation d\'actifs)'],
              ["Une dette envers la banque remboursée par un apport du propriétaire", 'Passif − et passif +', 'inchangé (permutation de passifs)'],
            ],
          },
        ],
      },
      {
        titre: 'Bénéfice ou perte avant bouclement',
        blocs: [
          {
            type: 'p',
            texte:
              "Le bouclement, ce sont les écritures de fin d'année : vous le verrez au chapitre Compte privé. " +
              "Si le bilan est établi avant le bouclement, le résultat de l'exercice y figure sur une ligne séparée. " +
              "Un bénéfice augmente les capitaux propres : il apparaît au passif. Une perte, dans cette application, " +
              "figure du côté de l'actif, sur sa propre ligne, pour que le bilan reste équilibré.",
          },
        ],
      },
    ],
  },
  {
    id: 'comptes',
    titre: 'Les comptes et les règles du débit et du crédit',
    niveau: 'CFC1',
    resume: "Chaque poste a son compte ; le type de compte dit de quel côté il augmente.",
    sections: [
      {
        titre: 'Le compte en T',
        blocs: [
          {
            type: 'p',
            texte:
              "Un compte enregistre les augmentations et les diminutions d'un poste. On le dessine comme un T : " +
              "le côté gauche s'appelle le débit, le côté droit le crédit. Le solde est la différence entre les deux " +
              'côtés ; on l\'inscrit du côté le plus faible pour équilibrer le compte.',
          },
          {
            type: 'p',
            texte:
              "Abréviations du manuel : SÀN (solde à nouveau) et SPB (solde pour balance). On rencontre aussi SI (solde " +
              'initial) et SF (solde final), qui désignent les mêmes soldes.',
          },
        ],
      },
      {
        titre: 'Les quatre types de comptes',
        blocs: [
          {
            type: 'tableau',
            entetes: ['Type de compte', 'SÀN', 'Augmentation', 'Diminution', 'SPB ou V/R inscrit au', 'Solde'],
            lignes: [
              ['Actif (classe 1)', 'au débit', 'au débit', 'au crédit', 'au crédit', 'débiteur'],
              ['Passif (classe 2)', 'au crédit', 'au crédit', 'au débit', 'au débit', 'créditeur'],
              ['Charge (classes 4 à 8)', '—', 'au débit', 'au crédit (rare)', 'au crédit', 'débiteur'],
              ['Produit (surtout classe 3 ; aussi 6, 7 et 8)', '—', 'au crédit', 'au débit (rare)', 'au débit', 'créditeur'],
            ],
          },
          {
            type: 'p',
            texte:
              "Le solde s'inscrit du côté le plus faible pour équilibrer le compte : le SPB pour un compte du bilan, le V/R " +
              "(virement au résultat) pour une charge ou un produit. Un compte d'actif a donc un solde " +
              "débiteur, même si son SPB s'écrit au crédit. Quelques comptes font exception au tableau : vous les verrez avec " +
              'les marchandises.',
          },
          {
            type: 'p',
            texte:
              "Les comptes de bilan (actifs et passifs) reprennent le solde de l'exercice précédent. Les comptes de " +
              "résultat (charges et produits) partent de zéro à chaque exercice : ils mesurent ce qui a été consommé " +
              'ou gagné pendant la période.',
          },
          {
            type: 'retenir',
            texte: 'Chaque opération touche au moins deux comptes : le montant inscrit au débit est égal au montant inscrit au crédit.',
          },
        ],
      },
      {
        titre: 'Ouvrir les comptes',
        blocs: [
          {
            type: 'p',
            texte:
              "Au début de l'exercice, chaque poste du bilan d'ouverture devient un compte. Un compte d'actif s'ouvre au " +
              "débit, du même côté que l'actif au bilan ; un compte de passif s'ouvre au crédit. Ce premier montant est le " +
              "solde à nouveau (SÀN). En fin d'exercice, le solde pour balance (SPB) " +
              "de chaque compte est reporté au bilan final, qui sert de bilan d'ouverture à l'exercice suivant.",
          },
        ],
      },
      {
        titre: 'Raisonner en trois questions',
        blocs: [
          {
            type: 'liste',
            items: [
              'Quels comptes sont touchés par cette opération ?',
              'De quel type est chaque compte (actif, passif, charge, produit), donc de quel côté augmente-t-il ?',
              "Chaque compte augmente-t-il ou diminue-t-il ? L'augmentation s'inscrit du côté +, la diminution du côté −.",
            ],
          },
          {
            type: 'p',
            texte:
              "Exemple : Mme Golay achète un scooter de 5'000.00, payable à 30 jours. Le compte Véhicules (actif) augmente : " +
              "débit. Le compte Autres dettes (passif) augmente : crédit.",
          },
          { type: 'ecritures', exemples: [{ cas: "Achat d'un scooter à crédit, 5'000.00", lignes: s('1530', '2010', 5000) }] },
        ],
      },
    ],
  },
  {
    id: 'journal',
    titre: 'Le journal et les écritures',
    niveau: 'CFC1',
    resume: 'Écriture simple, écriture composée, et correction par extourne.',
    sections: [
      {
        titre: "Lire et rédiger une écriture",
        blocs: [
          {
            type: 'p',
            texte:
              "Le journal enregistre toutes les opérations dans l'ordre chronologique. Chaque écriture indique la date, " +
              'le numéro de pièce justificative, un libellé court, le compte débité, le compte crédité et le montant. ' +
              "Pour trouver l'écriture, posez-vous les trois questions du chapitre précédent : quels comptes sont touchés ? " +
              'De quel type est chacun ? Augmente-t-il ou diminue-t-il ?',
          },
          {
            type: 'ecritures',
            titre: 'Écritures simples (un compte au débit, un compte au crédit)',
            exemples: [
              { cas: 'Le propriétaire verse de la caisse 2\'000.00 sur le compte bancaire', lignes: s('1020', '1000', 2000) },
              { cas: 'Achat de marchandises à crédit, 3\'500.00', lignes: s('4200', '2000', 3500) },
              { cas: 'Vente de marchandises au comptant, 900.00', lignes: s('1000', '3200', 900) },
              { cas: 'Paiement du loyer par la banque, 1\'400.00', lignes: s('6000', '1020', 1400) },
            ],
          },
        ],
      },
      {
        titre: 'Écriture composée',
        blocs: [
          {
            type: 'p',
            texte:
              "Lorsqu'une opération touche plus de deux comptes, on passe une écriture composée : plusieurs lignes au " +
              'débit et/ou plusieurs lignes au crédit. Le total des débits doit égaler le total des crédits.',
          },
          {
            type: 'ecritures',
            exemples: [
              {
                cas: "Achat d'une machine de 8'000.00 : 3'000.00 payés par la banque, le solde à crédit",
                lignes: [D('1500', 8000), C('1020', 3000), C('2010', 5000)],
              },
              {
                cas: "Achat d'un véhicule de 32'000.00 : l'ancien véhicule est repris pour 12'000.00, le solde est payé par la banque",
                lignes: [D('1530', 32000), C('1530', 12000), C('1020', 20000)],
              },
              {
                cas: "Paiement par la poste de 7'000.00 : solde d'une facture du garage 2'000.00 et remboursement partiel de l'emprunt 5'000.00",
                lignes: [D('2010', 2000), D('2400', 5000), C('1010', 7000)],
              },
            ],
          },
        ],
      },
      {
        titre: 'Facture comptabilisée ou non ?',
        blocs: [
          {
            type: 'p',
            texte:
              "L'énoncé précise souvent si une facture « était comptabilisée ». Si oui, la dette (ou la créance) existe déjà " +
              "dans les comptes : le paiement la solde. Si non, on passe directement l'achat (ou la vente) contre le moyen " +
              "de paiement, sans passer par la dette.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "12.02 — Facture reçue pour une imprimante, 550.00 (facture comptabilisée)", lignes: s('1521', '2010', 550) },
              { cas: '10.03 — Paiement de cette facture par la banque', lignes: s('2010', '1020', 550) },
              { cas: 'Même achat payé par la banque, la facture n\'ayant pas été comptabilisée', lignes: s('1521', '1020', 550) },
            ],
          },
          {
            type: 'retenir',
            texte:
              "Achat à crédit : 2000 Dettes fournisseurs seulement pour des marchandises achetées pour être revendues. " +
              "Pour tout ce qui sert à l'entreprise (véhicule, mobilier, machines, ordinateurs) et pour les autres factures " +
              '(services, frais), on utilise 2010 Autres dettes.',
          },
        ],
      },
      {
        titre: 'Du journal au grand livre',
        blocs: [
          {
            type: 'p',
            texte:
              "Le grand livre réunit tous les comptes de l'entreprise. Chaque écriture du journal est reportée dans les " +
              "comptes qu'elle touche, au débit ou au crédit, avec sa date ou son numéro de pièce. Le journal suit l'ordre " +
              "du temps ; le grand livre classe les mêmes montants par compte.",
          },
          {
            type: 'liste',
            items: [
              "Ouvrir les comptes d'actif et de passif d'après le bilan d'ouverture.",
              'Passer chaque opération au journal, puis la reporter dans les comptes du grand livre.',
              "Établir le compte de résultat d'après les soldes des comptes de charges et de produits : il donne le bénéfice ou la perte de l'exercice.",
              'Virer le bénéfice ou la perte au compte privé, puis le solde du compte privé au capital.',
              "Clôturer les comptes d'actif et de passif et dresser le bilan final, qui servira à rouvrir l'exercice suivant.",
            ],
          },
        ],
      },
      {
        titre: "Corriger une écriture : l'extourne",
        blocs: [
          {
            type: 'p',
            texte:
              "Une écriture validée ne s'efface pas. Pour la corriger, on l'extourne : on passe la même écriture avec le " +
              "débit et le crédit inversés, sous le même numéro de pièce. L'écriture fausse est ainsi annulée, et on " +
              'passe ensuite l\'écriture juste. Le journal garde la trace de la correction.',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Écriture fausse : loyer comptabilisé au débit de Publicité', lignes: s('6600', '1020', 1400) },
              { cas: 'Extourne (même pièce)', lignes: s('1020', '6600', 1400) },
              { cas: 'Écriture juste', lignes: s('6000', '1020', 1400) },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'resultat',
    titre: 'Compte de résultat, compte privé et bouclement',
    niveau: 'CFC1',
    resume: "Calculer le bénéfice ou la perte, puis boucler l'exercice d'une raison individuelle.",
    bases: ['CO art. 959b (structure minimale du compte de résultat)'],
    sections: [
      {
        titre: 'Le compte de résultat',
        blocs: [
          {
            type: 'p',
            texte:
              "Le compte de résultat oppose les charges (consommations de l'exercice : achats de marchandises, salaires, " +
              "loyers, énergie…) aux produits (ventes, prestations). Si les produits dépassent les charges, l'entreprise " +
              "réalise un bénéfice ; dans le cas contraire, elle subit une perte. Il est présenté ici en forme de compte, " +
              'les charges à gauche, les produits à droite (CO art. 959b, adapté au niveau).',
          },
          { type: 'retenir', texte: "Le bénéfice se lit à deux endroits : dans le compte de résultat (produits − charges) et au bilan (actif − passif avant résultat). C'est le même montant." },
          {
            type: 'p',
            texte:
              "Les totaux des deux côtés sont toujours égaux : le bénéfice s'inscrit donc du côté des charges, la perte du " +
              "côté des produits. Les comptes de charges et de produits s'appellent comptes de gestion ; une charge augmente " +
              'au débit, un produit au crédit.',
          },
        ],
      },
      {
        titre: 'Choisir le bon compte de produit ou de charge',
        blocs: [
          {
            type: 'tableau',
            entetes: ["Activité de l'entreprise", 'Compte de produit'],
            lignes: [
              ['Vente de marchandises (magasin, grossiste)', '3200 Ventes de marchandises'],
              ['Conseil (fiduciaire, avocat, médecin)', '3400 Honoraires'],
              ['Entretien, réparation, installation (garage, électricien)', '3410 Produits des travaux'],
              ['Transport de personnes ou de biens (taxi)', '3420 Produits des courses'],
              ['Autres prestations (cotisations d\'une association…)', '3430 Autres produits'],
            ],
          },
          {
            type: 'p',
            texte:
              "Les comptes 3400 à 3430 sont activés par l'enseignant selon l'entreprise de l'exercice. Une charge " +
              "d'exploitation qui n'a pas de compte propre dans le plan de l'exercice va au compte 6700 Autres charges " +
              "d'exploitation (ACE).",
          },
        ],
      },
      {
        titre: "Effet d'une opération sur le résultat et sur le bilan",
        blocs: [
          {
            type: 'tableau',
            entetes: ['Opération', 'Résultat', 'Bilan'],
            lignes: [
              ['Achat de marchandises payé en espèces', 'bénéfice diminue', 'actif diminue'],
              ['Loyer payé par la banque', 'bénéfice diminue', 'actif diminue'],
              ['Vente de marchandises à crédit', 'bénéfice augmente', 'actif augmente'],
              ['Intérêts reçus sur le compte bancaire', 'bénéfice augmente', 'actif augmente'],
              ["Paiement d'une facture de fournisseur déjà comptabilisée", 'aucun effet', 'actif et passif diminuent'],
            ],
          },
          {
            type: 'retenir',
            texte:
              "Une charge diminue le bénéfice, un produit l'augmente. Une opération qui ne touche que des comptes du bilan " +
              "n'a aucun effet sur le résultat.",
          },
        ],
      },
      {
        titre: 'Le compte privé de la raison individuelle',
        blocs: [
          {
            type: 'p',
            texte:
              "Dans une raison individuelle, le propriétaire prend de l'argent ou des biens dans son entreprise pour ses " +
              "besoins personnels, ou lui fait payer ses factures privées. Ces prélèvements ne sont pas des charges : ils ne " +
              "servent pas à l'activité. On les inscrit au débit du compte 2850 Privé, un compte de capitaux propres.",
          },
          {
            type: 'p',
            texte:
              "À la fin de l'exercice, le bénéfice y est inscrit au crédit. Le solde montre alors ce que le propriétaire a " +
              "laissé dans l'entreprise, ou ce qu'il a retiré en trop. Il est viré au capital.",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: 'Le propriétaire prélève 500.00 en espèces pour ses besoins privés', lignes: s('2850', '1000', 500) }],
          },
        ],
      },
      {
        titre: 'Le bouclement : résultat et compte privé',
        blocs: [
          {
            type: 'p',
            texte:
              "À la fin de l'exercice, on établit le compte de résultat : il reprend les soldes des comptes de charges et " +
              "de produits, et sa différence est le bénéfice ou la perte. Le résultat passe ensuite par le compte privé : " +
              "le compte privé réunit ainsi tout ce que l'exercice a rapporté au propriétaire (bénéfice) ou lui a coûté " +
              "(perte, prélèvements). Son solde, la variation de la fortune nette, est enfin viré au capital. Au journal, " +
              'les écritures de bouclement portent les pièces B1 et B2 :',
          },
          {
            type: 'liste',
            items: [
              'B1 : virer le résultat du compte de résultat au compte privé : un bénéfice au crédit du privé, une perte au débit ;',
              'B2 : virer le solde du compte privé au capital : un solde créditeur augmente le capital, un solde débiteur le diminue.',
            ],
          },
          {
            type: 'ecritures',
            titre: 'Exemple (montants fictifs : bénéfice 9\'000.00, prélèvements privés 6\'000.00)',
            exemples: [
              { cas: "B1 — Bénéfice de l'exercice viré au compte privé", lignes: s('9000', '2850', 9000) },
              { cas: 'B2 — Solde du compte privé viré au capital (9\'000.00 − 6\'000.00)', lignes: s('2850', '2800', 3000) },
            ],
          },
          {
            type: 'retenir',
            texte:
              "Si le bénéfice est inférieur aux prélèvements, ou en cas de perte, le compte privé a un solde débiteur : " +
              "l'écriture B2 est alors 2800 Capital au débit, 2850 Privé au crédit, et le capital diminue.",
          },
          {
            type: 'p',
            texte:
              "Variante possible selon l'exercice : sans écritures de bouclement, le résultat et le compte privé sont " +
              "intégrés au capital lors de la réouverture de l'exercice suivant.",
          },
        ],
      },
    ],
  },
  {
    id: 'marchandises',
    titre: 'Marchandises et stock',
    niveau: 'CFC1',
    resume: "Comptes de marchandises, rabais, escomptes, frais d'achat et de vente, compte de résultat à deux degrés, CAN, PRAMA, PRAMV.",
    sections: [
      {
        titre: "L'entreprise commerciale",
        blocs: [
          {
            type: 'p',
            texte:
              "Une entreprise commerciale achète des marchandises et les revend sans les transformer (librairie, magasin " +
              "de sport). Une entreprise industrielle transforme des matières en produits finis ; une entreprise de " +
              "services vend des prestations. Ce qui distingue le commerce, c'est le stock de marchandises.",
          },
        ],
      },
      {
        titre: 'Les quatre comptes de marchandises',
        blocs: [
          {
            type: 'tableau',
            entetes: ['Compte', 'Au débit', 'Au crédit'],
            lignes: [
              ['1200 Stock de marchandises (actif)', 'SÀN ; augmentation du stock à la clôture', 'Diminution du stock à la clôture ; SPB'],
              ['4200 Achats de marchandises (charge)', 'Achats au comptant ou à crédit', 'Retours de marchandises aux fournisseurs'],
              ['3200 Ventes de marchandises (produit)', 'Retours de marchandises par les clients', 'Ventes au comptant ou à crédit'],
              ['4280 Variation de stocks (charge)', 'Diminution du stock', 'Augmentation du stock'],
            ],
          },
          {
            type: 'p',
            texte:
              "Pendant l'exercice, on ne touche pas au compte 1200 Stock de marchandises : il garde la valeur du dernier " +
              "inventaire. Le solde du compte 3200 est le chiffre d'affaires brut.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Achat de marchandises à crédit, 6\'000.00', lignes: s('4200', '2000', 6000) },
              { cas: 'Vente de marchandises à crédit, 9\'500.00', lignes: s('1100', '3200', 9500) },
              { cas: 'Retour de marchandises défectueuses au fournisseur, 700.00 (facture comptabilisée)', lignes: s('2000', '4200', 700) },
              { cas: 'Un client retourne des marchandises, 800.00 (facture comptabilisée)', lignes: s('3200', '1100', 800) },
            ],
          },
        ],
      },
      {
        titre: 'Rabais, remises et escomptes',
        blocs: [
          {
            type: 'liste',
            items: [
              'Rabais : réduction pour un défaut de la marchandise, des soldes ou une liquidation.',
              'Remise : réduction pour une grande quantité ou pour un client privilégié (revendeur).',
              "Escompte : réduction pour un paiement rapide (par exemple 2 % à 10 jours, net à 30 jours).",
            ],
          },
          {
            type: 'p',
            texte:
              "Les déductions accordées aux clients vont au débit de 3209 Déductions accordées : elles diminuent le chiffre " +
              "d'affaires. Les déductions obtenues des fournisseurs vont au crédit de 4209 Déductions obtenues : elles " +
              'diminuent le coût des achats. Exemples sans TVA :',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Rabais de 150.00 accordé à un client sur une facture comptabilisée', lignes: s('3209', '1100', 150) },
              {
                cas: "Un client paie par la poste une facture de 2'000.00 en déduisant 2 % d'escompte",
                lignes: [D('1010', 1960), D('3209', 40), C('1100', 2000)],
              },
              {
                cas: "Nous payons par la poste une facture de marchandises de 3'000.00 avec 2 % d'escompte",
                lignes: [D('2000', 3000), C('1010', 2940), C('4209', 60)],
              },
              { cas: 'Remise de 300.00 obtenue après coup du fournisseur (facture comptabilisée)', lignes: s('2000', '4209', 300) },
            ],
          },
        ],
      },
      {
        titre: "Frais d'achat, frais de vente et prélèvements de marchandises",
        blocs: [
          {
            type: 'p',
            texte:
              "Les droits de douane, le transport et l'assurance des marchandises achetées sont des frais d'achat (4270 " +
              "Frais d'achats) : ils augmentent le coût des marchandises. Les frais d'expédition et d'emballage des " +
              "marchandises vendues, à la charge de l'entreprise, vont au débit de 3210 Frais de ventes : ils diminuent le " +
              "chiffre d'affaires. Quand le propriétaire prend des marchandises pour son usage personnel, on les inscrit " +
              'au débit de son compte privé et au crédit de 3720 Prestations propres.',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Droits de douane sur des marchandises importées, payés en espèces, 120.00", lignes: s('4270', '1000', 120) },
              { cas: 'Frais de livraison des marchandises vendues, payés par la banque, 480.00', lignes: s('3210', '1020', 480) },
              { cas: 'Le propriétaire prend des marchandises pour 300.00 pour son usage personnel', lignes: s('2850', '3720', 300) },
            ],
          },
        ],
      },
      {
        titre: "Variation du stock en fin d'exercice",
        blocs: [
          {
            type: 'p',
            texte:
              "À la clôture, on compte les marchandises restantes (inventaire). La différence entre le stock final et " +
              "le stock initial s'appelle la variation de stock. Elle corrige la charge de marchandises : si le stock " +
              "augmente, une partie des achats n'a pas été vendue ; s'il diminue, on a vendu plus que ce qu'on a acheté.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Augmentation du stock de 1'200.00", lignes: s('1200', '4280', 1200) },
              { cas: 'Diminution du stock de 800.00', lignes: s('4280', '1200', 800) },
            ],
          },
        ],
      },
      {
        titre: 'Le compte de résultat à deux degrés',
        blocs: [
          {
            type: 'p',
            texte:
              "Dans une entreprise commerciale, le compte de résultat se présente en deux degrés. Le 1er degré réunit les " +
              "comptes de marchandises (3200, 3209, 3210, 3720 et, dès la 2ème CFC, 3805 d'un côté, 4200, 4209, 4270, 4280 de l'autre) : il " +
              "dégage la marge brute, appelée aussi bénéfice brut. Le 2e degré oppose la marge brute aux autres charges " +
              "d'exploitation (salaires, loyer, publicité, amortissements…) et dégage le bénéfice net ou la perte nette.",
          },
          {
            type: 'tableau',
            entetes: ['Degré', 'Charges', 'Produits'],
            lignes: [
              ['1er degré', 'Achats, frais d\'achats, diminution de stock, marge brute', 'Ventes, prestations propres, moins déductions accordées, frais de ventes, pertes sur créances (dès la 2ème CFC) ; augmentation de stock'],
              ['2e degré', 'Salaires, loyer, publicité, amortissements…, bénéfice net', 'Marge brute (perte nette éventuelle)'],
            ],
          },
          {
            type: 'retenir',
            texte: 'La marge brute doit couvrir toutes les autres charges d\'exploitation ; sinon, l\'entreprise subit une perte.',
          },
        ],
      },
      {
        titre: 'CAB, CAN, PRAMA, PRAMV et marge brute',
        blocs: [
          {
            type: 'liste',
            items: [
              "CAB, chiffre d'affaires brut = ventes de marchandises (solde du compte 3200).",
              "CAN, chiffre d'affaires net = ventes + prestations propres − déductions accordées − frais de ventes − pertes sur créances (dès la 2ème CFC).",
              "PRAMA, prix de revient d'achat des marchandises achetées = achats + frais d'achats − déductions obtenues.",
              "PRAMV, prix de revient d'achat des marchandises vendues = PRAMA + diminution de stock, ou PRAMA − augmentation de stock.",
              'Marge brute = CAN − PRAMV ; taux de marge brute = marge brute ÷ CAN × 100.',
            ],
          },
          {
            type: 'p',
            texte:
              "Exemple (Librairie du Molard) : ventes 80'000.00, prestations propres 600.00, déductions accordées 2'500.00, " +
              "frais de ventes 1'200.00, pertes sur créances 400.00 ; achats 50'000.00, frais d'achats 1'500.00, déductions " +
              "obtenues 1'800.00 ; stock initial 12'000.00, stock final 14'500.00.",
          },
          {
            type: 'tableau',
            entetes: ['Grandeur', 'Calcul', 'Montant'],
            lignes: [
              ['CAN', "80'000 + 600 − 2'500 − 1'200 − 400", "76'500.00"],
              ['PRAMA', "50'000 + 1'500 − 1'800", "49'700.00"],
              ['Variation de stock', "14'500 − 12'000 (augmentation)", "2'500.00"],
              ['PRAMV', "49'700 − 2'500", "47'200.00"],
              ['Marge brute', "76'500 − 47'200", "29'300.00"],
              ['Taux de marge brute', "29'300 ÷ 76'500 × 100", '38,3 %'],
            ],
          },
        ],
      },
      {
        titre: 'Inventaire intermittent ou permanent',
        blocs: [
          {
            type: 'p',
            texte:
              "Avec l'inventaire intermittent, utilisé dans le cours, les achats sont enregistrés directement en charge " +
              "(4200) et le stock n'est corrigé qu'une fois par an, après l'inventaire physique : on enregistre alors la " +
              'variation de stock.',
          },
          {
            type: 'p',
            texte:
              "Avec l'inventaire permanent, chaque entrée et chaque sortie de marchandises est enregistrée dans le compte de " +
              "stock au moment où elle a lieu. Le stock est donc connu à tout moment, mais la tenue demande un suivi " +
              "précis des quantités (en pratique, un logiciel de gestion des stocks).",
          },
          {
            type: 'retenir',
            texte:
              "Inventaire intermittent : le stock du bilan n'est juste qu'après l'écriture de variation de stock au bouclement.",
          },
        ],
      },
    ],
  },

  {
    id: 'prix',
    titre: 'Échelle des prix et nombre clé',
    niveau: 'CFC1',
    resume: "Du prix d'achat brut au prix de vente brut : calculer chaque étape, puis passer de l'une à l'autre d'un seul calcul.",
    sections: [
      {
        titre: "Du prix d'achat brut au prix de revient d'achat",
        blocs: [
          {
            type: 'liste',
            items: [
              "PAB, prix d'achat brut : le prix affiché par le fournisseur.",
              "PAC, prix d'achat à crédit = PAB − rabais (ou remise) obtenu.",
              "PAN, prix d'achat net = PAC − escompte obtenu : le montant payé au fournisseur.",
              "PRA, prix de revient d'achat = PAN + frais d'achat (transport, douane) : le coût de la marchandise arrivée dans l'entreprise.",
            ],
          },
          {
            type: 'tableau',
            entetes: ['Étape', 'Base de calcul', 'CHF'],
            lignes: [
              ['PAB', '100 %', "2'000.00"],
              ['− Rabais 5 %', 'en % du PAB', '100.00'],
              ['= PAC', '95 % du PAB ; 100 % pour l\'escompte', "1'900.00"],
              ['− Escompte 2 %', 'en % du PAC', '38.00'],
              ['= PAN', '', "1'862.00"],
              ["+ Frais d'achat", 'montant donné', '138.00'],
              ['= PRA', '', "2'000.00"],
            ],
          },
        ],
      },
      {
        titre: 'Du prix de revient d\'achat au prix de vente net',
        blocs: [
          {
            type: 'liste',
            items: [
              'PR, prix de revient = PRA + frais généraux (FG : salaires, loyer, publicité…).',
              'PVN, prix de vente net = PR + bénéfice net (BN) : le montant encaissé auprès du client.',
              'Bénéfice brut (BB) = FG + BN = PVN − PRA.',
            ],
          },
          {
            type: 'tableau',
            entetes: ['Étape', 'Base de calcul', 'CHF'],
            lignes: [
              ['PRA', '100 % pour les FG', "2'000.00"],
              ['+ Frais généraux 20 %', 'en % du PRA', '400.00'],
              ['= PR', '100 % pour le BN', "2'400.00"],
              ['+ Bénéfice net 22,5 %', 'en % du PR', '540.00'],
              ['= PVN', '', "2'940.00"],
              ['Bénéfice brut', "PVN − PRA = 400 + 540", '940.00'],
            ],
          },
        ],
      },
      {
        titre: 'Du prix de vente net au prix de vente brut',
        blocs: [
          {
            type: 'p',
            texte:
              "Si l'entreprise accorde à son tour un escompte et un rabais, elle les ajoute au PVN pour fixer le prix " +
              "affiché. Attention à la base : l'escompte se calcule sur le PVC et le rabais sur le PVB. On part donc du " +
              'pourcentage restant : PVN = 98 % du PVC pour 2 % d\'escompte.',
          },
          {
            type: 'tableau',
            entetes: ['Étape', 'Base de calcul', 'CHF'],
            lignes: [
              ['PVN', '98 % du PVC', "2'940.00"],
              ['+ Escompte 2 %', 'en % du PVC', '60.00'],
              ['= PVC, prix de vente à crédit', '100 % ; 96 % du PVB', "3'000.00"],
              ['+ Rabais 4 %', 'en % du PVB', '125.00'],
              ['= PVB, prix de vente brut (affiché)', '100 %', "3'125.00"],
            ],
          },
          {
            type: 'p',
            texte:
              "On divise, parce que la base est le prix que l'on cherche. PVC : 2'940.00 ÷ 98 % = 3'000.00. " +
              "PVB : 3'000.00 ÷ 96 % = 3'125.00.",
          },
          {
            type: 'retenir',
            texte:
              "Chaque pourcentage se rapporte à une base (le 100 %). Repérez-la avant de calculer : rabais et escompte " +
              "obtenus sur le PAB et le PAC, frais généraux sur le PRA, bénéfice net sur le PR, escompte et rabais accordés sur le PVC et le PVB, sauf si l'énoncé en décide autrement.",
          },
        ],
      },
      {
        titre: 'Le nombre clé',
        blocs: [
          {
            type: 'p',
            texte:
              "Quand tous les pourcentages restent les mêmes pour un assortiment, on calcule une seule fois le coefficient " +
              "qui passe d'un prix à l'autre : le nombre clé. Exemple : PAN 400.00, frais d'achat 10 % du PAN, bénéfice brut " +
              "25 % du PRA. PRA = 440.00, PVN = 550.00.",
          },
          {
            type: 'tableau',
            entetes: ['Pour passer', 'Nombre clé', 'Utilisation'],
            lignes: [
              ['du PAN au PVN', '550 ÷ 400 = 1,375', "Un article au PAN de 640.00 se vend 640 × 1,375 = 880.00"],
              ['du PVN au PAN', '400 ÷ 550 = 0,7273', 'Un article vendu 880.00 a coûté 880 × 0,7273 ≈ 640.00'],
            ],
          },
        ],
      },
    ],
  },

  // ───────────────────────────── CFC 2 ─────────────────────────────
  {
    id: 'tva',
    titre: 'TVA — méthode effective',
    niveau: 'CFC2',
    resume: 'TVA due sur les ventes, impôt préalable sur les achats, décompte et paiement à l\'AFC.',
    bases: ['Loi fédérale régissant la taxe sur la valeur ajoutée (LTVA)'],
    sections: [
      {
        titre: 'Principe',
        blocs: [
          {
            type: 'p',
            texte:
              "L'entreprise assujettie facture la TVA à ses clients : c'est la TVA due, qu'elle doit verser à " +
              "l'Administration fédérale des contributions (AFC). Elle paie elle-même la TVA à ses fournisseurs : c'est " +
              "l'impôt préalable (IP), qu'elle peut déduire. Elle verse donc à l'AFC la différence entre les deux.",
          },
          {
            type: 'tableau',
            entetes: ['Taux', 'Application'],
            lignes: [
              ['8,1 %', 'taux normal (la plupart des biens et des services)'],
              ['2,6 %', 'taux réduit (notamment denrées alimentaires, livres, médicaments)'],
              ['3,8 %', "taux spécial pour l'hébergement"],
            ],
          },
          {
            type: 'p',
            texte:
              "Calcul : TVA = montant hors taxe × taux. À partir d'un montant TTC : TVA = TTC × taux / (100 % + taux). " +
              'Les montants de TVA sont arrondis aux 5 centimes.',
          },
        ],
      },
      {
        titre: 'Qui paie la TVA ?',
        blocs: [
          {
            type: 'p',
            texte:
              "Une entreprise devient assujettie dès que son chiffre d'affaires soumis à la TVA atteint 100'000 francs " +
              "par an (LTVA art. 10). Certaines prestations sont exclues du champ de l'impôt (par exemple la plupart des " +
              "soins médicaux, de l'enseignement ou des locations d'immeubles) : elles ne portent pas de TVA et ne donnent " +
              "pas droit à la déduction de l'impôt préalable.",
          },
          {
            type: 'p',
            texte:
              "Les petites entreprises peuvent, à certaines conditions, choisir la méthode des taux de la dette fiscale " +
              "nette : elles appliquent un taux forfaitaire à leur chiffre d'affaires et ne déduisent pas l'impôt " +
              "préalable. Le cours travaille avec la méthode effective, présentée ci-dessous.",
          },
        ],
      },
      {
        titre: 'Comptes utilisés',
        blocs: [
          {
            type: 'liste',
            items: [
              '2200 TVA due : TVA facturée aux clients (passif) ;',
              '1170 IP s/marchandises et services : impôt préalable sur les achats de marchandises et de services (actif) ;',
              "1171 IP s/investissements et ACE : impôt préalable sur les investissements et les autres charges d'exploitation (actif) ;",
              "2205 Dettes AFC : montant à verser à l'AFC après le décompte.",
            ],
          },
        ],
      },
      {
        titre: 'Comptabilisation au net',
        blocs: [
          {
            type: 'p',
            texte:
              "Au net, la TVA est séparée à chaque opération : le compte de charge ou de produit reçoit le montant hors " +
              'taxe, la TVA va directement dans son propre compte.',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Vente à crédit, 2'000.00 + TVA 8,1 %", lignes: [D('1100', 2162), C('3200', 2000), C('2200', 162)] },
              { cas: "Achat de marchandises à crédit, 1'000.00 + TVA 8,1 %", lignes: [D('4200', 1000), D('1170', 81), C('2000', 1081)] },
              { cas: 'Facture de réparation payée par la banque, 400.00 + TVA 8,1 %', lignes: [D('6100', 400), D('1171', 32.4), C('1020', 432.4)] },
            ],
          },
        ],
      },
      {
        titre: 'Comptabilisation au brut',
        blocs: [
          {
            type: 'p',
            texte:
              "Au brut, on comptabilise les montants TVA comprise dans les comptes de charges et de produits. En fin de " +
              "période, on extrait la TVA contenue dans ces comptes et on la vire dans les comptes de TVA.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Vente à crédit, 2'162.00 TVA comprise", lignes: s('1100', '3200', 2162) },
              { cas: 'Fin de période : TVA contenue dans les ventes', lignes: s('3200', '2200', 162) },
              { cas: "Achat à crédit, 1'081.00 TVA comprise", lignes: s('4200', '2000', 1081) },
              { cas: 'Fin de période : impôt préalable contenu dans les achats', lignes: s('1170', '4200', 81) },
            ],
          },
        ],
      },
      {
        titre: 'Décompte et paiement',
        blocs: [
          {
            type: 'p',
            texte:
              "À la fin de chaque période (en général le trimestre), on établit le décompte : TVA due − impôt préalable. " +
              "On vire l'impôt préalable en diminution de la TVA due, puis le solde dans le compte 2205 Dettes AFC, " +
              "qui est réglé ensuite par la banque.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Virement de l\'impôt préalable s/marchandises', lignes: s('2200', '1170', 81) },
              { cas: 'Virement de l\'impôt préalable s/investissements et ACE', lignes: s('2200', '1171', 32.4) },
              { cas: 'Solde de la TVA due viré à l\'AFC', lignes: s('2200', '2205', 48.6) },
              { cas: "Paiement à l'AFC", lignes: s('2205', '1020', 48.6) },
            ],
          },
          {
            type: 'p',
            texte: "Les trois premières lignes peuvent aussi être passées en une seule écriture composée.",
          },
        ],
      },
    ],
  },
  {
    id: 'amortissements',
    titre: 'Amortissements',
    niveau: 'CFC2',
    resume: 'Répartir le coût des immobilisations sur leur durée d\'utilisation.',
    sections: [
      {
        titre: 'Pourquoi amortir ?',
        blocs: [
          {
            type: 'p',
            texte:
              "Une machine, un véhicule ou du mobilier perdent de la valeur avec l'usage et le temps. L'amortissement " +
              "enregistre cette perte de valeur comme une charge de l'exercice (6800 Amortissements) et réduit la valeur " +
              'de l\'immobilisation au bilan.',
          },
        ],
      },
      {
        titre: 'Calcul : linéaire ou dégressif',
        blocs: [
          {
            type: 'tableau',
            entetes: ['Méthode', 'Base de calcul', "Conséquence"],
            lignes: [
              ['Linéaire (ou constant)', "valeur d'acquisition × taux", 'même montant chaque année'],
              ['Dégressif (ou décroissant)', 'valeur comptable au début de l\'exercice × taux', 'montant qui diminue chaque année'],
            ],
          },
          {
            type: 'p',
            texte:
              "Prorata temporis : si l'immobilisation est achetée en cours d'exercice, on n'amortit que les mois " +
              "d'utilisation. Exemple : machine achetée le 1er avril, amortissement annuel 4'000.00 → 4'000.00 × 9 / 12 = 3'000.00.",
          },
        ],
      },
      {
        titre: 'Comptabilisation : directe ou indirecte',
        blocs: [
          {
            type: 'p',
            texte:
              "Méthode directe : l'amortissement est porté au crédit du compte de l'immobilisation, dont le solde " +
              'montre directement la valeur comptable.',
          },
          {
            type: 'p',
            texte:
              "Méthode indirecte : le compte de l'immobilisation garde la valeur d'acquisition ; les amortissements " +
              "s'accumulent dans un compte correctif d'actif, le fonds d'amortissements cumulés (FAC), dont le numéro se " +
              "termine par 9. Ce fonds ne contient pas d'argent : il compte la valeur déjà perdue. " +
              "Valeur comptable = valeur d'acquisition − FAC.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Méthode directe : amortissement du mobilier, 2'500.00", lignes: s('6800', '1510', 2500) },
              { cas: "Méthode indirecte : amortissement du mobilier, 2'500.00", lignes: s('6800', '1519', 2500) },
              { cas: "Méthode indirecte : amortissement du véhicule, 7'000.00", lignes: s('6800', '1539', 7000) },
            ],
          },
        ],
      },
      {
        titre: "Vente d'une immobilisation",
        blocs: [
          {
            type: 'p',
            texte:
              "Quand une immobilisation est vendue, on compare le prix de vente à sa valeur comptable (valeur " +
              "d'acquisition moins les amortissements cumulés). Si le prix est plus élevé, la vente dégage un bénéfice ; " +
              "s'il est plus bas, une perte. Avec la méthode indirecte, le compte FAC de l'objet vendu doit aussi être " +
              'soldé, puisque l’objet quitte le bilan.',
          },
          {
            type: 'retenir',
            texte:
              "Valeur comptable = valeur d'acquisition − amortissements cumulés. Le bénéfice sur la vente va en 8510 " +
              'Produits exceptionnels, la perte en 8500 Charges exceptionnelles.',
          },
          {
            type: 'ecritures',
            titre: 'Exemples (montants fictifs)',
            exemples: [
              {
                cas:
                  "Méthode indirecte : machine achetée 20'000.00, amortie de 15'000.00 (valeur comptable 5'000.00), vendue " +
                  "6'000.00 payés par la banque : bénéfice de 1'000.00.",
                lignes: [D('1020', 6000), D('1509', 15000), C('1500', 20000), C('8510', 1000)],
              },
              {
                cas:
                  "Méthode directe : véhicule d'une valeur comptable de 4'000.00, vendu 3'000.00 payés par la banque : " +
                  "perte de 1'000.00.",
                lignes: [D('1020', 3000), D('8500', 1000), C('1530', 4000)],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'transitoires',
    titre: 'Actifs et passifs transitoires',
    niveau: 'CFC2',
    resume: 'Rattacher chaque charge et chaque produit au bon exercice.',
    sections: [
      {
        titre: 'Principe',
        blocs: [
          {
            type: 'p',
            texte:
              "Le résultat d'un exercice ne doit contenir que les charges et les produits qui le concernent, quelle que " +
              "soit la date du paiement. Au bouclement, on corrige donc les montants payés ou encaissés à cheval sur deux " +
              'exercices, et ceux qui ne sont pas encore payés ou encaissés.',
          },
          {
            type: 'tableau',
            entetes: ['Situation au 31.12', 'Compte', 'Écriture'],
            lignes: [
              ["Charge payée d'avance (concerne l'exercice suivant)", '1300 Actifs transitoires', '1300 / compte de charge'],
              ['Produit à recevoir (gagné, pas encore encaissé)', '1300 Actifs transitoires', '1300 / compte de produit'],
              ['Charge à payer (consommée, pas encore payée)', '2300 Passifs transitoires', 'compte de charge / 2300'],
              ["Produit encaissé d'avance (concerne l'exercice suivant)", '2300 Passifs transitoires', 'compte de produit / 2300'],
            ],
          },
        ],
      },
      {
        titre: 'La méthode en quatre questions',
        blocs: [
          {
            type: 'liste',
            items: [
              '1. Quel compte de charge ou de produit faut-il corriger ?',
              "2. Qu'a-t-on déjà comptabilisé pendant l'année (un paiement, un encaissement, ou rien) ?",
              "3. Quelle part concerne l'exercice ? On la calcule au prorata des mois.",
              '4. Quelle écriture de correction passer, entre ce compte et un compte transitoire ?',
            ],
          },
        ],
      },
      {
        titre: 'Exemples au 31 décembre',
        blocs: [
          {
            type: 'ecritures',
            exemples: [
              { cas: "Prime d'assurance payée d'avance pour janvier à mars : 900.00", lignes: s('1300', '6300', 900) },
              { cas: "Facture d'électricité de décembre pas encore reçue : 350.00", lignes: s('6400', '2300', 350) },
            ],
          },
        ],
      },
      {
        titre: 'Extourne au 1er janvier',
        blocs: [
          {
            type: 'p',
            texte:
              "Au début de l'exercice suivant, vous extournez vous-même les écritures de régularisation : on passe " +
              "l'écriture inverse au 01.01. Le compte transitoire revient à zéro et la charge ou le produit se retrouve " +
              "dans l'exercice qu'il concerne.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "01.01 — Extourne de l'assurance payée d'avance", lignes: s('6300', '1300', 900) },
              { cas: "01.01 — Extourne de l'électricité à payer", lignes: s('2300', '6400', 350) },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'creances',
    titre: 'Pertes sur créances, créances douteuses et ducroire',
    niveau: 'CFC2',
    resume: 'Quand un client ne paie pas, ou risque de ne pas payer.',
    sections: [
      {
        titre: 'Perte définitive',
        blocs: [
          {
            type: 'p',
            texte:
              "Lorsqu'une créance est définitivement perdue (faillite du client, acte de défaut de biens), on la sort " +
              "des créances clients et on l'inscrit au débit du compte 3805 Pertes s/créances. Ce compte diminue le chiffre " +
              "d'affaires ; il augmente au débit, comme une charge. Dans ce cours, on ne corrige pas la TVA sur les pertes sur créances.",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: "Créance de 1'500.00 définitivement perdue", lignes: s('3805', '1100', 1500) }],
          },
          {
            type: 'p',
            texte:
              "Si un client paie une créance amortie lors d'un exercice précédent, l'encaissement est un produit exceptionnel " +
              '(8510 Produits exceptionnels).',
          },
          {
            type: 'ecritures',
            exemples: [{ cas: 'Encaissement par la banque de 400.00 sur une créance amortie l\'année précédente', lignes: s('1020', '8510', 400) }],
          },
        ],
      },
      {
        titre: 'Créances douteuses',
        blocs: [
          {
            type: 'p',
            texte:
              "Une créance dont le paiement devient incertain est isolée dans le compte 1108 Créances douteuses. Elle " +
              "n'est pas encore perdue : on la suit à part.",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: "Le client X est en difficulté ; sa créance de 2'000.00 devient douteuse", lignes: s('1108', '1100', 2000) }],
          },
        ],
      },
      {
        titre: 'Le ducroire',
        blocs: [
          {
            type: 'p',
            texte:
              "Le ducroire (1109) est un compte correctif d'actif : il estime en bloc les pertes probables sur les " +
              "créances clients, par exemple en pour cent des créances au 31.12. Il a un solde créditeur. Chaque année, " +
              "on ne comptabilise que la différence entre le ducroire nécessaire et le ducroire existant.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Augmentation du ducroire de 300.00', lignes: s('3805', '1109', 300) },
              { cas: 'Diminution du ducroire de 200.00', lignes: s('1109', '3805', 200) },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'provisions',
    titre: 'Provisions',
    niveau: 'CFC2', // MP jusqu'au 30.11.2026 ; 2ème CFC d'après le manuel CREME, vol. 3 (décision de l'enseignant)
    resume: 'Prendre en compte une charge probable dont le montant ou l\'échéance est incertain.',
    sections: [
      {
        titre: 'Principe',
        blocs: [
          {
            type: 'p',
            texte:
              "Une provision est une dette probable : l'entreprise sait qu'une dépense va survenir à cause d'un fait de " +
              "l'exercice (réparation prévue, litige, impôts), mais le montant exact ou la date restent incertains. " +
              "On la constitue au débit du compte de charge concerné et au crédit d'un compte de provision (groupe 26).",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Provision pour une grosse réparation prévue, 5'000.00", lignes: s('6100', '2600', 5000) },
              { cas: "Provision pour un litige avec un client, 4'000.00", lignes: s('8500', '2660', 4000) }, // impôts (8900 / 2640) jusqu'au 30.11.2026 : maturité
            ],
          },
          {
            type: 'p',
            texte: "Lorsque la dépense survient, on la paie en débitant la provision constituée.",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: "Paiement de la réparation par la banque, 5'000.00", lignes: s('2600', '1020', 5000) }],
          },
        ],
      },
    ],
  },
  {
    id: 'salaires',
    titre: 'Salaires et assurances sociales',
    niveau: 'CFC2',
    resume: 'Du salaire brut au salaire net, et les charges sociales de l\'employeur.',
    sections: [
      {
        titre: 'Du brut au net',
        blocs: [
          {
            type: 'p',
            texte:
              "L'employeur retient sur le salaire brut les cotisations dues par l'employé (AVS/AI/APG, assurance-chômage, " +
              "prévoyance professionnelle LPP, etc.) et ne verse que le salaire net. Les taux sont donnés par l'énoncé : " +
              'ils changent selon les années et les caisses.',
          },
          { type: 'retenir', texte: 'Salaire net = salaire brut − retenues. Le compte 5200 Salaires est débité du salaire brut.' },
        ],
      },
      {
        titre: 'Comptabilisation',
        blocs: [
          {
            type: 'p',
            texte:
              "Les retenues ne sont pas encore payées : ce sont des dettes envers chaque assurance (2170 Dette AVS, " +
              "2171 Dette LPP, …). L'employeur paie en plus ses propres cotisations, comptabilisées en charges sociales " +
              '(5270) et elles aussi portées en dette envers les assurances.',
          },
          {
            type: 'ecritures',
            titre: 'Le même salaire brut de 6\'200.00 : retenues AVS 396.80 et LPP 310.00',
            exemples: [
              { cas: 'Retenues sur le salaire', lignes: [D('5200', 706.8), C('2170', 396.8), C('2171', 310)] },
              { cas: 'Versement du salaire net par la banque', lignes: s('5200', '1020', 5493.2) },
              { cas: "Cotisations de l'employeur", lignes: [D('5270', 706.8), C('2170', 396.8), C('2171', 310)] },
              { cas: 'Paiement de la caisse AVS', lignes: s('2170', '1020', 793.6) },
            ],
          },
          {
            type: 'p',
            texte:
              "Les deux premières lignes peuvent être réunies en une écriture composée (5200 au débit pour le brut, les " +
              'dettes et la banque au crédit). Une avance accordée à un employé se comptabilise au compte 1140 Avances de salaire.',
          },
        ],
      },
    ],
  },

  // ───────────────────────────── MP ─────────────────────────────
  {
    id: 'monnaies',
    titre: 'Monnaies étrangères',
    niveau: 'MP',
    resume: "Factures en euros ou en dollars : quel cours utiliser, et où passer la différence de change.",
    sections: [
      {
        titre: 'Cours achat et cours vente',
        blocs: [
          {
            type: 'p',
            texte:
              "La banque publie pour chaque monnaie deux cours : le cours achat, auquel elle achète la monnaie étrangère, " +
              "et le cours vente, auquel elle la vend. Les cours « devises » s'appliquent aux virements, les cours " +
              "« billets » aux espèces. Le cours est indiqué pour 1 unité (EUR, USD) ou pour 100 unités (JPY, SEK…).",
          },
          {
            type: 'liste',
            items: [
              "L'entreprise paie un fournisseur étranger : elle doit acheter la monnaie à la banque, donc au cours vente.",
              "Un client étranger paie l'entreprise : la banque lui achète la monnaie reçue, donc au cours achat.",
            ],
          },
          {
            type: 'retenir',
            texte: 'Montant en CHF = montant en monnaie étrangère × cours (÷ 100 si le cours est donné pour 100 unités).',
          },
        ],
      },
      {
        titre: 'Achat de marchandises à l’étranger',
        blocs: [
          {
            type: 'p',
            texte:
              "La facture est comptabilisée en CHF au cours du jour de la facture. Au paiement, le cours a souvent changé. " +
              "La différence entre le montant comptabilisé et le montant payé est passée dans le compte Achats de " +
              "marchandises : un gain de change diminue les achats, une perte de change les augmente.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Facture d'un fournisseur allemand, EUR 5'000.00 au cours vente de 0.96", lignes: s('4200', '2000', 4800) },
              {
                cas: 'Paiement par la banque au cours vente de 0.95 : gain de change de 50.00',
                lignes: [D('2000', 4800), C('1020', 4750), C('4200', 50)],
              },
            ],
          },
        ],
      },
      {
        titre: 'Vente de marchandises à l’étranger',
        blocs: [
          {
            type: 'p',
            texte:
              "La vente est comptabilisée au cours achat du jour de la facture. Si le cours baisse avant le paiement, " +
              "l'entreprise encaisse moins de francs : la perte de change diminue les ventes. Si le cours monte, le gain " +
              'de change augmente les ventes.',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Facture à un client américain, USD 3'000.00 au cours achat de 0.88", lignes: s('1100', '3200', 2640) },
              {
                cas: 'Encaissement par la banque au cours achat de 0.86 : perte de change de 60.00',
                lignes: [D('1020', 2580), D('3200', 60), C('1100', 2640)],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'proprietaire',
    titre: 'Rémunération du propriétaire',
    niveau: 'MP',
    resume: "Dans une raison individuelle : salaire du propriétaire, intérêt sur son capital et revenu de l'entrepreneur.",
    sections: [
      {
        titre: 'Pourquoi des écritures internes ?',
        blocs: [
          {
            type: 'p',
            texte:
              "Le propriétaire d'une raison individuelle n'est pas un employé : sans écriture particulière, son travail et " +
              "le capital qu'il a investi ne coûtent rien à l'entreprise, et le bénéfice paraît plus élevé qu'il ne l'est. " +
              "Pour juger le résultat réel, on peut comptabiliser un salaire du propriétaire et un intérêt sur son capital. " +
              "Ces écritures sont internes et facultatives : aucun argent ne sort de l'entreprise, la contrepartie est le " +
              'compte Privé.',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Salaire du propriétaire pour l'année, 60'000.00", lignes: s('5200', '2850', 60000) },
              { cas: "Intérêt de 5 % sur un capital de 80'000.00", lignes: s('6900', '2850', 4000) },
            ],
          },
        ],
      },
      {
        titre: "Le revenu de l'entrepreneur",
        blocs: [
          {
            type: 'p',
            texte:
              "Le propriétaire est rémunéré de trois façons : par son salaire (son travail), par l'intérêt (son capital) et " +
              "par le résultat (le risque qu'il prend). Leur somme est le revenu de l'entrepreneur ; elle ne dépend pas des " +
              "écritures internes, qui ne font que déplacer une partie du bénéfice vers le salaire et l'intérêt.",
          },
          {
            type: 'tableau',
            entetes: ['Élément', 'Montant CHF'],
            lignes: [
              ['Salaire du propriétaire', "60'000.00"],
              ['Intérêt sur le capital', "4'000.00"],
              ["Bénéfice de l'exercice", "15'000.00"],
              ["Revenu de l'entrepreneur", "79'000.00"],
            ],
          },
          {
            type: 'retenir',
            texte:
              "Les retraits du propriétaire se comptabilisent au débit du compte Privé ; le salaire et l'intérêt au crédit. " +
              'Au bouclement, le résultat est viré au compte Privé, puis le solde du compte Privé est viré au capital.',
          },
        ],
      },
    ],
  },
  {
    id: 'societes',
    titre: 'Sociétés (SA, Sàrl) et répartition du bénéfice',
    niveau: 'MP',
    resume: 'Capitaux propres des sociétés, réserves, dividendes et impôt anticipé.',
    bases: [
      'CO art. 672 (attribution à la réserve légale issue du bénéfice, droit révisé en vigueur depuis 2023)',
      'CO art. 801 (Sàrl : règles de la SA applicables par analogie aux réserves)',
      "Loi fédérale sur l'impôt anticipé (LIA)",
    ],
    sections: [
      {
        titre: 'Les capitaux propres d\'une société',
        blocs: [
          {
            type: 'p',
            texte:
              "Dans une SA, le compte 2800 s'appelle Capital-actions ; dans une Sàrl, Capital social. Contrairement à la " +
              "raison individuelle, il n'y a pas de compte privé et le bénéfice n'est pas ajouté au capital : il est viré " +
              "au compte 2970 Bénéfice reporté, en attendant la décision de l'assemblée générale.",
          },
          {
            type: 'liste',
            items: [
              '2900 Réserves légales issues du capital ;',
              '2950 Réserves légales issues du bénéfice ;',
              '2960 Réserves libres ;',
              '2970 Bénéfice reporté (./. Perte reportée).',
            ],
          },
          {
            type: 'ecritures',
            exemples: [{ cas: "Bouclement : bénéfice de l'exercice, 50'000.00", lignes: s('9000', '2970', 50000) }],
          },
        ],
      },
      {
        titre: "Fondation d'une SA",
        blocs: [
          {
            type: 'p',
            texte:
              "Le capital-actions d'une SA est d'au moins 100'000 francs. À la fondation, les actionnaires souscrivent les " +
              "actions, c'est-à-dire qu'ils s'engagent à les payer : la société a alors une créance envers eux (1850 " +
              "Actionnaires). Ils libèrent ensuite leurs actions, en espèces sur un compte bancaire ou en nature (machines, " +
              "véhicules, créances, marchandises). Chaque action doit être libérée à 20 % au moins, et 50'000 francs au " +
              "moins doivent être couverts par les apports. La part non libérée reste dans le compte Actionnaires.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Souscription de 200 actions de 1'000.00", lignes: s('1850', '2800', 200000) },
              { cas: "Libération en espèces versée à la banque, 120'000.00", lignes: s('1020', '1850', 120000) },
              { cas: "Apport d'une machine estimée à 40'000.00", lignes: s('1500', '1850', 40000) },
              {
                cas: "Apport de créances clients de 10'000.00, dont 5 % sont jugées douteuses",
                lignes: [D('1100', 10000), C('1109', 500), C('1850', 9500)],
              },
            ],
          },
          {
            type: 'p',
            texte:
              "Les frais de fondation (acte notarié, inscription au registre du commerce, honoraires pour les statuts et " +
              "le rapport de fondation, commission bancaire) sont une charge de l'exercice : compte 6550 FAO (frais de " +
              "fondation, d'augmentation de capital et d'organisation). Ils ne sont pas portés à l'actif.",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: "Facture du notaire pour l'acte constitutif, 2'800.00", lignes: s('6550', '2010', 2800) }],
          },
        ],
      },
      {
        titre: 'Augmentation du capital',
        blocs: [
          {
            type: 'p',
            texte:
              "Quand la société se porte bien, l'assemblée générale peut émettre de nouvelles actions au-dessus de leur " +
              "valeur nominale. La différence entre le prix d'émission et le nominal est la prime d'émission (agio) : elle " +
              "va aux réserves légales issues du capital (2900) et doit toujours être versée entièrement, même si le " +
              "nominal n'est libéré qu'en partie.",
          },
          {
            type: 'ecritures',
            exemples: [
              {
                cas: "Souscription de 100 actions de 1'000.00 émises à 1'150.00",
                lignes: [D('1850', 115000), C('2800', 100000), C('2900', 15000)],
              },
              { cas: "Libération à la banque de 60 % du nominal et de la totalité de l'agio : 100'000.00 × 60 % + 15'000.00 = 75'000.00", lignes: s('1020', '1850', 75000) },
              { cas: "Frais de l'augmentation de capital payés par la banque, 3'200.00", lignes: s('6550', '1020', 3200) },
            ],
          },
          {
            type: 'p',
            texte:
              "La société peut aussi émettre des bons de participation (2810 Capital-participations, souscription à 1860 " +
              "Participants) : ils donnent droit au dividende, mais pas au vote. Le capital-participations ne peut pas " +
              'dépasser le double du capital-actions, ou dix fois pour les bons cotés en bourse (CO art. 656b).',
          },
        ],
      },
      {
        titre: 'Répartition selon le droit révisé (art. 672 CO)',
        blocs: [
          {
            type: 'liste',
            items: [
              "Une perte reportée doit d'abord être compensée par le bénéfice.",
              "5 % du bénéfice (après compensation des pertes) sont attribués à la réserve légale issue du bénéfice.",
              "Cette attribution n'est plus obligatoire lorsque les réserves légales issues du capital et du bénéfice " +
                'atteignent ensemble 50 % du capital inscrit au registre du commerce (20 % pour une société holding).',
              "L'assemblée générale décide ensuite des dividendes, des éventuels tantièmes, des attributions aux réserves " +
                'libres ; le solde reste reporté.',
            ],
          },
          {
            type: 'retenir',
            texte: "L'ancienne règle (superdividende, art. 671 de l'ancien droit) ne s'applique plus.",
          },
        ],
      },
      {
        titre: 'Impôt anticipé sur les dividendes',
        blocs: [
          {
            type: 'p',
            texte:
              "La société retient 35 % d'impôt anticipé sur chaque dividende et le verse à l'AFC ; l'actionnaire ne reçoit " +
              'que 65 %. La retenue est une dette envers l\'AFC (2205 Dettes AFC).',
          },
          {
            type: 'ecritures',
            titre: "Exemple : bénéfice 40'000.00 (aucune perte reportée), réserve légale 5 % = 2'000.00, dividende 30'000.00",
            exemples: [
              { cas: "Décision de l'assemblée générale", lignes: [D('2970', 32000), C('2950', 2000), C('2230', 30000)] },
              { cas: 'Paiement des dividendes, impôt anticipé retenu', lignes: [D('2230', 30000), C('1020', 19500), C('2205', 10500)] },
              { cas: "Versement de l'impôt anticipé à l'AFC", lignes: s('2205', '1020', 10500) },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'titres',
    titre: 'Titres et produits financiers',
    niveau: 'MP',
    resume: 'Achat de titres, dividendes reçus, impôt anticipé à récupérer et évaluation au bilan.',
    sections: [
      {
        titre: 'Titres de placement',
        blocs: [
          {
            type: 'p',
            texte:
              "Les titres achetés comme placement à court terme vont au compte 1060 Titres de placement, au prix payé : " +
              "cours × nombre de titres, frais d'achat (courtage, timbre, taxe de bourse) compris. Les charges liées aux " +
              'titres vont à 6940 Charges des titres, les produits à 6952 Produits des titres.',
          },
          {
            type: 'ecritures',
            exemples: [{ cas: "Achat de 100 actions à 80.00, frais 120.00, par la banque", lignes: s('1060', '1020', 8120) }],
          },
        ],
      },
      {
        titre: 'Dividendes reçus',
        blocs: [
          {
            type: 'p',
            texte:
              "Le dividende brut est un produit des titres (6952). La banque ne crédite que 65 % ; les 35 % d'impôt " +
              "anticipé retenus sont récupérables auprès de l'AFC (1176 Créances AFC).",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: 'Dividende brut de 200.00 crédité sous déduction de 35 %', lignes: [D('1020', 130), D('1176', 70), C('6952', 200)] }],
          },
        ],
      },
      {
        titre: 'Vente de titres',
        blocs: [
          {
            type: 'p',
            texte:
              "À la vente, la banque crédite le produit net : cours × nombre de titres, moins les frais de vente. On " +
              "crédite 1060 de ce montant net. Le bénéfice ou la perte de cours n'est pas calculé à ce moment : il " +
              'apparaît à la clôture, avec l’évaluation du portefeuille.',
          },
          {
            type: 'ecritures',
            exemples: [{ cas: 'Vente de 40 actions à 95.00, frais 60.00 : la banque crédite 3’740.00', lignes: s('1020', '1060', 3740) }],
          },
        ],
      },
      {
        titre: 'Clôture du compte Titres',
        blocs: [
          {
            type: 'p',
            texte:
              "Au 31.12, les titres restants sont inventoriés au cours du jour du bilan. La différence entre ce montant " +
              "et le solde du compte 1060 est une moins-value (6940 Charges des titres) ou une plus-value (6952 Produits " +
              "des titres). La moins-value doit toujours être comptabilisée ; la plus-value peut ne pas l'être (réserve latente).",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Solde de 1060 : 8’500.00, inventaire au cours de clôture : 8’000.00', lignes: s('6940', '1060', 500) },
              { cas: 'Solde de 1060 : 8’500.00, inventaire au cours de clôture : 8’800.00', lignes: s('1060', '6952', 300) },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'immeubles',
    titre: 'Immeubles',
    niveau: 'MP',
    resume: "Immeuble de l'entreprise aussi habité par le propriétaire : charges et produits d'immeubles, loyers internes, dette hypothécaire.",
    sections: [
      {
        titre: 'Trois situations',
        blocs: [
          {
            type: 'liste',
            items: [
              "Immeuble commercial : il sert seulement à l'activité. Ses charges sont des charges d'exploitation ordinaires (classes 5 et 6).",
              "Immeuble d'une raison individuelle aussi utilisé à des fins privées, l'usage commercial restant prépondérant : " +
                "ses charges et ses produits ont leurs propres comptes, 7510 Charges d'immeubles et 7500 Produits d'immeubles (activité annexe).",
              "Immeuble entièrement loué à des tiers : son résultat est hors exploitation (classe 8).",
            ],
          },
          {
            type: 'p',
            texte:
              "La suite de ce chapitre traite la deuxième situation. Le solde des deux comptes d'immeubles montre ce que " +
              "l'immeuble rapporte ou coûte à l'entreprise.",
          },
        ],
      },
      {
        titre: "Charges d'immeubles",
        blocs: [
          {
            type: 'p',
            texte:
              "Entretien et réparations, chauffage, électricité des parties communes, assurance du bâtiment, impôt foncier, " +
              "intérêts hypothécaires et amortissement de l'immeuble vont au débit de 7510. Une dépense qui augmente " +
              "durablement la valeur de l'immeuble (agrandissement, installation nouvelle) n'est pas une charge : elle est " +
              "portée au compte 1600 Immeubles.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: 'Facture du ramonage et de l’entretien de la chaudière, 680.00', lignes: s('7510', '2010', 680) },
              { cas: "Amortissement indirect de 1 % sur une valeur d'acquisition de 600'000.00", lignes: s('7510', '1609', 6000) },
              { cas: "Pose d'un ascenseur qui augmente la valeur du bâtiment, 45'000.00", lignes: s('1600', '2010', 45000) },
            ],
          },
        ],
      },
      {
        titre: 'Loyers internes',
        blocs: [
          {
            type: 'p',
            texte:
              "Pour connaître le vrai résultat de l'immeuble, on comptabilise à la clôture deux loyers qui ne donnent lieu à " +
              "aucun paiement : le loyer des locaux utilisés par l'entreprise elle-même, qui est une charge d'exploitation, et " +
              "la valeur locative du logement occupé par le propriétaire, qui est un prélèvement privé. Les loyers de " +
              "locataires tiers sont aussi des produits d'immeubles.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Loyer annuel de l'atelier utilisé par l'entreprise, 24'000.00", lignes: s('6000', '7500', 24000) },
              { cas: "Valeur locative de l'appartement du propriétaire, 18'000.00", lignes: s('2850', '7500', 18000) },
            ],
          },
          {
            type: 'retenir',
            texte:
              "Le loyer interne de l'entreprise ne change pas le bénéfice : il déplace une charge de l'immeuble vers " +
              "l'exploitation. La valeur locative du propriétaire, elle, augmente le bénéfice et diminue le compte Privé.",
          },
        ],
      },
      {
        titre: 'Dette hypothécaire et annuité',
        blocs: [
          {
            type: 'p',
            texte:
              "L'annuité payée à la banque comprend l'intérêt hypothécaire, qui est une charge, et le remboursement d'une " +
              "partie de la dette (amortissement financier), qui diminue le compte 2401 Dettes hypothécaires. Avec une " +
              "annuité dégressive, le remboursement est constant et l'intérêt diminue chaque année ; avec une annuité " +
              "constante, le total payé reste le même et la part de remboursement augmente.",
          },
          {
            type: 'ecritures',
            exemples: [
              {
                cas: "Annuité sur une dette de 300'000.00 : intérêt 2 % et remboursement de 5'000.00, débités par la banque",
                lignes: [D('7510', 6000), D('2401', 5000), C('1020', 11000)],
              },
              { cas: "Intérêts courus du 01.07 au 31.12 sur 295'000.00 à 2 %, à la clôture", lignes: s('7510', '2300', 2950) },
            ],
          },
          {
            type: 'retenir',
            texte:
              "Intérêt hypothécaire : 6900 pour un immeuble commercial, 7510 pour un immeuble à usage mixte, compte de " +
              'charges hors exploitation pour un immeuble locatif.',
          },
        ],
      },
      {
        titre: 'Immeuble locatif (hors exploitation)',
        blocs: [
          {
            type: 'p',
            texte:
              "Une entreprise peut posséder un immeuble entièrement loué à des tiers, sans rapport avec son activité. Ses " +
              "loyers et ses charges (entretien, chauffage, assurance, impôt foncier, intérêts hypothécaires, amortissement, " +
              "salaire du concierge) sont hors exploitation : comptes 8100 Produits hors exploitation et 8000 Charges hors " +
              "exploitation. Le résultat de l'immeuble n'influence ainsi ni la marge brute, ni l'EBIT.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Loyers des locataires encaissés par la banque, 9'600.00", lignes: s('1020', '8100', 9600) },
              {
                cas: "Annuité : intérêt hypothécaire 4'500.00 et remboursement 6'000.00, débités par la banque",
                lignes: [D('8000', 4500), D('2401', 6000), C('1020', 10500)],
              },
              { cas: "Amortissement indirect de l'immeuble locatif, 5'000.00", lignes: s('8000', '1609', 5000) },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'interets',
    titre: 'Intérêts, frais bancaires, escomptes et frais d\'achat',
    niveau: 'MP',
    resume: 'Charges et produits financiers ; déductions accordées et obtenues.',
    sections: [
      {
        titre: 'Intérêts et frais bancaires',
        blocs: [
          {
            type: 'p',
            texte:
              "Intérêt = capital × taux × durée. Les intérêts payés et les frais bancaires vont au compte 6900 Charges " +
              'financières ; les intérêts reçus au compte 6950 Produits financiers.',
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Intérêt annuel de 2 % sur un emprunt de 50'000.00, débité par la banque", lignes: s('6900', '1020', 1000) },
              { cas: 'Frais de tenue de compte, 60.00', lignes: s('6900', '1020', 60) },
            ],
          },
        ],
      },
      {
        titre: 'Escomptes et rabais',
        blocs: [
          {
            type: 'p',
            texte:
              "Un escompte (paiement rapide) ou un rabais accordé à un client diminue le chiffre d'affaires : il va au " +
              "compte 3209 Déductions accordées. Un escompte obtenu d'un fournisseur va au compte 4209 Déductions " +
              "obtenues. Avec la TVA au net, la TVA est corrigée dans la même proportion.",
          },
          {
            type: 'ecritures',
            exemples: [
              {
                cas: "Le client règle une facture de 10'810.00 (10'000.00 + TVA 8,1 %) en déduisant 2 % d'escompte",
                lignes: [D('1020', 10593.8), D('3209', 200), D('2200', 16.2), C('1100', 10810)],
              },
              {
                cas: "Paiement d'une facture fournisseur de 10'810.00 (TVA 8,1 % comprise) sous déduction de 2 % d'escompte",
                lignes: [D('2000', 10810), C('1020', 10593.8), C('4209', 200), C('1170', 16.2)],
              },
            ],
          },
        ],
      },
      {
        titre: "Frais d'achat",
        blocs: [
          {
            type: 'p',
            texte: "Les frais liés à l'achat de marchandises (transport, douane) vont au compte 4270 Frais d'achats.",
          },
          {
            type: 'ecritures',
            exemples: [{ cas: 'Transport payé par la banque, 200.00 + TVA 8,1 %', lignes: [D('4270', 200), D('1170', 16.2), C('1020', 216.2)] }],
          },
        ],
      },
    ],
  },
  {
    id: 'evaluation',
    titre: "Principes d'évaluation et réserves latentes",
    niveau: 'MP',
    resume: 'Comment les actifs et les dettes sont évalués, et pourquoi le bilan publié peut sous-estimer la valeur réelle.',
    bases: ['CO art. 960 à 960e (évaluation)'],
    sections: [
      {
        titre: "Les règles d'évaluation",
        blocs: [
          {
            type: 'p',
            texte:
              "Un actif est inscrit au bilan au plus à son coût d'acquisition ou de fabrication (CO art. 960a). Par " +
              "prudence, il ne doit pas être surévalué : s'il perd de la valeur, on l'amortit ou on corrige sa valeur. " +
              'Les dettes sont inscrites à leur valeur nominale. Une perte probable due à un événement passé est couverte par une provision (CO art. 960e).',
          },
          {
            type: 'p',
            texte:
              "Les titres cotés en bourse font exception : ils peuvent être évalués au cours du jour du bilan (CO art. 960b).",
          },
        ],
      },
      {
        titre: 'Les réserves latentes',
        blocs: [
          {
            type: 'p',
            texte:
              "Une réserve latente (ou cachée) est la différence entre la valeur réelle d'un poste et sa valeur au bilan, " +
              "quand le bilan est volontairement prudent : un actif sous-évalué (stock, machine amortie plus que nécessaire) " +
              "ou une dette surévaluée (provision trop élevée). Elle n'apparaît pas dans les comptes publiés, d'où son nom.",
          },
          {
            type: 'liste',
            items: [
              'Constituer une réserve latente diminue le bénéfice publié (amortissement ou provision plus élevés).',
              'Dissoudre une réserve latente augmente le bénéfice publié, sans que l’entreprise ait réellement gagné plus.',
              "Le droit suisse les admet, mais une dissolution importante doit être signalée dans l'annexe aux comptes.",
            ],
          },
          {
            type: 'retenir',
            texte:
              'Bénéfice réel = bénéfice comptable + variation des réserves latentes ; une dissolution est une variation ' +
              'négative.',
          },
        ],
      },
      {
        titre: 'Dissolution des réserves latentes',
        blocs: [
          {
            type: 'p',
            texte:
              "Dissoudre une réserve latente, c'est ramener un poste à sa valeur réelle. L'écriture inverse celle qui avait " +
              "créé la réserve : on crédite le compte de charge qui avait été débité. Le bénéfice comptable augmente d'autant, " +
              "alors que l'entreprise ne s'est pas enrichie : le bénéfice réel est alors inférieur au bénéfice publié.",
          },
          {
            type: 'ecritures',
            exemples: [
              { cas: "Ducroire de 6'000.00 ramené au risque réel de 2'000.00", lignes: s('1109', '3805', 4000) },
              { cas: "Reprise d'un amortissement excessif sur les machines, 5'000.00", lignes: s('1509', '6800', 5000) },
              { cas: "Provision pour réparations devenue trop élevée, réduite de 3'000.00", lignes: s('2600', '6100', 3000) },
              { cas: "Stock porté de 40'000.00 à sa valeur réelle de 52'000.00", lignes: s('1200', '4280', 12000) },
            ],
          },
        ],
      },
      {
        titre: "L'apurement",
        blocs: [
          {
            type: 'p',
            texte:
              "Pour analyser une entreprise, on « apure » ses comptes : on remplace les valeurs comptables prudentes par des " +
              "valeurs proches de la réalité (bilan interne). Les ratios calculés sur le bilan interne donnent une image " +
              'plus fidèle que ceux calculés sur le bilan publié (bilan externe).',
          },
        ],
      },
    ],
  },
  {
    id: 'resultat-degres',
    titre: 'Compte de résultat à plusieurs degrés',
    niveau: 'MP',
    resume: "Présenter le compte de résultat en étapes successives, de la marge brute au résultat de l'exercice.",
    sections: [
      {
        titre: 'Les degrés selon le plan comptable PME',
        blocs: [
          {
            type: 'p',
            texte:
              "Le compte de résultat en liste soustrait les charges par étapes. Chaque degré répond à une question : " +
              "l'entreprise vend-elle assez cher ? son exploitation est-elle rentable avant les choix de financement ? que " +
              "rapportent ses activités annexes et hors exploitation ?",
          },
          {
            type: 'tableau',
            entetes: ['Degré', 'Calcul'],
            lignes: [
              ['Marge brute', "Chiffre d'affaires (classe 3) − charges de marchandises (classe 4)"],
              ['EBITDA', 'Marge brute − charges de personnel (5) − autres charges d’exploitation (60 à 67)'],
              ['EBIT (résultat d’exploitation)', 'EBITDA − amortissements (68)'],
              ["Résultat net d'exploitation", 'EBIT − charges financières + produits financiers (69)'],
              ['EBT (résultat avant impôts)', '± activités annexes (7) ± hors exploitation (80, 81) ± exceptionnels (85)'],
              ["Résultat de l'exercice", 'EBT − impôts (89)'],
            ],
          },
          {
            type: 'retenir',
            texte:
              "EBITDA : résultat avant intérêts, impôts et amortissements. EBIT : résultat avant intérêts et impôts. EBT : " +
              "résultat avant impôts. L'EBIT permet de comparer des entreprises sans tenir compte de leur financement.",
          },
          {
            type: 'p',
            texte:
              "Ne confondez pas deux noms voisins : le résultat d'exploitation (EBIT) est calculé avant les charges et les " +
              "produits financiers ; le résultat net d'exploitation, après.",
          },
        ],
      },
    ],
  },
  {
    id: 'flux',
    titre: 'Tableau des flux de trésorerie',
    niveau: 'MP',
    resume: 'Expliquer la variation des liquidités par trois flux : exploitation, investissement et financement.',
    bases: ['CO art. 961b (tableau des flux de trésorerie des grandes entreprises)'],
    sections: [
      {
        titre: 'Trois secteurs',
        blocs: [
          {
            type: 'p',
            texte:
              "Le bénéfice n'est pas de l'argent en caisse. Le tableau des flux de trésorerie montre d'où viennent et où " +
              "vont les liquidités (caisse, poste, banque). Les encaissements sont positifs, les décaissements négatifs.",
          },
          {
            type: 'liste',
            items: [
              "Exploitation : l'argent produit par l'activité ; positif, on parle de cash-flow, négatif de cash drain.",
              'Investissement : achats d’immobilisations (sorties) et ventes d’immobilisations (entrées).',
              'Financement : emprunts reçus ou remboursés, augmentations de capital, dividendes versés.',
            ],
          },
          {
            type: 'retenir',
            texte: 'Flux d’exploitation + flux d’investissement + flux de financement = variation des liquidités.',
          },
        ],
      },
      {
        titre: 'Cash-flow par la méthode indirecte',
        blocs: [
          {
            type: 'p',
            texte:
              "On part du bénéfice et on corrige ce qui n'a pas d'effet sur les liquidités : on rajoute les amortissements " +
              "et l'augmentation des provisions (charges sans sortie d'argent). On tient compte ensuite des variations du " +
              "fonds de roulement : une augmentation des créances, des stocks ou des actifs transitoires immobilise de " +
              "l'argent (on la soustrait) ; une augmentation des dettes fournisseurs ou des passifs transitoires en libère (on l'ajoute).",
          },
          {
            type: 'tableau',
            entetes: ['Élément', 'Montant'],
            lignes: [
              ['Bénéfice', "40'000.00"],
              ['+ Amortissements', "12'000.00"],
              ['+ Augmentation des provisions', "3'000.00"],
              ['− Augmentation des créances clients', "−8'000.00"],
              ['+ Augmentation des dettes fournisseurs', "5'000.00"],
              ['= Cash-flow d’exploitation', "52'000.00"],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'seuil',
    titre: 'Seuil de rentabilité',
    niveau: 'MP',
    resume: 'Combien faut-il vendre pour couvrir toutes les charges ? Marge contributive et point mort.',
    sections: [
      {
        titre: 'Charges fixes, charges variables et marge contributive',
        blocs: [
          {
            type: 'p',
            texte:
              "Les charges variables évoluent avec la quantité vendue (marchandises, emballages, commissions) ; les charges " +
              "fixes restent les mêmes quelle que soit la quantité (loyer, salaires fixes, assurances, amortissements). Chaque " +
              "unité vendue rapporte une marge contributive qui sert d'abord à couvrir les charges fixes.",
          },
          {
            type: 'tableau',
            entetes: ['Grandeur', 'Calcul'],
            lignes: [
              ['Marge contributive par unité', 'Prix de vente − coût variable par unité'],
              ['Taux de marge contributive', 'Marge contributive ÷ prix de vente × 100'],
              ['Seuil de rentabilité en quantité', 'Charges fixes ÷ marge contributive par unité'],
              ["Seuil de rentabilité en chiffre d'affaires", 'Charges fixes ÷ taux de marge contributive'],
              ['Résultat pour une quantité', 'Quantité × marge contributive par unité − charges fixes'],
            ],
          },
          {
            type: 'retenir',
            texte:
              "Exemple : prix 80.00, coût variable 50.00, charges fixes 60'000.00. Marge contributive 30.00 (37,5 %) ; " +
              "seuil 2'000 unités, soit 160'000.00 de chiffre d'affaires. Au-delà, chaque unité vendue augmente le bénéfice de 30.00.",
          },
        ],
      },
    ],
  },
  {
    id: 'analyse',
    titre: 'Analyse du bilan et du compte de résultat',
    niveau: 'MP',
    resume: 'Les ratios du cours, pour juger la liquidité, le financement et la rentabilité.',
    sections: [
      {
        titre: 'Les ratios',
        blocs: [
          {
            type: 'p',
            texte:
              "Les ratios comparent deux grandeurs du bilan ou du compte de résultat. Ils s'expriment en pour cent et " +
              "prennent leur sens en les comparant d'une année à l'autre ou avec d'autres entreprises de la branche.",
          },
          { type: 'tableau', entetes: ['Ratio', 'Formule'], lignes: RATIOS.map((r) => [r.libelle, r.formule]) },
          {
            type: 'p',
            texte:
              "Degré d'autofinancement : dans une société, le bénéfice de l'exercice est compris dans le numérateur " +
              "(il rejoint le bénéfice reporté) ; dans une raison individuelle, il ne l'est pas (il est viré au capital).",
          },
        ],
      },
      {
        titre: 'Le compte de résultat à plusieurs degrés',
        blocs: [
          {
            type: 'p',
            texte:
              "Pour l'analyse, on présente le compte de résultat en cascade : chaque degré retire une catégorie de charges. " +
              "La marge brute, l'EBITDA, l'EBIT et le résultat de l'exercice sont expliqués au chapitre Compte de résultat à " +
              'plusieurs degrés.',
          },
        ],
      },
      {
        titre: 'Fonds de roulement',
        blocs: [
          {
            type: 'p',
            texte:
              "Le fonds de roulement est la part des actifs circulants financée par des capitaux à long terme : actifs " +
              "circulants − capitaux étrangers à court terme (ou, ce qui revient au même, capitaux permanents − actifs " +
              'immobilisés). Positif, il signifie que les dettes à court terme sont couvertes par des actifs qui se ' +
              'transformeront rapidement en argent.',
          },
        ],
      },
      {
        titre: "L'effet de levier",
        blocs: [
          {
            type: 'p',
            texte:
              "S'endetter peut augmenter la rentabilité des fonds propres : tant que l'argent emprunté rapporte plus " +
              "(rentabilité des capitaux investis) qu'il ne coûte (taux d'intérêt), le surplus revient aux propriétaires. " +
              "Mais l'effet joue aussi à l'envers : si la rentabilité tombe sous le taux d'intérêt, l'endettement fait " +
              'baisser la rentabilité des fonds propres. Plus le degré d’endettement est élevé, plus le risque est grand.',
          },
        ],
      },
      {
        titre: 'Le modèle DuPont',
        blocs: [
          {
            type: 'p',
            texte:
              "Le modèle DuPont décompose la rentabilité des capitaux investis (ROI) en deux facteurs : la marge " +
              "(EBIT / chiffre d'affaires) et la rotation des capitaux (chiffre d'affaires / actif). Une entreprise peut " +
              "être rentable avec une petite marge si elle vend beaucoup par rapport à ses capitaux, ou avec une rotation " +
              'lente si sa marge est élevée.',
          },
          { type: 'retenir', texte: "ROI = marge × rotation = (EBIT / chiffre d'affaires) × (chiffre d'affaires / actif)." },
        ],
      },
      {
        titre: 'Le cash-flow',
        blocs: [
          {
            type: 'p',
            texte:
              "Le cash-flow mesure l'argent dégagé par l'exploitation. Certaines charges ne provoquent aucune sortie " +
              "d'argent (amortissements, constitution de provisions) : on les ajoute donc au bénéfice. Version simplifiée, sans les " +
              'variations de créances, de stocks et de dettes : cash-flow = bénéfice net + amortissements + constitution de ' +
              'provisions − dissolution de provisions. Le calcul complet est au chapitre Tableau des flux de trésorerie.',
          },
          {
            type: 'p',
            texte:
              "Le cash-flow sert à financer les investissements, à rembourser les dettes et à verser les dividendes sans " +
              "recourir à de nouveaux capitaux (autofinancement).",
          },
        ],
      },
    ],
  },
];

/** Chapitres visibles pour un niveau donné (CFC1 ⊂ CFC2 ⊂ MP). */
/**
 * Chapitres affichés : les chapitres validés, enrichis année par année (modèle du 24.11.2026). Les chapitres enrichis
 * gardent toutes les sections validées. Validés par l'enseignant le 24.11.2026 : plus aucun ne porte `aRelire`
 * (le champ reste disponible pour un futur chapitre en relecture).
 */
export const CHAPITRES: Chapitre[] = enrichirMp(enrichirCfc2(enrichirCfc1(CHAPITRES_VALIDES)));

export function chapitresDuNiveau(niveau: Niveau): Chapitre[] {
  const ordre: Niveau[] = ['CFC1', 'CFC2', 'MP'];
  return CHAPITRES.filter((c) => ordre.indexOf(c.niveau) <= ordre.indexOf(niveau));
}

export { chapitrePourComptes, parcoursChapitre, CHAPITRES_PLUS_LOIN, ETIQUETTES_SECTIONS } from './theorie-index';
