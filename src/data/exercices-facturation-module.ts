// Module Facturation (maquette facturation-module.html validée le 30.11.2026), étape 1 : documents de vente.
// Premier exercice, transformé d'après le manuel CREME, vol. 3, ch. 25, exercice ec8c54 (facture d'après un bon de
// commande et un bulletin de livraison, frais de transport donnés TVA comprise) : mêmes opérations, entreprise, noms,
// articles et montants changés. Une seconde facture ajoute un rabais et un escompte. Entreprise et IBAN fictifs
// (IBAN des exemples des directives suisses de la QR-facture). Fiche seule : pas d'écriture au journal.
import type { Exercice } from '../engine/exercice';
import type { ModuleFacturation } from '../engine/documents-vente';

const f = (francs: number) => Math.round(francs * 100);

const PARAMETRES: Exercice['parametres'] = {
  libellesT: 'San/Spb',
  modificationDirecte: false,
  modeBouclement: 'compteDeResultat',
  comptesAjoutes: [],
  comptesMasques: [],
  tvaMethode: 'net',
  ficheSalaire: false,
  calculatriceTva: false,
  corrigerBouclement: false,
};

const animalerie: ModuleFacturation = {
  calculsEleve: true,
  fichiers: {
    entreprise: {
      nom: 'Animalerie du Rhône', titulaire: 'Élodie Gerber', rue: 'Rue de Carouge', numero: '54', npa: '1205', localite: 'Genève',
      iban: 'CH52 0483 5012 3456 7100 0', numeroTva: 'CHE-123.456.789 TVA',
    },
    clients: [
      { code: 'C-014', nom: 'Pension canine des Bois', rue: 'Chemin des Bois', numero: '12', npa: '1255', localite: 'Veyrier' },
      { code: 'C-021', nom: 'Mme Inès Roulet', rue: 'Route de Chancy', numero: '88', npa: '1213', localite: 'Onex' },
      { code: 'C-033', nom: 'Toilettage Bichon & Cie', rue: 'Rue des Eaux-Vives', numero: '7', npa: '1207', localite: 'Genève' },
    ],
    articles: [
      { code: 'A-110', designation: 'Laisse en nylon', prix: f(18.4), tauxTva: 81 },
      { code: 'A-204', designation: 'Griffoir sur pied', prix: f(64.9), tauxTva: 81 },
      { code: 'A-315', designation: 'Panier en osier, grand', prix: f(89), tauxTva: 81 },
      { code: 'A-402', designation: 'Fontaine à eau', prix: f(44.5), tauxTva: 81 },
      { code: 'A-403', designation: 'Fontaine à eau, grande', prix: f(59), tauxTva: 81 },
      { code: 'A-501', designation: 'Arbre à chat, 140 cm', prix: f(159), tauxTva: 81 },
    ],
    conditions: [
      { code: '30N', libelle: '30 jours net', delaiNet: 30 },
      { code: '30-2-10', libelle: '30 jours net, 2 % à 10 jours', delaiNet: 30, escompte: { taux: 20, jours: 10 } },
    ],
  },
  documents: [
    {
      consigne:
        "Établissez la facture n° 4108 du 22.06.2026 pour la marchandise livrée, payable à 30 jours net. Les frais de " +
        'transport de 12.95 sont TVA comprise : inscrivez-les hors TVA, puis calculez la TVA sur le tout.',
      sources: [
        { type: 'commande', numero: 'Commande du 12.06.2026', date: '2026-06-12', lignes: [{ article: 'A-501', quantite: 1 }, { article: 'A-402', quantite: 2 }] },
        { type: 'livraison', numero: 'BL-211', date: '2026-06-15', lignes: [{ article: 'A-501', quantite: 1 }, { article: 'A-402', quantite: 2 }], remarque: 'Frais de transport : 12.95, TVA comprise.' },
      ],
      attendu: {
        numero: '4108', date: '2026-06-22', client: 'C-021', conditions: '30N', fraisPort: f(12.95), portTTC: true, dateLivraison: '2026-06-15', reference: 'BL-211',
        lignes: [{ article: 'A-501', quantite: 1 }, { article: 'A-402', quantite: 2 }],
      },
    },
    {
      consigne:
        "Établissez la facture n° 4109 du 26.06.2026 pour la marchandise livrée. La Pension canine des Bois reçoit 5 % de " +
        'rabais ; frais de port 12.50 hors TVA ; conditions : 30 jours net, 2 % d’escompte à 10 jours.',
      sources: [
        { type: 'commande', numero: 'Commande du 22.06.2026', date: '2026-06-22', lignes: [{ article: 'A-110', quantite: 3 }, { article: 'A-204', quantite: 2 }, { article: 'A-315', quantite: 2 }] },
        {
          type: 'livraison', numero: 'BL-214', date: '2026-06-26', lignes: [{ article: 'A-110', quantite: 3 }, { article: 'A-204', quantite: 2 }, { article: 'A-315', quantite: 1 }],
          remarque: 'Panier en osier, grand : un seul en stock, le second suivra (livraison partielle).',
        },
      ],
      attendu: {
        numero: '4109', date: '2026-06-26', client: 'C-014', conditions: '30-2-10', rabais: 50, fraisPort: f(12.5), dateLivraison: '2026-06-26', reference: 'BL-214',
        lignes: [{ article: 'A-110', quantite: 3 }, { article: 'A-204', quantite: 2 }, { article: 'A-315', quantite: 1 }],
      },
    },
  ],
};

