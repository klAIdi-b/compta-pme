// Exercices « Comme en entreprise » (demande de l'enseignant du 01.12.2026) : la comptabilité telle qu'on la fait au
// bureau, à partir des pièces et avec un contrôle final. Entreprises genevoises fictives. Ces exercices n'apparaissent
// que dans la rubrique « Comme en entreprise » (`entreprise: true`) ; les exercices existants ne changent pas.
import type { Exercice } from '../engine/exercice';
import type { LigneEcriture } from '../engine/dossier';
import { avisBancaire, facture, noteCredit, noteInterne, quittance, ticket, type PieceComptable } from '../engine/pieces';
import type { MotifTri } from '../engine/tri';
import { BANQUE, texteDePiece } from './dossiers/outils';

const f = (francs: number) => Math.round(francs * 100);
const s = (debit: string, credit: string, francs: number) => [{ debit, credit, montant: f(francs) }];
const montants = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, f(v)]));

const parametresBase = {
  libellesT: 'San/Spb' as const,
  modificationDirecte: false,
  modeBouclement: 'compteDeResultat' as const,
  comptesAjoutes: [] as string[],
  comptesMasques: [] as string[],
};

// ───────────────────────── Le relevé bancaire du mois (1ère CFC) ─────────────────────────

export const releveVeloGillieron: Exercice = {
  id: 'entreprise-cfc1-velo-gillieron-releve-bancaire',
  titre: 'Atelier Vélo Gilliéron — le relevé bancaire de mars',
  entreprise: true,
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Relevé bancaire', 'Factures ouvertes', 'Dépense privée', 'Rapprochement bancaire'],
  raisonSociale: 'Atelier Vélo Gilliéron',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Comptabilisez chaque ligne du relevé de mars, dans l'ordre, en indiquant le numéro de la ligne comme numéro de " +
    "pièce. Attention : la banque écrit de son point de vue. « Débit » sur le relevé = argent sorti de votre compte ; " +
    "« Crédit » = argent reçu. Pour chaque paiement, demandez-vous s'il règle une facture déjà comptabilisée (voir les " +
    "factures ouvertes dans la situation). À la fin, contrôlez dans la balance que votre compte Banque montre le solde " +
    "du relevé au 31.03 : 13'175.00, puis notez quelles factures de clients restent ouvertes. Le salaire se comptabilise " +
    "en entier en Salaires (les retenues sociales sont vues en 2ème CFC). Le bouclement n'est pas demandé ; la TVA est " +
    "laissée de côté.",
  situation:
    "Luca Gilliéron tient l'Atelier Vélo Gilliéron à Plainpalais : il vend des vélos et des accessoires, et répare les " +
    "vélos de ses clients avec un mécanicien. Comme dans la plupart des petites entreprises, presque tout passe par le " +
    "compte bancaire : les clients paient par virement ou par TWINT, les fournisseurs et le loyer par e-banking.\n\n" +
    "Le 1er avril, la banque met en ligne le relevé de mars, qui part d'un solde de 18'400.00 au 28.02. Le bilan " +
    "d'ouverture de l'exercice présente les soldes au 28 février. À cette date, deux factures de clients étaient encore " +
    "ouvertes : Commune d'Onex, facture 2026-021, 3'550.00 ; Club cycliste de Lancy, facture 2026-018, 2'800.00. Deux " +
    "factures étaient à payer : Velosport SA (vélos destinés à la vente), facture VS-8812, 9'700.00 ; Énergie Léman " +
    "Services (électricité de l'atelier), 640.00.\n\n" +
    "M. Gilliéron utilise parfois la carte de l'entreprise pour une dépense privée. Les ventes en espèces sont " +
    "enregistrées au fur et à mesure dans la caisse ; l'argent est ensuite versé à la banque au guichet.",
  operations: [
    { numero: '1', date: '2026-03-02', texte: "02.03 · Crédit · Virement de la Commune d'Onex, facture 2026-021 · 3'550.00" },
    { numero: '2', date: '2026-03-04', texte: "04.03 · Débit · Ordre e-banking à Velosport SA, facture VS-8812 · 9'700.00" },
    { numero: '3', date: '2026-03-05', texte: "05.03 · Débit · Ordre permanent à la Régie du Lac, loyer de mars de l'atelier · 2'100.00" },
    { numero: '4', date: '2026-03-09', texte: "09.03 · Crédit · Versement au guichet d'espèces prélevées dans la caisse · 900.00" },
    { numero: '5', date: '2026-03-12', texte: '12.03 · Débit · Achat par carte : Cabinet dentaire du Rond-Point, soins de M. Gilliéron · 380.00' },
    { numero: '6', date: '2026-03-16', texte: "16.03 · Crédit · Virement du Club cycliste de Lancy, facture 2026-018, paiement partiel · 1'500.00" },
    { numero: '7', date: '2026-03-20', texte: '20.03 · Débit · Ordre e-banking à Énergie Léman Services, facture de février · 640.00' },
    { numero: '8', date: '2026-03-25', texte: "25.03 · Débit · Salaire de mars, M. Rui Dias, mécanicien · 4'200.00" },
    { numero: '9', date: '2026-03-27', texte: "27.03 · Crédit · Total des crédits TWINT, ventes au magasin du 01.03 au 27.03 · 5'860.00" },
    { numero: '10', date: '2026-03-31', texte: '31.03 · Débit · Frais de tenue de compte, mars · 15.00' },
  ],
  ouvertureActif: montants({ '1000': 1200, '1020': 18400, '1100': 6350, '1200': 24000, '1510': 12000 }),
  ouverturePassif: montants({ '2000': 9700, '2010': 640, '2800': 51610 }),
  mode: 'entrainement',
  // 6900 Charges financières pour les frais bancaires (comptes admis en 1ère CFC à montant donné, 01.12.2026).
  parametres: { ...parametresBase, comptesAjoutes: ['6900'] },
  corrige: [
    { piece: '1', lignes: s('1020', '1100', 3550) },
    { piece: '2', lignes: s('2000', '1020', 9700) },
    { piece: '3', lignes: s('6000', '1020', 2100) },
    { piece: '4', lignes: s('1020', '1000', 900) },
    { piece: '5', lignes: s('2850', '1020', 380) },
    { piece: '6', lignes: s('1020', '1100', 1500) },
    { piece: '7', lignes: s('2010', '1020', 640) },
    { piece: '8', lignes: s('5200', '1020', 4200) },
    { piece: '9', lignes: s('1020', '3200', 5860) },
    { piece: '10', lignes: s('6900', '1020', 15), variantes: [s('6500', '1020', 15)] },
  ],
};

// ───────────────────────── Le bilan à partir d'inventaires (1ère CFC) ─────────────────────────

/**
 * Bilan d'ouverture tiré des inventaires au 31.12.2025 : l'élève lit chaque document (comptage de caisse, relevés,
 * factures ouvertes, stock, immobilisations, prêt), trouve le montant de chaque compte, classe et calcule le capital.
 * Montants attendus : caisse 1'627.00, poste 3'210.60, banque 14'385.40, clients 4'415.50, stock 4'120.00, mobilier
 * 18'500.00, informatique 2'900.00, véhicule 14'000.00 ; fournisseurs 4'425.00, autres dettes 905.40, emprunt
 * 20'000.00 ; capital 37'828.10.
 */
export const inventairesPapeterieBonnet: Exercice = {
  id: 'entreprise-cfc1-papeterie-bonnet-inventaires',
  titre: "Papeterie Bonnet — le bilan à partir des inventaires",
  entreprise: true,
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Inventaire', 'Comptage de caisse', 'Factures ouvertes', 'Bilan', 'Capital (fortune nette)'],
  raisonSociale: 'Papeterie Bonnet',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Ouvrez la fiche « Bilan d'ouverture ». Les montants des comptes ne sont pas donnés : tirez-les des documents " +
    "d'inventaire au 31.12.2025 (additionnez ce qui doit l'être), classez chaque compte dans sa masse du bilan, puis " +
    "calculez les totaux et le capital. Pour un compte bancaire ou postal, le montant du bilan est le solde du relevé au " +
    "31.12. Il n'y a aucune écriture à passer ; la TVA est laissée de côté.",
  situation:
    "Claire Bonnet tient la Papeterie Bonnet à Carouge : fournitures scolaires et de bureau, cartouches d'encre, " +
    "agendas. Elle livre aussi les écoles et les bureaux du quartier avec sa camionnette.\n\n" +
    "Au soir du 31 décembre, elle a fait ce que fait chaque entreprise avant d'établir son bilan : elle a compté la " +
    "caisse, imprimé les relevés de la banque et de la poste, listé les factures que ses clients lui doivent et celles " +
    "qu'elle doit encore payer, compté le stock et repris la liste de ses biens durables. Elle vous remet ces documents " +
    "et vous demande d'établir son bilan d'ouverture au 1er janvier. La loi l'exige : chaque poste du bilan doit être " +
    "justifié par un inventaire ou d'une autre manière (art. 958c CO).",
  operations: [],
  ouvertureActif: montants({ '1000': 1627, '1010': 3210.6, '1020': 14385.4, '1100': 4415.5, '1200': 4120, '1510': 18500, '1521': 2900, '1530': 14000 }),
  ouverturePassif: montants({ '2000': 4425, '2010': 905.4, '2400': 20000, '2800': 37828.1 }),
  mode: 'entrainement',
  parametres: {
    ...parametresBase,
    ficheBilanOuverture: true,
    inventaires: [
      {
        titre: 'Comptage de la caisse',
        sousTitre: '31.12.2025, 18 h 30',
        entetes: ['Coupure', 'Nombre'],
        lignes: [
          ['Billet de 200.00', '3'], ['Billet de 100.00', '5'], ['Billet de 50.00', '4'], ['Billet de 20.00', '7'],
          ['Billet de 10.00', '6'], ['Pièce de 5.00', '12'], ['Pièce de 2.00', '15'], ['Pièce de 1.00', '20'],
          ['Pièce de 0.50', '18'], ['Pièce de 0.20', '25'], ['Pièce de 0.10', '30'],
        ],
        pied: ['Compté par C. Bonnet.'],
      },
      {
        titre: 'Relevé du compte bancaire',
        sousTitre: 'Banque Rhodanienne',
        entetes: ['Date', 'Libellé', 'Débit', 'Crédit', 'Solde'],
        lignes: [
          ['28.12.2025', 'Solde reporté', '', '', "14'665.40"],
          ['29.12.2025', 'Virement de la Commune de Carouge, facture 2025-109', '', "1'860.00", "16'525.40"],
          ['30.12.2025', 'Ordre e-banking à Papeteries Réunies SA, facture PR-2025-311', "2'140.00", '', "14'385.40"],
        ],
        pied: ["Solde en votre faveur au 31.12.2025 : 14'385.40"],
      },
      {
        titre: 'Relevé du compte postal',
        sousTitre: 'PostFinance',
        entetes: ['Date', 'Libellé', 'Débit', 'Crédit', 'Solde'],
        lignes: [
          ['29.12.2025', 'Solde reporté', '', '', "2'610.60"],
          ['30.12.2025', 'Versement au guichet', '', '600.00', "3'210.60"],
        ],
        pied: ["Solde au 31.12.2025 : 3'210.60"],
      },
      {
        titre: 'Factures de clients non encore payées',
        entetes: ['Client', 'Facture', 'Montant'],
        lignes: [['École du Vieux-Chêne', '2025-118', "1'240.00"], ['Fiduciaire du Marché', '2025-121', '860.50'], ['Commune de Carouge', '2025-124', "2'315.00"]],
      },
      {
        titre: 'Inventaire du stock',
        sousTitre: "au prix d'achat",
        entetes: ['Article', 'Quantité', "Prix d'achat"],
        lignes: [
          ['Cahiers A4', '400', '1.20'], ['Stylos à bille', '600', '0.85'], ['Classeurs fédéraux', '250', '3.40'],
          ['Papier A4, ramette', '180', '4.50'], ['Agendas 2026', '60', '8.00'], ["Cartouches d'encre", '45', '22.00'],
        ],
      },
      {
        titre: 'Liste des biens durables',
        sousTitre: 'valeur au bilan au 31.12.2025',
        entetes: ['Bien', 'Valeur'],
        lignes: [['Agencement et mobilier du magasin', "18'500.00"], ['Ordinateur et imprimante', "2'900.00"], ['Camionnette de livraison', "14'000.00"]],
      },
      {
        titre: 'Factures à payer',
        entetes: ['Fournisseur', 'Objet', 'Montant'],
        lignes: [
          ['Papeteries Réunies SA', 'Marchandises', "3'280.00"], ['Distribution Scolaire Sàrl', 'Marchandises', "1'145.00"],
          ['Énergie Léman Services', 'Électricité de décembre', '285.40'], ['Garage du Rondeau', 'Service de la camionnette', '620.00'],
        ],
      },
      {
        titre: 'Prêt bancaire',
        sousTitre: 'Banque Rhodanienne',
        entetes: ['Prêt', 'Solde dû au 31.12.2025'],
        lignes: [['Prêt à rembourser en une fois le 31.12.2030', "20'000.00"]],
      },
    ],
  },
  corrige: [],
};

