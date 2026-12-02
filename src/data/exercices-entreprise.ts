// Exercices « Comme en entreprise » (demande de l'enseignant du 01.12.2026) : la comptabilité telle qu'on la fait au
// bureau, à partir des pièces et avec un contrôle final. Entreprises genevoises fictives. Ces exercices n'apparaissent
// que dans la rubrique « Comme en entreprise » (`entreprise: true`) ; les exercices existants ne changent pas.
import type { Exercice } from '../engine/exercice';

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
    { piece: '10', lignes: s('6900', '1020', 15) },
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

/** Exercices « Comme en entreprise », dans l'ordre des années. */
export const exercicesEntreprise: Exercice[] = [releveVeloGillieron, inventairesPapeterieBonnet];