export const facturationAnimalerie: Exercice = {
  id: 'facturation-cfc2-animalerie-du-rhone-factures',
  titre: 'Animalerie du Rhône — établir des factures',
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 2,
  parcours: 'cfc2',
  sujets: ['Facture', 'Bulletin de livraison', 'Frais de port', 'Rabais', 'Escompte', 'TVA'],
  raisonSociale: 'Animalerie du Rhône',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Dans la rubrique Facturation, établissez les deux factures d'après les bons de commande et les bulletins de " +
    'livraison : client, articles et quantités livrés, rabais, frais de port, conditions, puis les montants. Seule la ' +
    "marchandise livrée est facturée. Cet exercice n'a pas d'écritures à passer au journal.",
  situation:
    "Vous êtes en deuxième année d'apprentissage à l'Animalerie du Rhône, le magasin d'Élodie Gerber à la rue de Carouge. " +
    'Le magasin vend des accessoires pour animaux aux particuliers et aux professionnels (pensions, toilettage) et livre ' +
    'à domicile. Élodie vous confie la facturation des livraisons de juin.',
  operations: [],
  ouvertureActif: { '1000': f(1500), '1020': f(42000), '1100': f(6800), '1200': f(38000), '1510': f(25000) },
  ouverturePassif: { '2000': f(9300), '2800': f(104000) },
  mode: 'entrainement',
  parametres: { ...PARAMETRES, facturation: { module: animalerie, factures: [], paiements: [] } },
  corrige: [],
};

// ---------- Étape 2 : contrôle des débiteurs ----------
// Transformé d'après le manuel CREME, vol. 3, ch. 25, exercice ec8c57 (contrôle des paiements des clients au 30 juin,
// paiement au comptant avec escompte, paiement partiel, encaissement sans rapport avec une facture, rappels) :
// mêmes situations, noms et montants changés.
const fichiersDebiteurs = {
  ...animalerie.fichiers,
  clients: [
    ...animalerie.fichiers.clients,
    { code: 'C-040', nom: 'Refuge de la Pallanterie', rue: 'Chemin de la Pallanterie', numero: '4', npa: '1252', localite: 'Meinier' },
    { code: 'C-050', nom: 'Clinique vétérinaire du Lac', rue: 'Quai Gustave-Ador', numero: '30', npa: '1207', localite: 'Genève' },
  ],
  conditions: [
    ...animalerie.fichiers.conditions,
    { code: '20N', libelle: '20 jours net', delaiNet: 20 },
    { code: 'CPT5', libelle: 'Au comptant, 5 % d’escompte', delaiNet: 0, escompte: { taux: 50, jours: 0 } },
  ],
};