// ───────────────────────── La boîte à chaussures (1ère CFC) ─────────────────────────

const librairie = { nom: 'Librairie Mendes', adresse: ['Rue de Berne 21', '1201 Genève'] };
const compteLibrairie = 'CH47 0000 4471 5520 3381 6';
const diffusion = { nom: 'Diffusion du Livre Romand SA', adresse: ['Route des Jeunes 4', '1227 Carouge'] };
const energie = { nom: 'Énergie Léman Services', adresse: ['Route du Bois-des-Frères 50', '1219 Le Lignon'] };
const mobilier = { nom: 'Mobilier Lémanique Sàrl', adresse: ['Rue Eugène-Marziano 12', '1227 Les Acacias'] };

const b1 = facture({
  emetteur: diffusion, destinataire: librairie, numero: 'DLR-26-0047', date: '2026-01-05',
  articles: [
    { designation: 'Romans, nouveautés de janvier', quantite: 40, prixUnitaire: f(24) },
    { designation: 'Guides de voyage', quantite: 20, prixUnitaire: f(36) },
  ],
  mentions: ['Payable à 30 jours net.'],
});
// Copie de la même facture, reçue aussi par e-mail.
const b2 = facture({
  emetteur: diffusion, destinataire: librairie, numero: 'DLR-26-0047', date: '2026-01-05', titre: 'FACTURE (copie envoyée par e-mail)',
  articles: [
    { designation: 'Romans, nouveautés de janvier', quantite: 40, prixUnitaire: f(24) },
    { designation: 'Guides de voyage', quantite: 20, prixUnitaire: f(36) },
  ],
  mentions: ['Payable à 30 jours net.'],
});
const b3 = ticket({
  emetteur: { nom: 'Supermarché des Pâquis', adresse: ['Rue de Neuchâtel 8', '1201 Genève'] }, date: '2026-01-07', numero: '5520-118',
  articles: [{ designation: 'Pain, lait, fruits', montant: f(38.6) }, { designation: 'Lessive', montant: f(14.9) }],
  mentions: ['Payé par la carte bancaire personnelle de L. Mendes.'],
});
const b4 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: librairie, compte: compteLibrairie, date: '2026-01-08',
  operations: [{ designation: 'Ordre permanent — loyer de janvier de la librairie, Régie des Pâquis', montant: f(2400) }] });
const b5 = facture({
  emetteur: energie, destinataire: librairie, numero: 'EL-8812204', date: '2025-12-22',
  articles: [{ designation: 'Électricité de la librairie, novembre et décembre 2025', prixUnitaire: f(312.6) }],
  mentions: ['Payable dans les 30 jours.', 'Tampon de la fiduciaire : COMPTABILISÉ le 31.12.2025.'],
});
const b6 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: librairie, compte: compteLibrairie, date: '2026-01-12',
  operations: [{ designation: 'Paiement à Énergie Léman Services, facture EL-8812204 du 22.12.2025', montant: f(312.6) }] });
const b7 = noteInterne({
  emetteur: mobilier, destinataire: librairie, date: '2026-01-09', numero: 'OF-26-012', titre: 'OFFRE',
  texte: ['Étagère murale en chêne, 6 rayons, pose comprise : 1\'250.00.', 'Offre valable 30 jours. Ceci n\'est pas une facture.'],
});
const b8 = facture({
  emetteur: mobilier, destinataire: librairie, numero: 'ML-26-033', date: '2026-01-19',
  articles: [{ designation: "Étagère murale en chêne, 6 rayons, pose comprise (selon offre OF-26-012)", prixUnitaire: f(1250) }],
  mentions: ['Payable à 30 jours net.'],
});
const b9 = ticket({
  emetteur: librairie, date: '2026-01-17', titre: 'RAPPORT DE CAISSE — VENTES DU 12 AU 17.01', numero: 'Z-003',
  articles: [{ designation: 'Livres', montant: f(2740) }, { designation: 'Cartes et papeterie', montant: f(440) }],
  mentions: ['Encaissements en espèces.'],
});
const b10 = ticket({
  emetteur: { nom: 'La Poste, office de Cornavin', adresse: ['Rue du Mont-Blanc 18', '1201 Genève'] }, date: '2026-01-20', numero: '0420-77',
  articles: [{ designation: 'Timbres-poste', montant: f(30) }, { designation: 'Enveloppes renforcées', montant: f(16.8) }],
  mentions: ['Payé en espèces, caisse de la librairie.'],
});
const b11 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: librairie, compte: compteLibrairie, date: '2026-01-23',
  operations: [{ designation: 'Paiement par carte de la librairie — Optique du Rhône, lunettes de L. Mendes', montant: f(420) }] });
const b12 = noteInterne({
  emetteur: diffusion, destinataire: librairie, date: '2026-01-05', numero: 'BL-26-0047', titre: 'BULLETIN DE LIVRAISON',
  texte: ['Livré : 40 romans, nouveautés de janvier ; 20 guides de voyage.', 'La facture DLR-26-0047 suit par courrier.'],
});

type ElementBoite = { piece: PieceComptable; date: string; attendu: MotifTri; explication: string; lignes?: LigneEcriture[] };
const boite: ElementBoite[] = [
  { piece: b1.piece, date: '2026-01-05', attendu: 'comptabiliser', explication: 'Achat de livres destinés à la vente, à crédit.', lignes: s('4200', '2000', 1680) },
  { piece: b2.piece, date: '2026-01-05', attendu: 'doublon', explication: "Même facture que la pièce 1 (même numéro) : on garde l'original et on écarte la copie, sinon la dette serait comptée deux fois." },
  { piece: b3.piece, date: '2026-01-07', attendu: 'prive', explication: "Courses du ménage payées avec la carte personnelle de Mme Mendes : rien ne sort de l'entreprise. On lui rend le ticket." },
  { piece: b4.piece, date: '2026-01-08', attendu: 'comptabiliser', explication: 'Loyer de la librairie payé par la banque.', lignes: s('6000', '1020', 2400) },
  { piece: b5.piece, date: '2025-12-22', attendu: 'exercicePrecedent', explication: "Facture de décembre déjà comptabilisée le 31.12.2025 (tampon) : elle est dans les autres dettes du bilan d'ouverture." },
  { piece: b6.piece, date: '2026-01-12', attendu: 'comptabiliser', explication: 'Paiement de la facture de la pièce 5, déjà comptabilisée : la dette diminue.', lignes: s('2010', '1020', 312.6) },
  { piece: b7.piece, date: '2026-01-09', attendu: 'pasPiece', explication: "Une offre n'engage rien et ne change aucun compte : on ne comptabilise que la facture (pièce 8)." },
  { piece: b8.piece, date: '2026-01-19', attendu: 'comptabiliser', explication: 'Achat à crédit d\'une étagère : un bien durable, en autres dettes.', lignes: s('1510', '2010', 1250) },
  { piece: b9.piece, date: '2026-01-17', attendu: 'comptabiliser', explication: 'Ventes au comptant de la semaine, encaissées en caisse.', lignes: s('1000', '3200', 3180) },
  { piece: b10.piece, date: '2026-01-20', attendu: 'comptabiliser', explication: "Timbres et enveloppes de la librairie payés en espèces : frais d'administration.", lignes: s('6500', '1000', 46.8) },
  { piece: b11.piece, date: '2026-01-23', attendu: 'comptabiliser', explication: "Dépense privée, mais payée par la banque de l'entreprise : elle se comptabilise au compte privé.", lignes: s('2850', '1020', 420) },
  { piece: b12.piece, date: '2026-01-05', attendu: 'pasPiece', explication: "Le bulletin de livraison confirme la marchandise reçue, sans rien à payer : on contrôle les quantités, puis on le joint à la facture (pièce 1), qui seule se comptabilise." },
];

