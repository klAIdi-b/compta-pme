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