const debiteurs: ModuleFacturation = {
  calculsEleve: true,
  fichiers: fichiersDebiteurs,
  documents: [],
  debiteurs: {
    date: '2026-06-30',
    factures: [
      { numero: '4101', client: 'C-033', date: '2026-05-05', total: f(486.45), conditions: '30N' },
      { numero: '4102', client: 'C-040', date: '2026-05-12', total: f(1250), conditions: '30-2-10' },
      { numero: '4103', client: 'C-050', date: '2026-05-20', total: f(732.8), conditions: '30N', noteCredit: { numero: 'NC-12', montant: f(64.8) } },
      { numero: '4104', client: 'C-014', date: '2026-06-02', total: f(2042.6), conditions: '30N' },
      { numero: '4105', client: 'C-033', date: '2026-06-12', total: f(318.4), conditions: 'CPT5' },
      { numero: '4106', client: 'C-021', date: '2026-06-15', total: f(421.6), conditions: '20N' },
    ],
    credits: [
      { id: 'k1', date: '2026-06-05', donneur: 'Pension canine des Bois', montant: f(1200), facture: '4104' },
      { id: 'k2', date: '2026-06-08', donneur: 'Toilettage Bichon & Cie', montant: f(486.45), facture: '4101' },
      { id: 'k3', date: '2026-06-12', donneur: 'Toilettage Bichon & Cie', montant: f(302.5), source: 'caisse', facture: '4105' },
      { id: 'k4', date: '2026-06-19', donneur: 'Pension canine des Bois', montant: f(842.6), facture: '4104' },
      { id: 'k5', date: '2026-06-22', donneur: 'Refuge de la Pallanterie', montant: f(1225), facture: '4102' },
      { id: 'k6', date: '2026-06-24', donneur: 'É. Gerber, virement depuis son compte privé', montant: f(500), facture: 'aucune' },
      { id: 'k7', date: '2026-06-28', donneur: 'Mme Inès Roulet', montant: f(241.6), facture: '4106' },
    ],
    rappels: ['4103'],
    fraisRappel: f(20),
    delaiRappel: 10,
  },
};

export const debiteursAnimalerie: Exercice = {
  ...facturationAnimalerie,
  id: 'facturation-cfc2-animalerie-du-rhone-debiteurs',
  titre: 'Animalerie du Rhône — contrôle des débiteurs et rappels',
  sujets: ['Contrôle des paiements', 'Escompte', 'Paiement partiel', 'Rappel'],
  introduction:
    "Dans la rubrique Facturation, rattachez chaque encaissement de juin à la facture qu'il paie, " +
    "indiquez la situation de chaque facture et ce qu'il reste à encaisser au 30.06.2026, puis établissez les rappels " +
    "nécessaires (frais de rappel 20.00 TVA comprise, nouveau délai de 10 jours). Cet exercice n'a pas d'écritures à " +
    'passer au journal.',
  situation:
    "Vous êtes en deuxième année d'apprentissage à l'Animalerie du Rhône. Nous sommes le 30 juin 2026 et le suivi des " +
    "clients a pris du retard : Élodie Gerber vous demande de contrôler les encaissements du mois et de relancer les " +
    'clients en retard.',
  parametres: { ...facturationAnimalerie.parametres, facturation: { module: debiteurs, factures: [], paiements: [] } },
};

// ---------- Étape 3 : factures des fournisseurs ----------
// Transformé d'après le manuel CREME, vol. 3, ch. 25, exercice ec8c58 (trois factures d'un grossiste : facture
// conforme, livraison en partie défectueuse, retour compensé par une note de crédit ; escompte compté dès la livraison
// ou dès la note de crédit ; factures ouvertes au 31.12) : mêmes situations, noms, articles et montants changés.
const fournisseurs: ModuleFacturation = {
  calculsEleve: true,
  fichiers: animalerie.fichiers,
  documents: [],
  creanciers: {
    date: '2026-12-31',
    fournisseurs: [
      { code: 'F-07', nom: 'Ticino Pet Grossisti SA', rue: 'Via Cantonale', numero: '12', npa: '6900', localite: 'Lugano', iban: 'CH58 0079 1123 0008 8901 2' },
    ],
    factures: [
      {
        numero: 'TP-8811', fournisseur: 'F-07', date: '2026-07-15', dateLivraison: '2026-07-17', tauxTva: 81, delaiNet: 90,
        escompte: { taux: 30, jours: 5, depart: 'livraison' }, paiement: '2026-09-08',
        lignes: [{ designation: 'Laisses assorties', commande: 120, livre: 120, facture: 120, prix: f(6) }],
        remarque: 'Réception du 17.07 : marchandise complète et en bon état.',
      },
      {
        numero: 'TP-8845', fournisseur: 'F-07', date: '2026-08-10', dateLivraison: '2026-08-12', tauxTva: 81, delaiNet: 90,
        escompte: { taux: 30, jours: 5, depart: 'livraison' }, paiement: '2026-08-14',
        lignes: [{ designation: 'Colliers réglables', commande: 60, livre: 56, facture: 60, prix: f(4.5) }],
        remarque: 'Réception du 12.08 : 4 colliers défectueux, renvoyés. Le fournisseur nous autorise par téléphone à déduire leur prix de la facture.',
      },
      {
        numero: 'TP-8870', fournisseur: 'F-07', date: '2026-08-25', dateLivraison: '2026-08-27', tauxTva: 81, delaiNet: 90,
        escompte: { taux: 40, jours: 5, depart: 'noteCredit' },
        noteCredit: { numero: 'NC-TP-120', date: '2026-09-03', montant: f(194.6) },
        lignes: [{ designation: 'Pulls pour chien', commande: 80, livre: 80, facture: 80, prix: f(12) }],
        remarque: '15 pulls retournés le 01.09 (tailles non conformes) ; note de crédit reçue le 03.09.',
      },
    ],
  },
};