/**
 * Boîte de pièces de janvier : 12 pièces en vrac, à trier (fiche « Tri des pièces ») avant de comptabiliser les 7
 * pièces retenues (doublon, dépense privée payée en privé, facture déjà comptabilisée en 2025, offre, bulletin de
 * livraison écartés).
 */
export const boiteLibrairieMendes: Exercice = {
  id: 'entreprise-cfc1-librairie-mendes-boite-a-chaussures',
  titre: 'Librairie Mendes — la boîte de pièces de janvier',
  entreprise: true,
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Tri des pièces', 'Doublon', 'Dépense privée', 'Pièce déjà comptabilisée', 'Journal'],
  raisonSociale: 'Librairie Mendes',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Ouvrez d'abord la fiche « Tri des pièces » : décidez pour chaque pièce de la boîte si elle se comptabilise, ou " +
    "pourquoi elle s'écarte. Le journal s'ouvre quand le tri est juste : comptabilisez alors les pièces retenues, en " +
    "indiquant leur numéro de la boîte comme numéro de pièce. La TVA est laissée de côté ; le bouclement n'est pas demandé.",
  situation:
    "Laura Mendes tient la Librairie Mendes, rue de Berne, aux Pâquis. Comme beaucoup d'indépendants, elle met toutes " +
    "les pièces du mois dans une boîte : factures, tickets, avis de la banque, mais aussi des copies, des offres et " +
    "quelques papiers personnels.\n\n" +
    "Au début de février, elle vous apporte la boîte de janvier (les rapports de caisse des autres semaines ont " +
    "déjà été comptabilisés). Avant de comptabiliser, il faut trier : une pièce " +
    "comptée deux fois, une dépense privée prise pour une charge ou une facture de l'an dernier passée une seconde " +
    "fois fausseraient toute la comptabilité.",
  operations: boite
    .map((e, i) => ({ ...e, numero: String(i + 1) }))
    .filter((e) => e.attendu === 'comptabiliser')
    .map((e) => ({ numero: e.numero, date: e.date, texte: texteDePiece(e.piece), piece: e.piece })),
  ouvertureActif: montants({ '1000': 800, '1020': 22000, '1200': 35000, '1510': 18000 }),
  ouverturePassif: montants({ '2000': 4200, '2010': 312.6, '2800': 71287.4 }),
  mode: 'entrainement',
  parametres: {
    ...parametresBase,
    tri: boite.map((e, i) => ({ numero: String(i + 1), date: e.date, piece: e.piece, attendu: e.attendu, explication: e.explication })),
  },
  corrige: boite
    .map((e, i) => ({ ...e, numero: String(i + 1) }))
    .filter((e) => e.lignes)
    .map((e) => ({ piece: e.numero, lignes: e.lignes! })),
};

// ───────────────────────── La clôture contrôlée (1ère CFC) ─────────────────────────

const fleurs = { nom: 'Fleurs Rochat', adresse: ['Rue du Lac 9', '1207 Genève'] };
const c1 = noteInterne({
  emetteur: fleurs, date: '2026-12-31', titre: 'COMPTAGE DE LA CAISSE',
  texte: [
    'Caisse comptée le 31.12.2026 à 19 h par N. Rochat.',
    "Pièce trouvée sous le tiroir-caisse pendant le comptage : ticket de la Papeterie du Lac du 19.12.2026, carnets de bons de commande du magasin, 48.60, payé en espèces.",
  ],
  totaux: [{ libelle: 'Espèces comptées', montant: f(1201.4), fort: true }],
});
const c2 = noteInterne({
  emetteur: BANQUE, destinataire: fleurs, date: '2026-12-31', titre: 'RELEVÉ DE COMPTE — DERNIERS MOUVEMENTS',
  texte: ['Crédit : argent reçu sur votre compte ; débit : argent sorti de votre compte.'],
  lignes: [
    { designation: '28.12.2026 · Solde reporté en votre faveur', montant: f(21050) },
    { designation: "29.12.2026 · Crédit · Virement de la Pension Les Glycines, facture 2026-114", montant: f(1350) },
    { designation: '31.12.2026 · Débit · Frais de tenue de compte, 4e trimestre', montant: f(36) },
  ],
  totaux: [{ libelle: 'Solde en votre faveur au 31.12.2026', montant: f(22364), fort: true }],
});
const c3 = noteInterne({
  emetteur: fleurs, date: '2026-12-31', titre: 'FACTURES DE CLIENTS NON PAYÉES AU 31.12.2026',
  texte: ['Liste tirée du classeur des factures envoyées.'],
  lignes: [
    { designation: 'Café des Vollandes, facture 2026-109 du 14.12', montant: f(1900) },
    { designation: 'Résidence Les Tilleuls, facture 2026-117 du 30.12 (décoration florale du réveillon)', montant: f(780) },
  ],
  totaux: [{ libelle: 'Total des factures ouvertes', montant: f(2680), fort: true }],
});
const c4 = noteInterne({
  emetteur: fleurs, date: '2026-12-31', titre: 'FACTURES À PAYER AU 31.12.2026',
  texte: ['Liste tirée du classeur des factures reçues.'],
  lignes: [
    { designation: 'Grossiste Floral Morand SA, fleurs coupées (marchandises)', montant: f(2650) },
    { designation: 'Horticulture Vuillod, plantes en pot (marchandises)', montant: f(1750) },
    { designation: 'Énergie Léman Services, électricité de novembre', montant: f(500) },
    { designation: 'Énergie Léman Services, électricité de décembre, facture reçue le 31.12', montant: f(460) },
  ],
  totaux: [{ libelle: 'Total des factures à payer', montant: f(5360), fort: true }],
});
const c5 = noteInterne({
  emetteur: fleurs, date: '2026-12-31', titre: 'LISTE DES BIENS DURABLES AU 31.12.2026',
  texte: ['Mobilier et installations du magasin (comptoir, chambre froide, étagères).', "Amortissement de l'année décidé par Mme Rochat."],
  lignes: [
    { designation: 'Valeur au bilan au 01.01.2026', montant: f(24000) },
    { designation: "./. Amortissement de l'année", montant: f(3000) },
  ],
  totaux: [{ libelle: 'Valeur au bilan au 31.12.2026', montant: f(21000), fort: true }],
});

type Controle = { piece: PieceComptable; texte: string; lignes: LigneEcriture[]; variantes?: LigneEcriture[][] };
const controles: Controle[] = [
  { piece: c1.piece, texte: 'Contrôle de la caisse : comptage du 31.12', lignes: s('6500', '1000', 48.6) },
  { piece: c2.piece, texte: 'Contrôle de la banque : relevé au 31.12', lignes: [...s('1020', '1100', 1350), ...s('6900', '1020', 36)],
    variantes: [[...s('1020', '1100', 1350), ...s('6500', '1020', 36)]] },
  { piece: c3.piece, texte: 'Contrôle des clients : factures non payées au 31.12', lignes: s('1100', '3200', 780) },
  { piece: c4.piece, texte: 'Contrôle des dettes : factures à payer au 31.12', lignes: s('6400', '2010', 460) },
  { piece: c5.piece, texte: 'Contrôle des biens durables : liste au 31.12', lignes: s('6800', '1510', 3000) },
];

/**
 * Clôture contrôlée : comptes tenus jusqu'au 30.12 (R1 à R12, jusqu'au 28.12), puis cinq documents de contrôle au 31.12 ; l'élève
 * compare chaque document au solde du compte, comptabilise l'écart, puis boucle. Soldes au 28.12 : caisse
 * 1'250.00, banque 21'050.00, clients 3'250.00, fournisseurs 4'400.00, autres dettes 500.00. Bénéfice 16'085.40 ;
 * B1 9000/2850 16'085.40 ; B2 2850/2800 4'085.40 ; total du bilan après bouclement 53'245.40.
 */
export const clotureFleursRochat: Exercice = {
  id: 'entreprise-cfc1-fleurs-rochat-cloture-controlee',
  titre: 'Fleurs Rochat — contrôler les comptes avant de boucler',
  entreprise: true,
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Contrôle des soldes', 'Comptage de caisse', 'Relevé bancaire', 'Factures ouvertes', 'Amortissements (montant donné)', 'Bouclement'],
  raisonSociale: 'Fleurs Rochat',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Les pièces R1 à R12, en tête du journal, résument l'année jusqu'au 28 décembre. Traitez les contrôles dans l'ordre : pour chaque document de contrôle " +
    "au 31.12, comparez son montant avec le solde du compte dans la balance, trouvez ce qui manque et comptabilisez-le, " +
    "en indiquant le numéro du contrôle comme numéro de pièce (un contrôle peut demander deux écritures). Quand chaque " +
    "compte concorde avec son document, bouclez l'exercice au 31.12.2026. Le stock compté au 31.12 est égal à celui du " +
    "bilan d'ouverture. Le salaire se comptabilise en entier en Salaires (les retenues sociales sont vues en 2ème " +
    "CFC) ; la TVA est laissée de côté.",
  situation:
    "Nadia Rochat tient Fleurs Rochat, un magasin de fleurs aux Eaux-Vives. Elle vend au comptoir et livre des " +
    "décorations florales aux cafés, hôtels et résidences du quartier, sur facture.\n\n" +
    "Le 31 décembre, avant de boucler, elle fait comme une fiduciaire : elle ne se fie pas aux comptes, elle les " +
    "contrôle. Elle compte la caisse, imprime le relevé de la banque, liste les factures que ses clients lui doivent et " +
    "celles qu'elle doit encore payer, et reprend la liste de ses biens durables. Chaque poste du bilan doit être " +
    "justifié par un inventaire ou d'une autre manière (art. 958c, al. 2, CO). Là où un compte ne concorde pas, une écriture manque.",
  operations: controles.map((c, i) => ({ numero: String(i + 1), date: '2026-12-31', texte: c.texte, piece: c.piece })),
  ecrituresAutomatiques: [
    { date: '2026-12-28', piece: 'R1', libelle: 'Ventes au comptoir encaissées en espèces', lignes: s('1000', '3200', 96000) },
    { date: '2026-12-28', piece: 'R2', libelle: 'Versements de la caisse à la banque', lignes: s('1020', '1000', 94500) },
    { date: '2026-12-28', piece: 'R3', libelle: 'Ventes sur facture aux clients', lignes: s('1100', '3200', 18500) },
    { date: '2026-12-28', piece: 'R4', libelle: 'Paiements des clients sur le compte bancaire', lignes: s('1020', '1100', 17650) },
    { date: '2026-12-28', piece: 'R5', libelle: 'Achats de fleurs et de plantes à crédit', lignes: s('4200', '2000', 41200) },
    { date: '2026-12-28', piece: 'R6', libelle: 'Paiements des fournisseurs par la banque', lignes: s('2000', '1020', 40600) },
    { date: '2026-12-28', piece: 'R7', libelle: "Salaires de l'employée, janvier à décembre", lignes: s('5200', '1020', 28800) },
    { date: '2026-12-28', piece: 'R8', libelle: 'Loyers du magasin, janvier à décembre', lignes: s('6000', '1020', 21600) },
    { date: '2026-12-28', piece: 'R9', libelle: "Factures d'électricité reçues, janvier à novembre", lignes: s('6400', '2010', 2900) },
    { date: '2026-12-28', piece: 'R10', libelle: 'Paiements des autres dettes par la banque', lignes: s('2010', '1020', 3100) },
    { date: '2026-12-28', piece: 'R11', libelle: 'Prélèvements privés par la banque', lignes: s('2850', '1020', 12000) },
    { date: '2026-12-28', piece: 'R12', libelle: 'Fournitures de bureau payées en espèces', lignes: s('6500', '1000', 1150) },
  ],
  ouvertureActif: montants({ '1000': 900, '1020': 15000, '1100': 2400, '1200': 6000, '1510': 24000 }),
  ouverturePassif: montants({ '2000': 3800, '2010': 700, '2800': 43800 }),
  mode: 'entrainement',
  // 6800 (montant donné) et 6900 (frais bancaires) ouverts en 1ère CFC, comme Cabinet Keller et Atelier Vélo Gilliéron.
  parametres: { ...parametresBase, comptesAjoutes: ['6800', '6900'], corrigerBouclement: true },
  corrige: controles.map((c, i) => ({ piece: String(i + 1), lignes: c.lignes, ...(c.variantes ? { variantes: c.variantes } : {}) })),
};

