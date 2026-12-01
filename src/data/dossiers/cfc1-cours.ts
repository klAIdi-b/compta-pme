// Dossier de 1ère CFC repris des cours de l'enseignant (manuel CREME, vol. 1, Partie IV, fiche 10 : classer les
// factures d'une boutique en charges et produits), transformé : entreprise genevoise fictive, noms, montants et
// documents changés, corrigé recalculé (lot B, choix de l'enseignant du 01.12.2026). TVA laissée de côté.
import { avisBancaire, facture, ticket } from '../../engine/pieces';
import { BANQUE, C, construireDossier, D, f, S } from './outils';

const boutique = { nom: 'Mode Marchand', adresse: ['Rue du Lac 14', '1207 Genève'] };
const compteBoutique = 'CH62 0000 4471 3318 2046 7';
const atelier = { nom: 'Atelier Textile Lémanique SA', adresse: ['Chemin du Pont-du-Centenaire 110', '1228 Plan-les-Ouates'] };
const hotel = { nom: 'Hôtel des Tilleuls', adresse: ['Quai Gustave-Ador 40', '1207 Genève'] };
const club = { nom: 'Club de patinage des Eaux-Vives', adresse: ['Case postale 512', '1211 Genève 6'] };

const b1 = facture({
  emetteur: atelier, destinataire: boutique, numero: 'ATL-26-118', date: '2026-01-06',
  articles: [
    { designation: 'Pulls en laine mérinos', quantite: 40, prixUnitaire: f(95) },
    { designation: 'Pantalons en velours', quantite: 30, prixUnitaire: f(70) },
  ],
  mentions: ['Payable à 30 jours net.'],
});
const b2 = facture({
  emetteur: boutique, destinataire: hotel, numero: 'MM-2026-004', date: '2026-01-12',
  articles: [
    { designation: 'Chemises blanches pour le personnel de réception', quantite: 20, prixUnitaire: f(65) },
    { designation: 'Gilets sans manches', quantite: 20, prixUnitaire: f(85) },
  ],
  mentions: ['Payable à 30 jours.', `IBAN ${compteBoutique}`],
});
const b3 = facture({
  emetteur: { nom: 'Énergie Léman Services', adresse: ['Route du Bois-des-Frères 50', '1219 Le Lignon'] },
  destinataire: boutique, numero: 'EL-7742051', date: '2026-01-20',
  articles: [{ designation: "Acompte d'électricité du magasin, janvier 2026", prixUnitaire: f(380) }],
  mentions: ['Payable dans les 30 jours.'],
});
const b4 = facture({
  emetteur: { nom: 'Affiches & Vitrines Sàrl', adresse: ['Rue de la Terrassière 21', '1207 Genève'] },
  destinataire: boutique, numero: 'AV-26-031', date: '2026-01-26',
  articles: [{ designation: 'Affichage et habillage de la vitrine pour les soldes de janvier', prixUnitaire: f(1200) }],
  mentions: ['Payable à 30 jours.'],
});
const b5 = facture({
  emetteur: boutique, destinataire: club, numero: 'MM-2026-009', date: '2026-02-04',
  articles: [
    { designation: 'Sweat-shirts brodés aux couleurs du club', quantite: 60, prixUnitaire: f(55) },
    { designation: 'Remise de fidélité', prixUnitaire: f(-300) },
  ],
  mentions: ['Payable à 30 jours.', `IBAN ${compteBoutique}`],
});
const b6 = facture({
  emetteur: boutique, destinataire: { nom: 'M. Daniel Weber', adresse: ['Hôtel des Tilleuls, chambre 214', '1207 Genève'] },
  numero: 'MM-2026-012', date: '2026-02-14',
  articles: [
    { designation: 'Jeans', quantite: 2, prixUnitaire: f(120) },
    { designation: 'Robe en lin', quantite: 1, prixUnitaire: f(260) },
  ],
  mentions: ['Montant payé par carte bancaire le 14.02.2026 ; versé sur le compte bancaire de la boutique le même jour.'],
});
const b7 = facture({
  emetteur: { nom: 'Assurances du Rhône SA', adresse: ['Boulevard Helvétique 9', '1205 Genève'] },
  destinataire: boutique, numero: 'AR-2026-55810', date: '2026-02-18',
  articles: [{ designation: 'Prime annuelle 2026, assurance responsabilité civile et vol du magasin', prixUnitaire: f(860) }],
  mentions: ['Payable à 30 jours.'],
});
const b8 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: boutique, compte: compteBoutique, date: '2026-02-27',
  operations: [
    { designation: 'Loyer de janvier, Régie des Eaux-Vives (paiement en retard)', montant: f(2400) },
    { designation: 'Loyer de février, Régie des Eaux-Vives', montant: f(2400) },
  ] });