export const fournisseursAnimalerie: Exercice = {
  ...facturationAnimalerie,
  id: 'facturation-cfc2-animalerie-du-rhone-fournisseurs',
  titre: 'Animalerie du Rhône — factures des fournisseurs',
  sujets: ['Contrôle des factures', 'Note de crédit', 'Escompte', 'Ordre de paiement', 'Factures ouvertes'],
  introduction:
    "Dans la rubrique Facturation, contrôlez chaque facture du grossiste avec la commande et la réception, calculez le " +
    "montant dû et le dernier jour de l'escompte, préparez les ordres de paiement, puis établissez la liste des factures " +
    "ouvertes au 31.12.2026. Cet exercice n'a pas d'écritures à passer au journal.",
  situation:
    "Vous êtes en deuxième année d'apprentissage à l'Animalerie du Rhône. Cet été, Élodie Gerber a acheté un lot " +
    "d'accessoires à prix réduits chez un grossiste tessinois. Elle vous confie le suivi de ses factures.",
  parametres: { ...facturationAnimalerie.parametres, facturation: { module: fournisseurs, factures: [], paiements: [] } },
};

// ---------- Étape 4 : articles et stock ----------
// Transformé d'après le manuel CREME, vol. 3, ch. 25, exercice ec8c56 (étape 3 : mouvements de stock et inventaire) :
// stock final d'après les livraisons, réceptions et retours, valeur au prix d'achat, articles à recommander.
const prixAchat: Record<string, [number, number, number]> = {
  // code : [prix d'achat HT, stock au 01.07, minimum]
  'A-110': [9.2, 40, 10], 'A-204': [34, 8, 4], 'A-315': [48, 5, 4], 'A-402': [22, 12, 5], 'A-501': [82, 3, 2],
};
const fichiersStock = {
  ...animalerie.fichiers,
  articles: animalerie.fichiers.articles.map((a) => {
    const p = prixAchat[a.code];
    return p ? { ...a, prixAchat: f(p[0]), stock: p[1], minimum: p[2] } : a;
  }),
};
const stock: ModuleFacturation = {
  calculsEleve: true,
  fichiers: fichiersStock,
  documents: [],
  stock: {
    date: '2026-07-31',
    mouvements: [
      { date: '2026-07-02', article: 'A-110', quantite: -6, libelle: 'Livraison BL-220, Pension canine des Bois' },
      { date: '2026-07-02', article: 'A-204', quantite: -2, libelle: 'Livraison BL-220, Pension canine des Bois' },
      { date: '2026-07-06', article: 'A-315', quantite: 4, libelle: 'Réception, Ticino Pet Grossisti SA' },
      { date: '2026-07-09', article: 'A-501', quantite: -1, libelle: 'Livraison BL-224, Mme Inès Roulet' },
      { date: '2026-07-09', article: 'A-402', quantite: -2, libelle: 'Livraison BL-224, Mme Inès Roulet' },
      { date: '2026-07-14', article: 'A-110', quantite: 1, libelle: 'Retour d’un client, Toilettage Bichon & Cie' },
      { date: '2026-07-20', article: 'A-315', quantite: -6, libelle: 'Livraison BL-229, Clinique vétérinaire du Lac' },
      { date: '2026-07-20', article: 'A-402', quantite: -6, libelle: 'Livraison BL-229, Clinique vétérinaire du Lac' },
      { date: '2026-07-27', article: 'A-110', quantite: 20, libelle: 'Réception, Ticino Pet Grossisti SA' },
    ],
  },
};