// ───────────────────────── Les travaux de clôture (2ème CFC) ─────────────────────────

const epicerie = { nom: 'Épicerie Lachat', adresse: ['Rue de Carouge 48', '1205 Genève'] };
const t1 = noteInterne({
  emetteur: epicerie, date: '2026-12-31', titre: 'INVENTAIRE DU STOCK AU 31.12.2026',
  texte: ["Marchandises comptées le 31.12.2026 après la fermeture, évaluées au prix d'achat."],
  lignes: [
    { designation: 'Huiles et vinaigres', montant: f(4850) },
    { designation: 'Pâtes et riz', montant: f(3120) },
    { designation: 'Conserves fines', montant: f(5930) },
    { designation: 'Vins et spiritueux', montant: f(6200) },
    { designation: 'Thés et cafés', montant: f(1300) },
  ],
  totaux: [{ libelle: 'Stock au 31.12.2026', montant: f(21400), fort: true }],
});
const t2 = noteInterne({
  emetteur: { nom: 'Office des poursuites' }, destinataire: epicerie, date: '2026-12-18', titre: 'ACTE DE DÉFAUT DE BIENS',
  texte: [
    'Poursuite n° 26-418273. Créancier : Épicerie Lachat. Débiteur : Traiteur Galland, Genève.',
    "Procès-verbal de saisie valant acte de défaut de biens (art. 115, al. 1, LP).",
    "La saisie n'a donné aucun résultat : le débiteur n'a pas de biens saisissables. La créance n'est pas couverte.",
  ],
  lignes: [{ designation: 'Créance non couverte (facture 2026-188)', montant: f(1600) }],
  totaux: [{ libelle: 'Montant du défaut de biens', montant: f(1600), fort: true }],
});
const t3 = noteInterne({
  emetteur: epicerie, date: '2026-12-31', titre: 'CRÉANCES CLIENTS AU 31.12.2026',
  texte: ['Factures non payées, sans la créance de Traiteur Galland (acte de défaut de biens).', 'Ducroire au 31.12 : 5 % des créances clients.'],
  lignes: [
    { designation: 'Restaurant La Treille', montant: f(4250) },
    { designation: 'Café du Marché', montant: f(2980) },
    { designation: 'Traiteur Bonvin', montant: f(5470) },
    { designation: 'Crèche Les Lutins', montant: f(1900) },
    { designation: 'Cantine du Collège', montant: f(2000) },
  ],
  totaux: [{ libelle: 'Total des créances clients', montant: f(16600), fort: true }],
});
const t4 = noteInterne({
  emetteur: { nom: 'Assurances Lémaniques SA', adresse: ['Boulevard Helvétique 30', '1207 Genève'] }, destinataire: epicerie,
  date: '2026-09-15', numero: 'POL-55120', titre: "AVIS D'ÉCHÉANCE — ASSURANCE DU COMMERCE",
  texte: ['Assurance choses et responsabilité civile du commerce.', 'Période assurée : du 01.10.2026 au 30.09.2027.', 'Prime payable le 01.10.2026.'],
  lignes: [{ designation: 'Prime annuelle', montant: f(2400) }],
  totaux: [{ libelle: 'Montant à payer', montant: f(2400), fort: true }],
  mentions: ['Tampon : PAYÉ LE 01.10.2026 PAR LA BANQUE — COMPTABILISÉ (R9).'],
});
const t5 = facture({
  emetteur: { nom: 'Énergie Léman Services', adresse: ['Route du Bois-des-Frères 50', '1219 Le Lignon'] }, destinataire: epicerie,
  numero: 'EL-9930417', date: '2027-01-12',
  articles: [{ designation: 'Électricité du magasin, décembre 2026', prixUnitaire: f(310) }],
  mentions: ['Payable dans les 30 jours.', 'Tampon : REÇUE LE 14.01.2027.'],
});
const t6 = noteInterne({
  emetteur: epicerie, date: '2026-12-31', titre: 'TABLEAU DES AMORTISSEMENTS 2026',
  texte: ['Mobilier et installations du magasin, achetés 30\'000.00.', "Amortissement linéaire indirect : 10 % du prix d'achat par année."],
  lignes: [
    { designation: "Prix d'achat", montant: f(30000) },
    { designation: 'Amortissements cumulés au 01.01.2026', montant: f(9000) },
  ],
  // L'élève calcule lui-même l'amortissement de l'année (décision de l'enseignant du 02.12.2026).
});

const travaux: Controle[] = [
  { piece: t1.piece, texte: 'Inventaire du stock au 31.12', lignes: s('1200', '4280', 3400) },
  { piece: t2.piece, texte: 'Acte de défaut de biens : Traiteur Galland', lignes: s('3805', '1100', 1600) },
  // Ducroire : 16'600.00 × 5 % = 830.00 ; ducroire de 1'200.00 → diminution de 370.00.
  { piece: t3.piece, texte: 'Créances clients au 31.12 et ducroire', lignes: s('1109', '3805', 370) },
  // 9 mois sur 12 concernent 2027 : 2'400.00 × 9 / 12 = 1'800.00.
  { piece: t4.piece, texte: "Prime d'assurance du 01.10.2026 au 30.09.2027", lignes: s('1300', '6300', 1800) },
  // 6400/2010 admis en variante (décision de l'enseignant du 02.12.2026).
  { piece: t5.piece, texte: 'Facture de décembre reçue en janvier 2027', lignes: s('6400', '2300', 310), variantes: [s('6400', '2010', 310)] },
  // 30'000.00 × 10 % = 3'000.00, à calculer par l'élève.
  { piece: t6.piece, texte: 'Amortissement du mobilier', lignes: s('6800', '1519', 3000) },
];

/**
 * Travaux de clôture d'après les documents (2ème CFC) : année passée jusqu'au 28.12 (R1 à R13), puis six documents.
 * Bénéfice 24'760.00 ; privé débiteur de 30'000.00 → B1 9000/2850 24'760.00, B2 2800/2850 5'240.00 ; capital final
 * 63'660.00 ; total du bilan 72'270.00 (ducroire et FAC en déduction de l'actif).
 */