const b9 = facture({
  emetteur: { nom: 'TéléLéman Sàrl', adresse: ['Avenue de France 61', '1202 Genève'] },
  destinataire: boutique, numero: 'TL-0226-3381', date: '2026-02-28',
  articles: [{ designation: 'Abonnement téléphone et Internet, février 2026', prixUnitaire: f(129) }],
  mentions: ['Payable dans les 20 jours.'],
});
const b10 = ticket({
  emetteur: boutique, date: '2026-02-28', titre: 'RAPPORT DE CAISSE — VENTES DU 02 AU 28.02', numero: 'Z-008',
  articles: [
    { designation: 'Pulls et gilets', montant: f(3240) },
    { designation: 'Pantalons et jupes', montant: f(2810) },
    { designation: 'Accessoires', montant: f(3630) },
  ],
  mentions: ['Encaissements en espèces.'],
});
const b11 = avisBancaire({ sens: 'debit', banque: BANQUE, titulaire: boutique, compte: compteBoutique, date: '2026-03-04',
  operations: [{ designation: 'Paiement à Atelier Textile Lémanique SA — facture ATL-26-118', montant: b1.ttc }] });

export const dossierModeMarchand = construireDossier(
  {
    id: 'dossier-cfc1-mode-marchand',
    titre: 'Mode Marchand — dossier de pièces, charges et produits',
    niveau: 'CFC1',
    filiere: 'CFC',
    difficulte: 1,
    sujets: ['Factures reçues et envoyées', 'Achats et ventes de marchandises', "Charges d'exploitation", 'Bouclement'],
    raisonSociale: 'Mode Marchand',
    formeJuridique: 'raison individuelle',
    debut: '2026-01-01',
    fin: '2026-12-31',
    introduction:
      "Pour cet exercice, la TVA est laissée de côté. Pour chaque pièce, demandez-vous d'abord si elle vient d'un fournisseur (une charge, un achat) ou si la boutique " +
      "l'a établie pour un client (un produit, une vente). Comptabilisez les onze pièces, puis passez les écritures de " +
      "bouclement au 31.12.2026 (aucune autre opération jusqu'à cette date).",
    situation:
      "Sofia Marchand tient Mode Marchand, une boutique de vêtements de la rue du Lac, aux Eaux-Vives. Elle y travaille " +
      "seule : pulls, pantalons, robes et accessoires, achetés à un atelier textile de Plan-les-Ouates. Elle habille aussi " +
      "le personnel de quelques hôtels et les membres d'un club de sport du quartier.\n\n" +
      "Elle vous remet toutes les factures qu'elle a reçues ou envoyées en janvier et en février, son rapport de caisse " +
      "et deux avis de sa banque, dont le dernier date du début du mois de mars. Elle veut savoir si sa boutique a gagné de l'argent depuis le début de l'année.",
    ouvertureActif: { '1000': f(2500), '1020': f(14000), '1100': f(3200), '1200': f(18000), '1510': f(22000) },
    ouverturePassif: { '2000': f(6500), '2800': f(53200) },
    parametres: { corrigerBouclement: true },
  },
  [
    { date: '2026-01-06', piece: b1.piece, lignes: S('4200', '2000', b1.ttc) },
    { date: '2026-01-12', piece: b2.piece, lignes: S('1100', '3200', b2.ttc) },
    { date: '2026-01-20', piece: b3.piece, lignes: S('6400', '2010', b3.ttc) },
    { date: '2026-01-26', piece: b4.piece, lignes: S('6600', '2010', b4.ttc), variantes: [S('6700', '2010', b4.ttc)] },
    // Remise au net (comme la facture) ; la vente au brut puis la remise en 3209 est admise (expert-comptable, 01.12.2026).
    {
      date: '2026-02-04', piece: b5.piece, lignes: S('1100', '3200', b5.ttc),
      variantes: [
        [D('1100', b5.ttc), D('3209', f(300)), C('3200', f(3300))],
        [D('1100', f(3300)), C('3200', f(3300)), D('3209', f(300)), C('1100', f(300))],
      ],
    },
    { date: '2026-02-14', piece: b6.piece, lignes: S('1020', '3200', b6.ttc) },
    { date: '2026-02-18', piece: b7.piece, lignes: S('6300', '2010', b7.ttc) },
    { date: '2026-02-27', piece: b8.piece, lignes: S('6000', '1020', b8.total) },
    // Abonnement : 6500 et 6700 admis (règle du cours).
    { date: '2026-02-28', piece: b9.piece, lignes: S('6510', '2010', b9.ttc), variantes: [S('6500', '2010', b9.ttc), S('6700', '2010', b9.ttc)] },
    { date: '2026-02-28', piece: b10.piece, lignes: S('1000', '3200', b10.ttc) },
    { date: '2026-03-04', piece: b11.piece, lignes: S('2000', '1020', b11.total) },
  ],
);