export const stockAnimalerie: Exercice = {
  ...facturationAnimalerie,
  id: 'facturation-cfc2-animalerie-du-rhone-stock',
  titre: 'Animalerie du Rhône — mouvements et état du stock',
  sujets: ['Stock', 'Mouvements de stock', 'Inventaire', 'Valeur du stock'],
  introduction:
    "Dans la rubrique Facturation, établissez l'état du stock au 31.07.2026 d'après le stock du 1er juillet et les " +
    "mouvements du mois : stock final de chaque article, valeur au prix d'achat, articles à recommander (stock sous le " +
    "minimum) et valeur totale. Cet exercice n'a pas d'écritures à passer au journal.",
  situation:
    "Vous êtes en deuxième année d'apprentissage à l'Animalerie du Rhône. Avant l'inventaire physique de fin juillet, " +
    'Élodie Gerber vous demande de contrôler le stock d’après les mouvements enregistrés : livraisons aux clients, ' +
    'réceptions du grossiste et retours. Elle veut aussi savoir quels articles recommander.',
  parametres: { ...facturationAnimalerie.parametres, facturation: { module: stock, factures: [], paiements: [] } },
};

// ---------- Étape 5 : situation complète ----------
// Transformé d'après le manuel CREME, vol. 3, ch. 25, exercice ec8c60 (situation finale « Canigros » : trier les
// pièces du jour, facturer d'après une liste de prix TVA comprise, établir une note de crédit, rapprocher les
// encaissements, relancer, contrôler et payer une facture de fournisseur) : mêmes tâches, noms et montants changés.
const fichiersSituation = {
  ...fichiersDebiteurs,
  articles: [
    // Liste de prix 2026, TVA 8,1 % comprise.
    { code: 'A-110', designation: 'Laisse en nylon', prix: f(19.9), tauxTva: 81 },
    { code: 'A-204', designation: 'Griffoir sur pied', prix: f(70.15), tauxTva: 81 },
    { code: 'A-403', designation: 'Fontaine à eau, grande', prix: f(63.8), tauxTva: 81 },
  ],
};