export const clotureEpicerieLachat: Exercice = {
  id: 'entreprise-cfc2-epicerie-lachat-travaux-de-cloture',
  titre: 'Épicerie Lachat — les travaux de clôture',
  entreprise: true,
  parcours: 'cfc2',
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 3,
  sujets: ['Inventaire du stock', 'Variation du stock', 'Perte sur créance', 'Ducroire', 'Transitoires', 'Amortissements', 'Bouclement'],
  raisonSociale: 'Épicerie Lachat',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Les pièces R1 à R13, en tête du journal, résument l'année jusqu'au 28 décembre. Passez les écritures de clôture " +
    "au 31.12.2026 d'après les six documents, dans l'ordre, en indiquant le numéro du document comme numéro de pièce, " +
    "puis bouclez l'exercice. Les extournes du 01.01.2027 ne sont pas demandées. La TVA est laissée de côté.",
  situation:
    "Marc Lachat tient l'Épicerie Lachat, une épicerie fine de Plainpalais. Il vend au comptoir et livre les " +
    "restaurants, les traiteurs et les cantines du quartier, sur facture.\n\n" +
    "Nous sommes à la mi-janvier 2027. Comme chaque année, il vous confie la clôture de 2026 : l'année est " +
    "comptabilisée, il reste les travaux de fin d'exercice. Il vous remet l'inventaire du stock, un acte de défaut de " +
    "biens reçu en décembre, la liste des clients, l'avis d'échéance de l'assurance, une facture arrivée en janvier et " +
    "le tableau des amortissements. À vous de décider ce que chaque document change dans les comptes de 2026.",
  operations: travaux.map((c, i) => ({ numero: String(i + 1), date: '2026-12-31', texte: c.texte, piece: c.piece })),
  ecrituresAutomatiques: [
    { date: '2026-12-28', piece: 'R1', libelle: 'Ventes au comptoir encaissées en espèces', lignes: s('1000', '3200', 150000) },
    { date: '2026-12-28', piece: 'R2', libelle: 'Versements de la caisse à la banque', lignes: s('1020', '1000', 146000) },
    { date: '2026-12-28', piece: 'R3', libelle: 'Ventes sur facture aux clients', lignes: s('1100', '3200', 42000) },
    { date: '2026-12-28', piece: 'R4', libelle: 'Paiements des clients sur le compte bancaire', lignes: s('1020', '1100', 39800) },
    { date: '2026-12-28', piece: 'R5', libelle: 'Achats de marchandises à crédit', lignes: s('4200', '2000', 98000) },
    { date: '2026-12-28', piece: 'R6', libelle: 'Paiements des fournisseurs par la banque', lignes: s('2000', '1020', 97500) },
    { date: '2026-12-28', piece: 'R7', libelle: 'Salaires, janvier à décembre', lignes: s('5200', '1020', 36000) },
    { date: '2026-12-28', piece: 'R8', libelle: 'Loyers du magasin, janvier à décembre', lignes: s('6000', '1020', 24000) },
    { date: '2026-12-28', piece: 'R9', libelle: "Prime d'assurance du commerce, payée le 01.10 par la banque", lignes: s('6300', '1020', 2400) },
    { date: '2026-12-28', piece: 'R10', libelle: "Factures d'électricité reçues, janvier à novembre", lignes: s('6400', '2010', 3300) },
    { date: '2026-12-28', piece: 'R11', libelle: 'Paiements des autres dettes par la banque', lignes: s('2010', '1020', 3600) },
    { date: '2026-12-28', piece: 'R12', libelle: "Autres charges d'exploitation payées par la banque", lignes: s('6700', '1020', 4200) },
    { date: '2026-12-28', piece: 'R13', libelle: 'Prélèvements privés par la banque', lignes: s('2850', '1020', 30000) },
  ],
  ouvertureActif: montants({ '1000': 1200, '1020': 22000, '1100': 16000, '1200': 18000, '1510': 30000 }),
  ouverturePassif: montants({ '1109': 1200, '1519': 9000, '2000': 7000, '2010': 1100, '2800': 68900 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, corrigerBouclement: true },
  corrige: travaux.map((c, i) => ({ piece: String(i + 1), lignes: c.lignes, ...(c.variantes ? { variantes: c.variantes } : {}) })),
};

// ───────────────────────── Les pièces de marchandises du mois (2ème CFC) ─────────────────────────

const D = (compte: string, francs: number) => ({ debit: compte, credit: null, montant: f(francs) });
const C = (compte: string, francs: number) => ({ debit: null, credit: compte, montant: f(francs) });
const comptoir = { nom: 'Comptoir Berthoud', adresse: ['Rue Saint-Joseph 14', '1227 Carouge'] };
const compteComptoir = 'CH62 0000 4812 3307 5519 2';
const cuisinox = { nom: 'Cuisinox SA', adresse: ['Chemin du Pont-du-Centenaire 110', '1228 Plan-les-Ouates'] };
const porcelaine = { nom: 'Porcelaine Romande SA', adresse: ['Rue de Lausanne 64', '1202 Genève'] };
const vieuxCarouge = { nom: 'Restaurant Le Vieux-Carouge', adresse: ['Place du Marché 3', '1227 Carouge'] };
const coursiers = { nom: 'Coursiers Genevois Sàrl', adresse: ['Rue des Noirettes 32', '1227 Carouge'] };

const m1 = facture({
  emetteur: cuisinox, destinataire: comptoir, numero: 'C-4512', date: '2026-03-03',
  articles: [
    { designation: 'Casseroles inox 20 cm', quantite: 40, prixUnitaire: f(85) },
    { designation: 'Poêles antiadhésives 28 cm', quantite: 30, prixUnitaire: f(60) },
    { designation: 'Frais de transport', prixUnitaire: f(180) },
  ],
  mentions: ["Conditions : 30 jours net, ou 2 % d'escompte en cas de paiement dans les 10 jours."],
});
const m2 = noteCredit({
  emetteur: cuisinox, destinataire: comptoir, numero: 'NC-C-4512', date: '2026-03-05',
  reference: 'facture C-4512 du 03.03.2026', motif: 'Retour de 4 poêles au revêtement défectueux.',
  articles: [{ designation: 'Poêles antiadhésives 28 cm, retournées', quantite: 4, prixUnitaire: f(60) }],
});
const m3 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: comptoir, compte: compteComptoir, date: '2026-03-06',
  operations: [{ designation: 'Ordre e-banking à Cuisinox SA, facture C-4471 du 04.02.2026', montant: f(8600) }] });
const m4 = facture({
  emetteur: porcelaine, destinataire: comptoir, numero: 'PR-2207', date: '2026-03-09',
  articles: [{ designation: 'Assiettes plates en porcelaine, carton de 24', quantite: 25, prixUnitaire: f(120) }],
  mentions: ["Conditions : 30 jours net, ou 2 % d'escompte en cas de paiement dans les 10 jours."],
});
const m5 = facture({
  emetteur: comptoir, destinataire: vieuxCarouge, numero: 'F-2026-041', date: '2026-03-10',
  articles: [
    { designation: 'Casseroles inox 20 cm', quantite: 12, prixUnitaire: f(140) },
    { designation: 'Plats à gratin', quantite: 16, prixUnitaire: f(70) },
  ],
  mentions: ["Conditions : 30 jours net, ou 2 % d'escompte en cas de paiement dans les 10 jours."],
});
const m6 = noteCredit({
  emetteur: porcelaine, destinataire: comptoir, numero: 'NC-PR-2207', date: '2026-03-12',
  reference: 'facture PR-2207 du 09.03.2026',
  motif: 'Suite à votre réclamation (assiettes ébréchées, gardées en magasin), nous vous accordons un rabais de 10 %.',
  articles: [{ designation: "Rabais de 10 % sur 3'000.00", prixUnitaire: f(300) }],
});
const m7 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: comptoir, compte: compteComptoir, date: '2026-03-16',
  operations: [{ designation: "Ordre e-banking à Porcelaine Romande SA, facture PR-2207, moins la note de crédit et 2 % d'escompte", montant: f(2646) }] });
const m8 = noteCredit({
  emetteur: comptoir, destinataire: vieuxCarouge, numero: 'NC-2026-007', date: '2026-03-17',
  reference: 'facture F-2026-041 du 10.03.2026',
  motif: 'Livraison arrivée avec trois jours de retard : nous vous accordons un rabais de 5 %.',
  articles: [{ designation: "Rabais de 5 % sur 2'800.00", prixUnitaire: f(140) }],
});
const m9 = avisBancaire({ sens: 'credit', banque: BANQUE, titulaire: comptoir, compte: compteComptoir, date: '2026-03-19',
  operations: [{ designation: "Virement du Restaurant Le Vieux-Carouge, facture F-2026-041, moins la note de crédit et 2 % d'escompte", montant: f(2606.8) }] });
const m10 = noteCredit({
  emetteur: comptoir, destinataire: vieuxCarouge, numero: 'NC-2026-008', date: '2026-03-23',
  reference: 'facture F-2026-031 du 18.02.2026', motif: 'Reprise de verres à vin livrés en trop, retournés en bon état.',
  articles: [{ designation: 'Verres à vin, carton de 6', quantite: 10, prixUnitaire: f(35) }],
});
const m11 = facture({
  emetteur: coursiers, destinataire: comptoir, numero: 'CG-26-0318', date: '2026-03-25',
  articles: [{ designation: 'Livraisons aux clients du Comptoir Berthoud, mars 2026', quantite: 5, prixUnitaire: f(38) }],
  mentions: ['Payable à 30 jours net.'],
});
const m12 = noteInterne({
  emetteur: comptoir, date: '2026-03-31', numero: 'P-03', titre: 'BON DE PRÉLÈVEMENT',
  texte: ['Marchandises prises dans le magasin par Sophie Berthoud pour son usage privé, au prix coûtant.'],
  lignes: [{ designation: 'Service de vaisselle, 6 couverts', montant: f(260) }],
  totaux: [{ libelle: 'Total au prix coûtant', montant: f(260), fort: true }],
});

const piecesBerthoud: Controle[] = [
  // Marchandises et transport sur la même facture : 4200 et 4270 ; 2010 admis pour le transport (règle de Ducret).
  { piece: m1.piece, texte: 'Facture Cuisinox C-4512', lignes: [D('4200', 5200), D('4270', 180), C('2000', 5380)],
    variantes: [[D('4200', 5200), C('2000', 5200), D('4270', 180), C('2010', 180)]] },
  { piece: m2.piece, texte: 'Note de crédit Cuisinox', lignes: s('2000', '4200', 240) },
  { piece: m3.piece, texte: 'Paiement de la facture C-4471', lignes: s('2000', '1020', 8600) },
  { piece: m4.piece, texte: 'Facture Porcelaine Romande PR-2207', lignes: s('4200', '2000', 3000) },
  { piece: m5.piece, texte: 'Facture F-2026-041 au Restaurant Le Vieux-Carouge', lignes: s('1100', '3200', 2800) },
  // 4200 admis en variante pour un rabais obtenu (décision de l'enseignant du 29.11.2026).
  { piece: m6.piece, texte: 'Rabais de Porcelaine Romande', lignes: s('2000', '4209', 300), variantes: [s('2000', '4200', 300)] },
  // 3'000.00 − 300.00 = 2'700.00 ; escompte 2 % = 54.00 ; payé 2'646.00.
  { piece: m7.piece, texte: 'Paiement de la facture PR-2207', lignes: [D('2000', 2700), C('1020', 2646), C('4209', 54)] },
  { piece: m8.piece, texte: 'Rabais accordé au Restaurant Le Vieux-Carouge', lignes: s('3209', '1100', 140) },
  // 2'800.00 − 140.00 = 2'660.00 ; escompte 2 % = 53.20 ; reçu 2'606.80.
  { piece: m9.piece, texte: 'Paiement de la facture F-2026-041', lignes: [D('1020', 2606.8), D('3209', 53.2), C('1100', 2660)] },
  { piece: m10.piece, texte: 'Retour de verres du Restaurant Le Vieux-Carouge', lignes: s('3200', '1100', 350) },
  { piece: m11.piece, texte: 'Facture Coursiers Genevois', lignes: s('3210', '2010', 190) },
  { piece: m12.piece, texte: 'Prélèvement de marchandises', lignes: s('2850', '3720', 260) },
];