const situation: ModuleFacturation = {
  calculsEleve: true,
  fichiers: fichiersSituation,
  pieces: [
    { numero: '1', libelle: 'Bon de commande de la Pension canine des Bois', texte: 'Commande du 14.09 : 3 griffoirs sur pied et 2 fontaines à eau grandes, à livrer demain matin.', action: 'facturer', urgente: true },
    { numero: '2', libelle: 'E-mail de Toilettage Bichon & Cie', texte: 'Deux laisses livrées avec la facture 4115 sont défectueuses. Nous vous les renvoyons et vous demandons un avoir.', action: 'note-credit' },
    { numero: '3', libelle: 'Avis de crédit de la banque (août et septembre)', action: 'rapprocher' },
    { numero: '4', libelle: 'Liste des factures clients ouvertes', action: 'rappel' },
    { numero: '5', libelle: 'Facture TP-9020 de Ticino Pet Grossisti SA et bulletin de livraison', texte: 'Facture du 08.09, marchandise reçue le 10.09 ; 2 % d’escompte à 10 jours dès la livraison.', action: 'controler-payer', urgente: true },
    { numero: '6', libelle: 'Liste de prix 2026, TVA comprise', action: 'information' },
  ],
  documents: [
    {
      consigne: 'Établissez la facture n° 4120 du 15.09.2026 pour la Pension canine des Bois. Les prix de la liste sont TVA 8,1 % comprise ; conditions : 30 jours net, 2 % à 10 jours.',
      sources: [
        { type: 'commande', numero: 'Commande du 14.09.2026', date: '2026-09-14', lignes: [{ article: 'A-204', quantite: 3 }, { article: 'A-403', quantite: 2 }] },
        { type: 'livraison', numero: 'BL-240', date: '2026-09-15', lignes: [{ article: 'A-204', quantite: 3 }, { article: 'A-403', quantite: 2 }] },
      ],
      attendu: { numero: '4120', date: '2026-09-15', client: 'C-014', conditions: '30-2-10', prixTTC: true, lignes: [{ article: 'A-204', quantite: 3 }, { article: 'A-403', quantite: 2 }] },
    },
    {
      consigne: 'Établissez la note de crédit n° 4121 du 15.09.2026 pour les deux laisses défectueuses renvoyées par Toilettage Bichon & Cie (facture 4115), au prix de la liste, TVA comprise.',
      sources: [{ type: 'livraison', numero: 'Retour du 14.09.2026', date: '2026-09-14', lignes: [{ article: 'A-110', quantite: 2 }], remarque: 'Marchandise renvoyée par le client.' }],
      attendu: { type: 'note-credit', numero: '4121', date: '2026-09-15', client: 'C-033', conditions: '30N', prixTTC: true, lignes: [{ article: 'A-110', quantite: 2 }] },
    },
  ],
  debiteurs: {
    date: '2026-09-15',
    factures: [
      { numero: '4110', client: 'C-040', date: '2026-08-01', total: f(640), conditions: '30N' },
      { numero: '4112', client: 'C-050', date: '2026-08-20', total: f(1158.3), conditions: '30-2-10' },
      { numero: '4114', client: 'C-021', date: '2026-09-02', total: f(259.2), conditions: '30N' },
      // La note de crédit 4121 que l'élève établit ce jour (2 laisses renvoyées) est imputée sur la facture 4115.
      { numero: '4115', client: 'C-033', date: '2026-09-05', total: f(302.4), conditions: '30N', noteCredit: { numero: '4121', montant: f(39.8) } },
    ],
    credits: [
      { id: 'k1', date: '2026-08-28', donneur: 'Clinique vétérinaire du Lac', montant: f(1135.15), facture: '4112' },
      { id: 'k2', date: '2026-09-10', donneur: 'Mme Inès Roulet', montant: f(259.2), facture: '4114' },
      { id: 'k3', date: '2026-09-12', donneur: 'Administration fédérale des contributions, remboursement', montant: f(312), facture: 'aucune' },
    ],
    rappels: ['4110'],
    fraisRappel: f(20),
    delaiRappel: 10,
  },
  creanciers: {
    date: '2026-09-15',
    fournisseurs: [{ code: 'F-07', nom: 'Ticino Pet Grossisti SA', rue: 'Via Cantonale', numero: '12', npa: '6900', localite: 'Lugano', iban: 'CH58 0079 1123 0008 8901 2' }],
    factures: [
      {
        numero: 'TP-9020', fournisseur: 'F-07', date: '2026-09-08', dateLivraison: '2026-09-10', tauxTva: 81, delaiNet: 30,
        escompte: { taux: 20, jours: 10, depart: 'livraison' }, paiement: '2026-09-15',
        lignes: [{ designation: 'Fontaines à eau, grandes', commande: 30, livre: 28, facture: 30, prix: f(30) }],
        remarque: 'Réception du 10.09 : 28 fontaines reçues, 2 manquent encore. Le fournisseur confirme par e-mail : ne payez que les fontaines reçues, les 2 autres seront facturées à la livraison.',
      },
    ],
  },
};

export const situationAnimalerie: Exercice = {
  ...facturationAnimalerie,
  id: 'facturation-cfc2-animalerie-du-rhone-situation',
  titre: 'Animalerie du Rhône — situation complète du 15 septembre',
  difficulte: 4,
  sujets: ['Pièces à traiter', 'Facture', 'Note de crédit', 'Contrôle des débiteurs', 'Rappel', 'Facture fournisseur', 'Ordre de paiement'],
  introduction:
    "Dans la rubrique Facturation, commencez par « Pièces à traiter » : décidez ce qu'il faut faire de chaque pièce et " +
    'dans quel ordre. Traitez-les ensuite dans les autres onglets : facture et note de crédit, contrôle des débiteurs et ' +
    "rappel (frais 20.00 TVA comprise, délai 10 jours), facture du fournisseur et ordre de paiement. Cet exercice n'a " +
    "pas d'écritures à passer au journal.",
  situation:
    "Vous êtes en deuxième année d'apprentissage à l'Animalerie du Rhône. Élodie Gerber est absente depuis une semaine " +
    "et le courrier s'est accumulé. Ce lundi 15 septembre au matin, elle vous confie le tri et le traitement des pièces : " +
    'clients, banque et fournisseur.',
  parametres: { ...facturationAnimalerie.parametres, facturation: { module: situation, factures: [], paiements: [] } },
};