/**
 * Pièces de marchandises de mars (2ème CFC, CREME vol. 3, ch. 22) : achats avec transport, retour, rabais et escompte
 * obtenus ; vente, rabais et escompte accordés, retour d'un client ; frais de ventes ; prélèvement. Contrôle final :
 * créances 5'050.00 (Vieux-Carouge 2'850.00, Glycines 2'200.00), dettes fournisseurs 5'140.00 (Cuisinox C-4512),
 * autres dettes 190.00, banque 17'860.80.
 */
export const marchandisesComptoirBerthoud: Exercice = {
  id: 'entreprise-cfc2-comptoir-berthoud-marchandises',
  titre: 'Comptoir Berthoud — les pièces de marchandises de mars',
  entreprise: true,
  parcours: 'cfc2',
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ["Frais d'achats", 'Retours', 'Rabais', 'Escomptes', 'Frais de ventes', 'Prélèvement de marchandises', 'Factures ouvertes'],
  raisonSociale: 'Comptoir Berthoud',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Comptabilisez les douze pièces de mars, dans l'ordre, en indiquant le numéro de la pièce dans la liste (1 à 12) " +
    "comme numéro de pièce, et non le numéro imprimé sur le document. Lisez chaque document en entier : conditions de " +
    "paiement, référence de la facture corrigée, motif. À la fin, contrôlez dans la balance que les créances clients, " +
    "les dettes fournisseurs et les autres dettes correspondent aux factures encore ouvertes au 31.03, et que le compte " +
    "Banque montre 17'860.80. Si vous avez inscrit le transport de Cuisinox en Autres dettes, les dettes fournisseurs " +
    "montrent 4'960.00 et les autres dettes 370.00 : c'est juste aussi. La TVA est laissée de côté ; le bouclement " +
    "n'est pas demandé.",
  situation:
    "Sophie Berthoud tient le Comptoir Berthoud, un magasin d'articles de cuisine à Carouge. Elle vend au magasin et " +
    "livre des restaurants et des pensions, sur facture. Ses fournisseurs lui accordent un escompte si elle paie dans " +
    "les dix jours ; elle fait de même avec ses clients.\n\n" +
    "Le bilan d'ouverture présente les soldes au 28 février. À cette date, deux factures de clients étaient ouvertes : " +
    "Restaurant Le Vieux-Carouge, facture F-2026-031, 3'200.00 ; Pension Les Glycines, facture F-2026-028, 2'200.00. " +
    "Une facture de fournisseur était à payer : Cuisinox SA, facture C-4471, 8'600.00.\n\n" +
    "Au début d'avril, Mme Berthoud vous remet les pièces de mars. Elle veut savoir, à la fin, qui lui doit encore " +
    'de l\'argent et ce qu\'elle doit encore payer.',
  operations: piecesBerthoud.map((c, i) => ({ numero: String(i + 1), date: c.piece.date, texte: texteDePiece(c.piece), piece: c.piece })),
  ouvertureActif: montants({ '1000': 1800, '1020': 26500, '1100': 5400, '1200': 32000, '1510': 15000 }),
  ouverturePassif: montants({ '2000': 8600, '2800': 72100 }),
  mode: 'entrainement',
  parametres: { ...parametresBase },
  corrige: piecesBerthoud.map((c, i) => ({ piece: String(i + 1), lignes: c.lignes, ...(c.variantes ? { variantes: c.variantes } : {}) })),
};

// ───────────────────────── Les factures à contrôler (2ème CFC) ─────────────────────────

const brunner = { nom: 'Sport Brunner', adresse: ['Route du Grand-Lancy 41', '1212 Grand-Lancy'] };
const alpina = { nom: 'Alpina Sport SA', adresse: ['Rue des Moulins 7', '1950 Sion'] };
const textiles = { nom: 'Textiles du Jura Sàrl', adresse: ['Rue de la Gare 22', '2800 Delémont'] };
const montagne = { nom: 'Montagne Équipement SA', adresse: ['Avenue de la Gare 15', '1003 Lausanne'] };
const conditions30 = ['Payable à 30 jours net.'];

// Facture 1 : conforme (commande et bulletin de livraison concordent).
const k1 = facture({
  emetteur: alpina, destinataire: brunner, numero: 'A-771', date: '2026-10-05',
  articles: [{ designation: 'Skis de fond classiques, avec fixations', quantite: 20, prixUnitaire: f(180) }],
  mentions: conditions30,
});
const k1c = noteInterne({
  emetteur: brunner, destinataire: alpina, date: '2026-09-21', numero: 'CMD-26-041', titre: 'BON DE COMMANDE',
  texte: ['Commande selon votre liste de prix 2026-2027.'],
  lignes: [{ designation: 'Skis de fond classiques, avec fixations', quantite: '20', prixUnitaire: f(180), montant: f(3600) }],
  totaux: [{ libelle: 'Total de la commande', montant: f(3600), fort: true }],
});
const k1b = noteInterne({
  emetteur: alpina, destinataire: brunner, date: '2026-10-05', numero: 'BL-A-771', titre: 'BULLETIN DE LIVRAISON',
  texte: ['Livré : 20 paires de skis de fond classiques, avec fixations.', 'Marchandise reçue et contrôlée : M. Brunner.'],
});

// Facture 2 : 30 vestes facturées, 25 livrées.
const k2 = facture({
  emetteur: textiles, destinataire: brunner, numero: 'TJ-0912', date: '2026-10-08',
  articles: [{ designation: 'Vestes de ski, modèle Chasseral', quantite: 30, prixUnitaire: f(95) }],
  mentions: conditions30,
});
const k2b = noteInterne({
  emetteur: textiles, destinataire: brunner, date: '2026-10-08', numero: 'BL-TJ-0912', titre: 'BULLETIN DE LIVRAISON',
  texte: [
    'Commandé : 30 vestes de ski, modèle Chasseral.',
    'Livré : 25 vestes. Les 5 vestes manquantes sont en rupture de stock ; elles ne seront pas livrées cette saison.',
    'Marchandise reçue et contrôlée : M. Brunner.',
  ],
});

// Facture 3 : prix de 32.00 au lieu des 28.00 de l'offre.
const k3 = facture({
  emetteur: alpina, destinataire: brunner, numero: 'A-779', date: '2026-10-12',
  articles: [{ designation: 'Bâtons de ski de fond, carbone', quantite: 40, prixUnitaire: f(32) }],
  mentions: conditions30,
});
const k3o = noteInterne({
  emetteur: alpina, destinataire: brunner, date: '2026-09-15', numero: 'OF-26-118', titre: 'OFFRE',
  texte: ['Bâtons de ski de fond, carbone : 28.00 la paire dès 30 paires.', 'Offre valable jusqu\'au 31.10.2026, acceptée par votre commande CMD-26-044 du 22.09.2026.'],
});

// Facture 4 : erreur d'addition (2'600.00 au lieu de 2'500.00).
const k4f = facture({
  emetteur: montagne, destinataire: brunner, numero: 'ME-310', date: '2026-10-15',
  articles: [
    { designation: 'Gants de ski', quantite: 50, prixUnitaire: f(24) },
    { designation: 'Casques de ski', quantite: 20, prixUnitaire: f(65) },
  ],
  mentions: conditions30,
});
const k4 = { piece: { ...k4f.piece, totaux: [{ libelle: 'Total à payer', montant: f(2600), fort: true }] } };
const k4b = noteInterne({
  emetteur: montagne, destinataire: brunner, date: '2026-10-15', numero: 'BL-ME-310', titre: 'BULLETIN DE LIVRAISON',
  texte: ['Livré : 50 paires de gants de ski ; 20 casques de ski.', 'Marchandise reçue et contrôlée : M. Brunner.'],
});

// Facture 5 : remise de 10 % convenue, oubliée.
const k5 = facture({
  emetteur: textiles, destinataire: brunner, numero: 'TJ-0930', date: '2026-10-20',
  articles: [{ designation: 'Bonnets en laine', quantite: 60, prixUnitaire: f(15) }],
  mentions: conditions30,
});
const k5c = noteInterne({
  emetteur: brunner, destinataire: textiles, date: '2026-10-06', numero: 'CMD-26-047', titre: 'BON DE COMMANDE',
  texte: ['Conditions convenues par téléphone le 05.10.2026 avec M. Schaller : remise de 10 % pour toute commande de plus de 50 pièces.'],
  lignes: [{ designation: 'Bonnets en laine', quantite: '60', prixUnitaire: f(15), montant: f(900) }],
  totaux: [{ libelle: 'Total avant remise', montant: f(900), fort: true }],
});

// Facture 6 : la facture A-771 envoyée une seconde fois.
const k6 = facture({
  emetteur: alpina, destinataire: brunner, numero: 'A-771', date: '2026-10-05',
  articles: [{ designation: 'Skis de fond classiques, avec fixations', quantite: 20, prixUnitaire: f(180) }],
  mentions: conditions30,
});

// Notes de crédit reçues après les réclamations.
const k7 = noteCredit({
  emetteur: textiles, destinataire: brunner, numero: 'NC-TJ-0912', date: '2026-10-26',
  reference: 'facture TJ-0912 du 08.10.2026', motif: 'Suite à votre réclamation : 5 vestes facturées mais non livrées.',
  articles: [{ designation: 'Vestes de ski, modèle Chasseral, non livrées', quantite: 5, prixUnitaire: f(95) }],
});
const k8 = noteCredit({
  emetteur: alpina, destinataire: brunner, numero: 'NC-A-779', date: '2026-10-27',
  reference: 'facture A-779 du 12.10.2026', motif: "Suite à votre réclamation : prix de l'offre OF-26-118 (28.00 au lieu de 32.00).",
  articles: [{ designation: 'Différence de prix sur les bâtons de ski de fond', quantite: 40, prixUnitaire: f(4) }],
});
const k9 = noteCredit({
  emetteur: montagne, destinataire: brunner, numero: 'NC-ME-310', date: '2026-10-28',
  reference: 'facture ME-310 du 15.10.2026', motif: "Suite à votre réclamation : erreur d'addition du total de la facture.",
  articles: [{ designation: "Correction du total (2'500.00 au lieu de 2'600.00)", prixUnitaire: f(100) }],
});
const k10 = noteCredit({
  emetteur: textiles, destinataire: brunner, numero: 'NC-TJ-0930', date: '2026-10-29',
  reference: 'facture TJ-0930 du 20.10.2026', motif: 'Suite à votre réclamation : remise de 10 % convenue pour plus de 50 pièces.',
  articles: [{ designation: "Remise de 10 % sur 900.00", prixUnitaire: f(90) }],
});

const facturesBrunner = [
  { numero: '1', piece: k1.piece, documents: [k1c.piece, k1b.piece], attendu: 'conforme' as MotifTri, lignes: s('4200', '2000', 3600),
    explication: 'Quantité, prix et total correspondent à la commande et au bulletin de livraison : la facture est visée et comptabilisée.' },
  { numero: '2', piece: k2.piece, documents: [k2b.piece], attendu: 'quantite' as MotifTri, lignes: s('4200', '2000', 2850),
    explication: '30 vestes facturées, 25 livrées : on réclame les 5 vestes au fournisseur, qui envoie une note de crédit de 475.00.' },
  { numero: '3', piece: k3.piece, documents: [k3o.piece], attendu: 'prix' as MotifTri, lignes: s('4200', '2000', 1280),
    explication: "L'offre acceptée fixe 28.00 la paire, la facture compte 32.00 : on réclame 40 × 4.00 = 160.00." },
  { numero: '4', piece: k4.piece, documents: [k4b.piece], attendu: 'calcul' as MotifTri, lignes: s('4200', '2000', 2600),
    explication: "50 × 24.00 = 1'200.00 et 20 × 65.00 = 1'300.00 : le total est 2'500.00, pas 2'600.00. On réclame 100.00." },
  { numero: '5', piece: k5.piece, documents: [k5c.piece], attendu: 'deduction' as MotifTri, lignes: s('4200', '2000', 900),
    explication: 'La commande dit 10 % de remise au-delà de 50 pièces ; la facture ne la déduit pas. On réclame 90.00.' },
  { numero: '6', piece: k6.piece, documents: [], attendu: 'doublon' as MotifTri,
    explication: 'Même numéro A-771 que la facture 1 : on écarte ce second envoi, sinon la dette serait comptée deux fois.' },
];
const notesBrunner = [
  // Correction de la facture : diminution des achats, 4200 ; 4209 admis en variante (décision de l'enseignant du 03.12.2026).
  { numero: '7', piece: k7.piece, lignes: s('2000', '4200', 475), variantes: [s('2000', '4209', 475)] },
  { numero: '8', piece: k8.piece, lignes: s('2000', '4200', 160), variantes: [s('2000', '4209', 160)] },
  { numero: '9', piece: k9.piece, lignes: s('2000', '4200', 100), variantes: [s('2000', '4209', 100)] },
  // Remise obtenue : 4209 (4200 admis en variante, décision du 29.11.2026).
  { numero: '10', piece: k10.piece, lignes: s('2000', '4209', 90), variantes: [s('2000', '4200', 90)] },
];

/**
 * Factures d'achat à contrôler (2ème CFC, facturation et paiements) : six factures comparées à la commande, au
 * bulletin de livraison ou à l'offre (une conforme, quatre écarts, un doublon), puis comptabilisées telles que reçues,
 * avec les notes de crédit obtenues après réclamation. Dettes fournisseurs au 31.10 : 10'405.00 (Alpina 4'720.00,
 * Textiles du Jura 3'185.00, Montagne Équipement 2'500.00).
 */
export const facturesSportBrunner: Exercice = {
  id: 'entreprise-cfc2-sport-brunner-factures-a-controler',
  titre: 'Sport Brunner — les factures à contrôler',
  entreprise: true,
  parcours: 'cfc2',
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Contrôle des factures', 'Bulletin de livraison', 'Réclamation', 'Note de crédit', 'Doublon'],
  raisonSociale: 'Sport Brunner',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Ouvrez d'abord la fiche « Contrôle des factures » : comparez chaque facture avec ses documents joints et dites ce " +
    "que vous constatez. Le journal s'ouvre quand le contrôle est juste. Comptabilisez alors les factures telles " +
    "qu'elles ont été reçues (sauf le doublon), puis les notes de crédit 7 à 10 envoyées par les fournisseurs après vos " +
    "réclamations, en indiquant le numéro du document dans la liste comme numéro de pièce. À la fin, contrôlez dans la " +
    "balance que les dettes fournisseurs montrent 10'405.00. La TVA est laissée de côté ; le bouclement n'est pas demandé.",
  situation:
    "Marco Brunner tient Sport Brunner, un magasin d'articles de sport au Grand-Lancy. En octobre, il prépare la saison " +
    "d'hiver : skis de fond, bâtons, vestes, gants, casques et bonnets arrivent de trois fournisseurs.\n\n" +
    "Dans son entreprise, aucune facture n'est comptabilisée sans avoir été contrôlée : on la compare avec la commande, " +
    "le bulletin de livraison signé à la réception ou l'offre acceptée, et on refait les calculs. Une facture juste " +
    "reçoit le visa « bon à payer » ; une erreur fait l'objet d'une réclamation, et le fournisseur envoie une note de " +
    "crédit. M. Brunner vous confie les six factures d'octobre, puis les notes de crédit reçues à la fin du mois.",
  operations: [
    ...facturesBrunner.filter((x) => x.lignes).map((x) => ({ numero: x.numero, date: x.piece.date, texte: texteDePiece(x.piece), piece: x.piece })),
    ...notesBrunner.map((x) => ({ numero: x.numero, date: x.piece.date, texte: texteDePiece(x.piece), piece: x.piece })),
  ],
  ouvertureActif: montants({ '1000': 1500, '1020': 30000, '1200': 40000, '1510': 20000 }),
  ouverturePassif: montants({ '2800': 91500 }),
  mode: 'entrainement',
  parametres: {
    ...parametresBase,
    genreTri: 'factures',
    tri: facturesBrunner.map((x) => ({ numero: x.numero, date: x.piece.date, piece: x.piece, documents: x.documents, attendu: x.attendu, explication: x.explication })),
  },
  corrige: [
    ...facturesBrunner.filter((x) => x.lignes).map((x) => ({ piece: x.numero, lignes: x.lignes! })),
    ...notesBrunner.map((x) => ({ piece: x.numero, lignes: x.lignes, ...(x.variantes ? { variantes: x.variantes } : {}) })),
  ],
};

// ───────────────────────── Les salaires du mois (option Finances) ─────────────────────────

const salon = { nom: 'Salon Ferreira', adresse: ['Rue de la Terrassière 27', '1207 Genève'] };
const compteSalon = 'CH71 0000 4471 6618 2093 4';
const lucas = { nom: 'M. Lucas Bersier', adresse: ['Rue du Clos 5', '1207 Genève'] };
const chloe = { nom: 'Mme Chloé Dubuis', adresse: ['Avenue de Frontenex 30', '1207 Genève'] };

const p1 = quittance({
  emetteur: salon, date: '2026-11-12', numero: 'Q-11', titre: 'QUITTANCE — AVANCE SUR SALAIRE',
  texte: ['Je soussigné, Lucas Bersier, reconnais avoir reçu en espèces une avance sur mon salaire de novembre.'],
  montant: f(400), mentions: ['Signé : L. Bersier'],
});
const p2 = noteInterne({
  emetteur: salon, destinataire: lucas, date: '2026-11-30', numero: 'S-11-1', titre: 'SALAIRE DE NOVEMBRE 2026 — LUCAS BERSIER',
  texte: [
    'Coiffeur, engagé au mois. Calculez les retenues AVS/AI/APG et AC aux taux de la fiche du personnel, puis le ' +
      'salaire net. Le salaire net est viré par la banque le 30.11.2026.',
  ],
  lignes: [
    { designation: 'Salaire mensuel brut', montant: f(4800) },
    { designation: './. Retenue LPP selon le certificat de la caisse de pension', montant: f(210) },
    { designation: './. Avance en espèces du 12.11.2026', montant: f(400) },
  ],
});
const p3 = noteInterne({
  emetteur: salon, destinataire: chloe, date: '2026-11-30', numero: 'H-11', titre: 'RELEVÉ DES HEURES — NOVEMBRE 2026 — CHLOÉ DUBUIS',
  texte: [
    'Coiffeuse, payée à l\'heure : 28.50 de l\'heure. Heures visées par Mme Ferreira. Calculez le salaire brut, les ' +
      'retenues et le salaire net, viré par la banque le 30.11.2026.',
    // Heures seulement, sans montant : le salaire brut reste à calculer.
    'Semaine du 02.11 au 07.11 : 22 heures.',
    'Semaine du 09.11 au 14.11 : 24 heures.',
    'Semaine du 16.11 au 21.11 : 22 heures.',
    'Semaine du 23.11 au 28.11 : 24 heures.',
    'Total du mois : 92 heures.',
  ],
  mentions: ['Retenue LPP selon le certificat de la caisse de pension : 85.00.'],
});
const p4 = noteInterne({
  emetteur: salon, date: '2026-11-30', numero: 'NI-11', titre: "CHARGES SOCIALES DE L'EMPLOYEUR — NOVEMBRE 2026",
  texte: [
    "Calculez la part de l'employeur sur les salaires bruts de novembre et comptabilisez-la : AVS/AI/APG et AC au même " +
      'taux que les employés ; LPP du même montant que la part des employés ; allocations familiales 2,4 % des salaires ' +
      "bruts, à la charge de l'employeur seul.",
  ],
  mentions: ['Signé : A. Ferreira'],
});
const p5 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: salon, compte: compteSalon, date: '2026-12-10',
  operations: [{ designation: 'Caisse de compensation AVS, facture des cotisations AVS/AI/APG et AC de novembre (parts employés et employeur)', montant: f(950) }] });
const p6 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: salon, compte: compteSalon, date: '2026-12-10',
  operations: [{ designation: 'Caisse de pension des métiers de la coiffure, facture des cotisations LPP de novembre (parts employés et employeur)', montant: f(590) }] });
const p7 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: salon, compte: compteSalon, date: '2026-12-10',
  operations: [{ designation: "Caisse d'allocations familiales, facture des cotisations de novembre", montant: f(178.15) }] });

// Retenues arrondies aux 5 centimes, employé par employé. Lucas : AVS 254.40, AC 52.80. Chloé : 92 × 28.50 = 2'622.00,
// AVS 138.95, AC 28.85. Employeur : AVS et AC 475.00, LPP 295.00, ALFA 2,4 % de 7'422.00 = 178.15.
const piecesFerreira: Controle[] = [
  { piece: p1.piece, texte: 'Avance en espèces à Lucas Bersier', lignes: s('1140', '1000', 400) },
  { piece: p2.piece, texte: 'Salaire de novembre de Lucas Bersier', lignes: [D('5200', 4800), C('2170', 307.2), C('2171', 210), C('1140', 400), C('1020', 3882.8)] },
  { piece: p3.piece, texte: 'Salaire de novembre de Chloé Dubuis', lignes: [D('5200', 2622), C('2170', 167.8), C('2171', 85), C('1020', 2369.2)] },
  { piece: p4.piece, texte: "Charges sociales de l'employeur", lignes: [D('5270', 948.15), C('2170', 475), C('2171', 295), C('2172', 178.15)] },
  { piece: p5.piece, texte: 'Paiement à la caisse de compensation', lignes: s('2170', '1020', 950) },
  { piece: p6.piece, texte: 'Paiement à la caisse de pension', lignes: s('2171', '1020', 590) },
  { piece: p7.piece, texte: "Paiement à la caisse d'allocations familiales", lignes: s('2172', '1020', 178.15) },
];

/**
 * Salaires de novembre d'un salon de coiffure (option Finances) : un employé au mois avec avance, une employée à
 * l'heure, charges de l'employeur, paiement des trois caisses. Contrôle : 2170 950.00, 2171 590.00 et 2172 178.15
 * avant les paiements, soldés ensuite ; banque 27'029.85.
 */
export const salairesSalonFerreira: Exercice = {
  id: 'entreprise-cfc2-salon-ferreira-salaires',
  titre: 'Salon Ferreira — les salaires de novembre',
  entreprise: true,
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 2,
  sujets: ['Salaires', 'Salaire horaire', 'Avance sur salaire', "Charges sociales de l'employeur", 'Assurances sociales'],
  raisonSociale: 'Salon Ferreira',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Comptabilisez les sept pièces dans l'ordre, en indiquant le numéro de la pièce dans la liste (1 à 7) comme numéro " +
    "de pièce. Les montants des retenues ne sont pas donnés : calculez-les avec la fiche du personnel, en vous aidant " +
    "de la fiche « Décompte de salaire », et arrondissez chaque retenue aux 5 centimes. Avant de comptabiliser les " +
    "paiements 5 à 7, contrôlez dans la balance que les comptes Dette AVS, Dette LPP et Dette ALFA montrent les montants " +
    "facturés par les caisses ; après les paiements, ils doivent être soldés. La TVA est laissée de côté ; le " +
    "bouclement n'est pas demandé.",
  situation:
    "Ana Ferreira tient le Salon Ferreira, un salon de coiffure aux Eaux-Vives. Elle emploie deux personnes. Jusqu'ici, " +
    "sa fiduciaire préparait les salaires ; depuis novembre, c'est vous qui les calculez et les comptabilisez.\n\n" +
    "Fiche du personnel :\n" +
    "• Lucas Bersier, coiffeur, engagé au mois : salaire brut 4'800.00 ; retenue LPP 210.00 selon le certificat de la " +
    "caisse de pension.\n" +
    "• Chloé Dubuis, coiffeuse, payée à l'heure : 28.50 de l'heure, selon le relevé des heures du mois ; retenue LPP " +
    "85.00.\n" +
    "• Taux de l'année : AVS/AI/APG 5,3 % et AC 1,1 %, retenus sur le salaire brut et payés aussi par l'employeur au " +
    "même taux ; LPP payée par l'employeur pour le même montant que l'employé ; allocations familiales 2,4 % des " +
    "salaires bruts, à la charge de l'employeur seul.\n\n" +
    "Chaque caisse envoie sa facture au début du mois suivant ; Mme Ferreira la paie par e-banking après l'avoir " +
    "comparée avec la comptabilité.",
  operations: piecesFerreira.map((c, i) => ({ numero: String(i + 1), date: c.piece.date, texte: c.texte, piece: c.piece })),
  ouvertureActif: montants({ '1000': 2000, '1020': 35000, '1510': 28000 }),
  ouverturePassif: montants({ '2000': 1500, '2800': 63500 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, ficheSalaire: true },
  corrige: piecesFerreira.map((c, i) => ({ piece: String(i + 1), lignes: c.lignes })),
};

// ───────────────────────── Le décompte TVA du trimestre (option Finances) ─────────────────────────

const fromagerie = { nom: 'Fromagerie Vuagnat', adresse: ['Halles de Rive, Boulevard Helvétique 29', '1207 Genève'] };
const compteFromagerie = 'CH38 0000 4471 3350 8127 6';
const v1 = noteInterne({
  emetteur: fromagerie, date: '2026-09-30', numero: 'TVA-3', titre: 'DÉCOMPTE TVA — 3e TRIMESTRE 2026',
  texte: [
    'Période du 01.07.2026 au 30.09.2026, méthode effective. Remplissez le formulaire de décompte de l\'AFC d\'après ' +
      "les comptes, puis virez l'impôt préalable sur la TVA due et portez le solde en dette envers l'AFC.",
  ],
  mentions: ['Délai de remise et de paiement : 30.11.2026.'],
});
const v2 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: fromagerie, compte: compteFromagerie, date: '2026-11-25',
  operations: [{ designation: 'Administration fédérale des contributions, TVA, décompte du 3e trimestre 2026', montant: f(721.2) }] });

/**
 * Décompte TVA d'un trimestre (option Finances) : écritures récapitulatives déjà passées (ventes à 2,6 % et 8,1 %,
 * achats, investissement, électricité, loyer sans TVA) ; l'élève remplit le formulaire de l'AFC, vire l'impôt préalable
 * (1170 1'584.00, 1171 874.80) et le solde (2205 721.20), puis le paie. Comptes 1170, 1171, 2200 et 2205 soldés.
 */
export const tvaFromagerieVuagnat: Exercice = {
  id: 'entreprise-cfc2-fromagerie-vuagnat-decompte-tva',
  titre: 'Fromagerie Vuagnat — le décompte TVA du 3e trimestre',
  entreprise: true,
  niveau: 'CFC2',
  filiere: 'CFC',
  difficulte: 2,
  sujets: ['TVA', 'Décompte TVA', 'Formulaire AFC', 'Impôt préalable', 'Taux réduit'],
  raisonSociale: 'Fromagerie Vuagnat',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Les pièces R1 à R8, en tête du journal, résument le 3e trimestre. Ouvrez d'abord la balance et l'écran TVA : " +
    "remplissez le formulaire de décompte de l'AFC d'après les comptes. Comptabilisez ensuite le décompte au 30.09 " +
    "(pièce 1 : virement de l'impôt préalable sur la TVA due, solde en dette envers l'AFC), puis le paiement (pièce 2). " +
    "À la fin, contrôlez dans la balance que les comptes d'impôt préalable, TVA due et Dettes AFC sont soldés. Les " +
    "montants sont comptabilisés au net (hors TVA) ; le bouclement n'est pas demandé.",
  situation:
    "Jeanne Vuagnat tient la Fromagerie Vuagnat, aux Halles de Rive. Elle vend des fromages au comptoir, et propose " +
    "aussi un service traiteur et une petite cave à vins. Elle est assujettie à la TVA selon la méthode effective et " +
    "établit son décompte chaque trimestre.\n\n" +
    "Les fromages sont des denrées alimentaires, au taux réduit de 2,6 % ; le service traiteur (buffets préparés et " +
    "servis chez le client) et les vins sont au taux normal de 8,1 %. Le loyer du magasin n'est pas soumis à la TVA.\n\n" +
    "Le trimestre est comptabilisé : chaque vente et chaque achat a été enregistré avec sa TVA, au net. Mme Vuagnat " +
    "vous demande de préparer le décompte à remettre à l'AFC et de comptabiliser son paiement.",
  operations: [
    { numero: '1', date: '2026-09-30', texte: 'Décompte TVA du 3e trimestre 2026', piece: v1.piece },
    { numero: '2', date: '2026-11-25', texte: 'Paiement de la TVA du 3e trimestre', piece: v2.piece },
  ],
  ecrituresAutomatiques: [
    { date: '2026-09-30', piece: 'R1', libelle: 'Ventes de fromages au comptoir, TVA 2,6 %', lignes: [D('1020', 61560), C('3200', 60000), C('2200', 1560)] },
    { date: '2026-09-30', piece: 'R2', libelle: 'Ventes du traiteur et de vins, TVA 8,1 %', lignes: [D('1020', 21620), C('3200', 20000), C('2200', 1620)] },
    { date: '2026-09-30', piece: 'R3', libelle: 'Achats de fromages, TVA 2,6 %', lignes: [D('4200', 36000), D('1170', 936), C('2000', 36936)] },
    { date: '2026-09-30', piece: 'R4', libelle: 'Achats de vins, TVA 8,1 %', lignes: [D('4200', 8000), D('1170', 648), C('2000', 8648)] },
    { date: '2026-09-30', piece: 'R5', libelle: 'Achat d\'une vitrine réfrigérée, TVA 8,1 %', lignes: [D('1510', 9000), D('1171', 729), C('2010', 9729)] },
    { date: '2026-09-30', piece: 'R6', libelle: "Factures d'électricité du trimestre, TVA 8,1 %", lignes: [D('6400', 1800), D('1171', 145.8), C('2010', 1945.8)] },
    { date: '2026-09-30', piece: 'R7', libelle: 'Loyers du magasin, juillet à septembre, sans TVA', lignes: s('6000', '1020', 7500) },
    { date: '2026-09-30', piece: 'R8', libelle: 'Paiements des fournisseurs de marchandises', lignes: s('2000', '1020', 45584) },
  ],
  ouvertureActif: montants({ '1000': 3000, '1020': 40000, '1200': 25000, '1510': 20000 }),
  ouverturePassif: montants({ '2000': 15000, '2800': 73000 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, tvaMethode: 'net', formulaireTva: true },
  corrige: [
    // Écriture composée ; les trois écritures simples 2200/1170, 2200/1171 et 2200/2205 sous la pièce 1 sont équivalentes.
    { piece: '1', lignes: [D('2200', 3180), C('1170', 1584), C('1171', 874.8), C('2205', 721.2)] },
    { piece: '2', lignes: s('2205', '1020', 721.2) },
  ],
};

/** Exercices « Comme en entreprise », dans l'ordre des années. */
export const exercicesEntreprise: Exercice[] = [releveVeloGillieron, inventairesPapeterieBonnet, boiteLibrairieMendes, clotureFleursRochat, clotureEpicerieLachat, marchandisesComptoirBerthoud, facturesSportBrunner, salairesSalonFerreira, tvaFromagerieVuagnat];
