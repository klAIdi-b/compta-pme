// Exercices de 1ère CFC repris des cours de l'enseignant (manuel CREME, vol. 1, Partie IV, fiches du chapitre 4
// « bilan » et du chapitre 7 « comptes de bilan »), transformés : entreprises genevoises fictives, noms, montants et
// textes changés, corrigés recalculés (choix de l'enseignant du 01.12.2026, lot A). Lot B (chapitres 10 à 23,
// charges et produits), lot C (chapitres 17, 25 et 30 : journal et cycle complet) et lot D (chapitre 34, pour aller
// plus loin) ajoutés le 01.12.2026.
// Raison individuelle, niveau 1ère CFC.
import type { Exercice } from '../engine/exercice';

const f = (francs: number) => Math.round(francs * 100);
const s = (debit: string, credit: string, francs: number) => [{ debit, credit, montant: f(francs) }];
const D = (compte: string, francs: number) => ({ debit: compte, credit: null, montant: f(francs) });
const C = (compte: string, francs: number) => ({ debit: null, credit: compte, montant: f(francs) });
const montants = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, f(v)]));

const parametresBase = {
  libellesT: 'San/Spb' as const,
  modificationDirecte: false,
  modeBouclement: 'compteDeResultat' as const,
  comptesAjoutes: [] as string[],
  comptesMasques: [] as string[],
};

const CONSIGNE_JOURNAL =
  "Passez ensuite au journal les écritures des opérations ci-dessous, en indiquant le numéro de l'opération comme numéro de pièce.";
const CONSIGNE_FIN =
  "Les opérations ne touchent que des comptes du bilan : contrôlez la balance, puis établissez le bilan final dans " +
  "l'écran Bilan (aucune autre opération jusqu'au 31.12.2026).";

// ───────────────────────── Bilan seul (chapitre 4) ─────────────────────────

/** Bilan d'ouverture seul d'un artisan : classer les comptes, trouver le capital (fiches 04a et 04d). */
export const bilanElectroMorand: Exercice = {
  id: 'exercice-cfc1-electro-service-morand-bilan',
  titre: 'Électro-Service Morand — mon premier bilan',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Bilan', 'Masses du bilan', 'Capital (fortune nette)'],
  raisonSociale: 'Électro-Service Morand',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Ouvrez la fiche « Bilan d'ouverture ». Classez chaque compte dans sa masse du bilan, faites le total de chaque " +
    "masse, puis calculez le capital : c'est la fortune nette, ce qui reste des actifs quand toutes les dettes sont " +
    "remboursées. Il n'y a aucune écriture à passer.",
  situation:
    "Avec Électro-Service Morand, Yann Morand répare des lave-linge, des frigos et des cuisinières chez ses clients, à Vernier et dans les communes " +
    "voisines. Il est propriétaire de son atelier, qu'il a acheté avec une hypothèque.\n\n" +
    "Au 1er janvier, il a fait l'inventaire de tout ce que possède son entreprise et de tout ce qu'elle doit. Il vous " +
    "demande d'en tirer son bilan d'ouverture et de lui dire combien vaut son capital.",
  operations: [],
  ouvertureActif: montants({ '1000': 8500, '1100': 31400, '1510': 46000, '1521': 12800, '1530': 28000, '1540': 14600, '1600': 480000 }),
  ouverturePassif: montants({ '2010': 23700, '2100': 9600, '2401': 290000, '2800': 298000 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['1540'], ficheBilanOuverture: true },
  corrige: [],
};

/** Bilan d'ouverture seul d'un commerce (fiches 04e et 04f). */
export const bilanBijouterieLombard: Exercice = {
  id: 'exercice-cfc1-bijouterie-lombard-bilan',
  titre: "Bijouterie Lombard — le bilan d'un commerce",
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Bilan', 'Masses du bilan', 'Capital (fortune nette)'],
  raisonSociale: 'Bijouterie Lombard',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Ouvrez la fiche « Bilan d'ouverture ». Classez chaque compte dans sa masse du bilan, faites le total de chaque " +
    "masse, puis calculez le capital de Mme Lombard. Il n'y a aucune écriture à passer.",
  situation:
    "Inès Lombard tient la Bijouterie Lombard, à la rue de Rive. Elle vend des bagues, des colliers et des montres, qu'elle " +
    "achète à des grossistes.\n\n" +
    "Au 1er janvier, ses liquidités sont pour un quart en caisse et pour trois quarts sur son compte bancaire. Elle " +
    "doit encore de l'argent à son grossiste en bijoux et au menuisier qui a posé ses vitrines, et elle rembourse un " +
    "emprunt bancaire sur quatre ans. Elle vous demande d'établir son bilan d'ouverture.",
  operations: [],
  ouvertureActif: montants({ '1000': 6000, '1020': 18000, '1100': 27500, '1200': 84000, '1510': 150000, '1521': 12500 }),
  ouverturePassif: montants({ '2000': 64000, '2010': 38000, '2400': 60000, '2800': 136000 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, ficheBilanOuverture: true },
  corrige: [],
};

// ───────────────────────── Comptes de bilan (chapitre 7) ─────────────────────────

/** Entreprise de services : banque à découvert, paiement en nature, reprise d'un véhicule (fiches 04e et 07a). */
export const comptesNettoyagesPittet: Exercice = {
  id: 'exercice-cfc1-nettoyages-pittet-comptes-bilan',
  titre: 'Nettoyages Pittet — comptes de bilan',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ["Bilan d'ouverture", 'Comptes de bilan', 'Banque à découvert', 'Facture comptabilisée ou non'],
  raisonSociale: 'Nettoyages Pittet',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Commencez par la fiche « Bilan d'ouverture » : classez chaque compte dans sa masse et calculez le capital. " +
    `${CONSIGNE_JOURNAL} ${CONSIGNE_FIN}`,
  situation:
    "Avec Nettoyages Pittet, Marc Pittet nettoie des bureaux, des cabinets médicaux et des cages d'escalier à Plainpalais et à la Jonction. Il " +
    "travaille avec des machines de nettoyage professionnelles et se déplace avec une camionnette et une petite voiture de service.\n\n" +
    "Son compte bancaire est à découvert : c'est une dette envers la banque. Il vous confie les opérations du premier " +
    "trimestre : des paiements de clients, un échange de camionnette et quelques achats.",
  operations: [
    { numero: '1', date: '2026-01-07', texte: "Un client vire 2'800.00 sur notre compte bancaire pour régler sa facture." },
    { numero: '2', date: '2026-01-12', texte: "Achat d'un aspirateur industriel, payé en espèces, 1'350.00." },
    { numero: '3', date: '2026-01-20', texte: "La banque paie pour nous une facture déjà comptabilisée de notre fiduciaire, 2'400.00." },
    { numero: '4', date: '2026-02-03', texte: "Un client règle sa facture de 1'100.00 en nous livrant une étagère pour notre dépôt." },
    { numero: '5', date: '2026-02-10', texte: "Un client paie sa facture par virement postal, 1'750.00." },
    { numero: '6', date: '2026-02-18', texte: "Un client règle sa facture en espèces, 1'600.00." },
    { numero: '7', date: '2026-02-25', texte: "Versement de 2'000.00 de la caisse sur notre compte bancaire." },
    { numero: '8', date: '2026-03-09', texte: "Achat à crédit d'une nouvelle camionnette, 26'000.00." },
    { numero: '9', date: '2026-03-09', texte: "Le garage reprend notre ancienne camionnette à sa valeur au bilan, 6'000.00, et diminue d'autant notre dette." },
  ],
  ouvertureActif: montants({ '1000': 3200, '1010': 6400, '1100': 9600, '1500': 7800, '1510': 4500, '1530': 18000 }),
  ouverturePassif: montants({ '2010': 4300, '2100': 7200, '2800': 38000 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, corrigerBouclement: true, ficheBilanOuverture: true },
  corrige: [
    { piece: '1', lignes: s('2100', '1100', 2800) },
    { piece: '2', lignes: s('1500', '1000', 1350) },
    { piece: '3', lignes: s('2010', '2100', 2400) },
    { piece: '4', lignes: s('1510', '1100', 1100) },
    { piece: '5', lignes: s('1010', '1100', 1750) },
    { piece: '6', lignes: s('1000', '1100', 1600) },
    { piece: '7', lignes: s('2100', '1000', 2000) },
    { piece: '8', lignes: s('1530', '2010', 26000) },
    { piece: '9', lignes: s('2010', '1530', 6000) },
  ],
};

/** Commerce : mouvements entre caisse, poste et banque ; 2000 ou 2010 (fiches 04f et 07b). */
export const comptesDroguerieVernet: Exercice = {
  id: 'exercice-cfc1-droguerie-vernet-comptes-bilan',
  titre: 'Droguerie Vernet — comptes de bilan',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ["Bilan d'ouverture", 'Comptes de bilan', 'Liquidités', 'Dettes fournisseurs ou autres dettes'],
  raisonSociale: 'Droguerie Vernet',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Commencez par la fiche « Bilan d'ouverture » : classez chaque compte dans sa masse et calculez le capital. " +
    `${CONSIGNE_JOURNAL} ${CONSIGNE_FIN}`,
  situation:
    "Paul Vernet tient la Droguerie Vernet, à Champel : produits d'entretien, cosmétiques, tisanes. Ses fournisseurs de " +
    "marchandises lui envoient leurs factures en fin de mois ; les autres factures (artisans, matériel) sont des " +
    "autres dettes.\n\n" +
    "Pendant le premier trimestre, il déplace de l'argent entre la caisse, la poste et la banque, paie des factures et " +
    "rembourse une partie de son emprunt. Il vous demande de tenir ses comptes.",
  operations: [
    { numero: '1', date: '2026-01-08', texte: "Paiement en espèces d'une facture déjà comptabilisée d'un fournisseur de marchandises, 950.00." },
    { numero: '2', date: '2026-01-15', texte: "Virement de 1'200.00 du compte postal sur le compte bancaire." },
    { numero: '3', date: '2026-01-26', texte: "Un client vire 2'300.00 sur notre compte bancaire pour régler sa facture." },
    { numero: '4', date: '2026-02-04', texte: "Retrait de 1'500.00 au compte bancaire pour alimenter la caisse." },
    { numero: '5', date: '2026-02-16', texte: "Achat d'un nouveau présentoir pour le magasin, facture payable à 30 jours net, 2'400.00." },
    { numero: '6', date: '2026-03-02', texte: "Paiement en espèces de la facture déjà comptabilisée d'un électricien, 780.00." },
    { numero: '7', date: '2026-03-31', texte: "La banque débite notre compte bancaire de 5'000.00 pour le remboursement partiel de l'emprunt à long terme." },
  ],
  ouvertureActif: montants({ '1000': 2150, '1010': 5300, '1020': 18400, '1100': 4900, '1200': 22600, '1510': 36000 }),
  ouverturePassif: montants({ '2000': 7800, '2010': 3650, '2400': 30000, '2800': 47900 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, corrigerBouclement: true, ficheBilanOuverture: true },
  corrige: [
    { piece: '1', lignes: s('2000', '1000', 950) },
    { piece: '2', lignes: s('1020', '1010', 1200) },
    { piece: '3', lignes: s('1020', '1100', 2300) },
    { piece: '4', lignes: s('1000', '1020', 1500) },
    { piece: '5', lignes: s('1510', '2010', 2400) },
    { piece: '6', lignes: s('2010', '1000', 780) },
    { piece: '7', lignes: s('2400', '1020', 5000) },
  ],
};

/** Artisan : prêt d'un proche (2010 ou 2500, décision du 01.12.2026), apport en caisse (fiches 04d et 07c). */
export const comptesCordonnerieBaud: Exercice = {
  id: 'exercice-cfc1-cordonnerie-baud-comptes-bilan',
  titre: 'Cordonnerie Baud — comptes de bilan',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ["Bilan d'ouverture", 'Comptes de bilan', 'Prêt et apport', 'Facture comptabilisée ou non'],
  raisonSociale: 'Cordonnerie Baud',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Commencez par la fiche « Bilan d'ouverture » : classez chaque compte dans sa masse et calculez le capital. " +
    `${CONSIGNE_JOURNAL} ${CONSIGNE_FIN} Au bouclement, si le compte privé a un solde, virez-le au capital.`,
  situation:
    "Léa Baud répare des chaussures, des sacs et des ceintures dans son atelier de Carouge, la Cordonnerie Baud. Elle travaille avec des " +
    "machines à coudre le cuir et un outillage de cordonnier.\n\n" +
    "Pour équiper son atelier, elle emprunte de l'argent à un ami et met un peu de son argent personnel dans " +
    "l'entreprise. Elle vous confie les opérations du premier trimestre.",
  operations: [
    { numero: '1', date: '2026-01-06', texte: "Retrait de 800.00 au Postomat pour alimenter la caisse de l'entreprise." },
    { numero: '2', date: '2026-01-13', texte: "Achat d'une machine à coudre le cuir, payée en espèces, 1'450.00." },
    { numero: '3', date: '2026-01-27', texte: "Paiement par virement postal d'une facture déjà comptabilisée du réparateur de nos machines, 1'300.00." },
    { numero: '4', date: '2026-02-09', texte: "Achat à crédit d'une armoire pour ranger les chaussures réparées, 680.00." },
    { numero: '5', date: '2026-02-20', texte: "Un ami de Léa Baud prête 8'000.00 à l'entreprise ; le montant est viré sur le compte postal." },
    { numero: '6', date: '2026-03-10', texte: "Des clients règlent sur le compte postal des factures déjà comptabilisées, 2'900.00." },
    { numero: '7', date: '2026-03-24', texte: "Léa Baud apporte 1'000.00 en espèces dans la caisse de l'entreprise." },
  ],
  ouvertureActif: montants({ '1000': 1200, '1010': 5800, '1100': 4600, '1500': 9500, '1510': 2300, '1540': 3400 }),
  ouverturePassif: montants({ '2010': 2100, '2800': 24700 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['1540', '2500'], corrigerBouclement: true, ficheBilanOuverture: true },
  corrige: [
    { piece: '1', lignes: s('1000', '1010', 800) },
    { piece: '2', lignes: s('1500', '1000', 1450) },
    { piece: '3', lignes: s('2010', '1010', 1300) },
    { piece: '4', lignes: s('1510', '2010', 680) },
    { piece: '5', lignes: s('1010', '2010', 8000), variantes: [s('1010', '2500', 8000)] },
    { piece: '6', lignes: s('1010', '1100', 2900) },
    // Apport au capital (théorie de 1ère CFC) ; par le compte privé admis (décision du 01.12.2026).
    { piece: '7', lignes: s('1000', '2800', 1000), variantes: [s('1000', '2850', 1000)] },
  ],
};

// ───────────────────────── Charges et produits (chapitres 10 à 23) ─────────────────────────

const CONSIGNE_BOUCLEMENT =
  `Passez au journal les écritures des opérations ci-dessous, en indiquant le numéro de l'opération comme numéro de ` +
  "pièce. Bouclez ensuite l'exercice au 31.12.2026 (aucune autre opération jusqu'à cette date).";

/** Épicerie : comptes à débiter et à créditer, marchandises, charges, privé, véhicule (fiche 21). */
export const journalEpicerieFerreira: Exercice = {
  id: 'exercice-cfc1-epicerie-ferreira-charges-produits',
  titre: 'Épicerie Ferreira — un mois de charges et de produits',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Achats et ventes de marchandises', "Charges d'exploitation", 'Investissement ou charge', 'Compte privé', 'Bouclement'],
  raisonSociale: 'Épicerie Ferreira',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Pour chaque opération, demandez-vous d'abord quels comptes elle touche, puis lequel est débité et lequel est " +
    `crédité. ${CONSIGNE_BOUCLEMENT}`,
  situation:
    "Ana Ferreira tient l'Épicerie Ferreira, un petit magasin d'alimentation de la rue de Neuchâtel, aux Pâquis. Elle y " +
    "travaille seule : fruits et légumes, produits frais, épicerie de base.\n\n" +
    "Elle vous remet les opérations du mois de mars et vous demande de les comptabiliser. Attention : certaines " +
    "dépenses sont des charges du mois, d'autres des achats qui serviront plusieurs années.",
  operations: [
    { numero: '1', date: '2026-03-03', texte: "Achat à crédit d'un nouveau présentoir à fruits et légumes pour le magasin, 1'850.00." },
    { numero: '2', date: '2026-03-06', texte: "Vente à crédit de paniers garnis à une entreprise du quartier, pour ses employés, 4'650.00." },
    { numero: '3', date: '2026-03-10', texte: "Facture de téléphone et d'Internet à comptabiliser, 168.00." },
    { numero: '4', date: '2026-03-13', texte: 'Ana Ferreira prélève 500.00 dans la caisse pour ses besoins personnels.' },
    { numero: '5', date: '2026-03-16', texte: "Achat à crédit de produits alimentaires chez le grossiste, 22'400.00." },
    { numero: '6', date: '2026-03-20', texte: "Facture de l'assurance responsabilité civile du magasin à comptabiliser, 940.00." },
    { numero: '7', date: '2026-03-25', texte: "Avis de débit du compte postal pour le loyer du magasin, 1'800.00." },
    { numero: '8', date: '2026-03-27', texte: "Achat à crédit d'une camionnette de livraison d'occasion, 18'500.00." },
    { numero: '9', date: '2026-03-31', texte: "Ventes au comptant du mois de mars, encaissées en caisse, 31'600.00." },
  ],
  ouvertureActif: montants({ '1000': 3400, '1010': 6200, '1020': 15000, '1200': 12000, '1510': 16500 }),
  ouverturePassif: montants({ '2000': 8300, '2010': 1200, '2800': 43600 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: s('1510', '2010', 1850) },
    { piece: '2', lignes: s('1100', '3200', 4650) },
    // Abonnement : 6500 et 6700 admis (règle du cours).
    { piece: '3', lignes: s('6510', '2010', 168), variantes: [s('6500', '2010', 168), s('6700', '2010', 168)] },
    { piece: '4', lignes: s('2850', '1000', 500) },
    { piece: '5', lignes: s('4200', '2000', 22400) },
    { piece: '6', lignes: s('6300', '2010', 940) },
    { piece: '7', lignes: s('6000', '1010', 1800) },
    { piece: '8', lignes: s('1530', '2010', 18500) },
    { piece: '9', lignes: s('1000', '3200', 31600) },
  ],
};

/**
 * Caisse enregistreuse 1520 ou 1521, 1510 (installation du magasin) admis aussi ; petit objet (décoration de vitrine)
 * en charge, compte de bilan admis (décisions de l'enseignant du 01.12.2026). Toutes les combinaisons admises sont des variantes de l'écriture composée.
 */
const lignesCaisseDecoration = (caisse: string, decoration: string) => [D(caisse, 1900), D(decoration, 240), C('2010', 2140)];
const variantesCaisseDecoration = ['1520', '1521', '1510']
  .flatMap((caisse) => ['6600', '6700', '1510'].map((decoration) => [caisse, decoration] as const))
  .filter(([caisse, decoration]) => !(caisse === '1520' && decoration === '6600'))
  .map(([caisse, decoration]) => lignesCaisseDecoration(caisse, decoration));

/** Magasin de chaussures : investissement ou charge, écritures composées, rabais obtenu (fiches 23a et 23c). */
export const journalChaussuresRey: Exercice = {
  id: 'exercice-cfc1-chaussures-rey-charges-produits',
  titre: 'Chaussures Rey — investissement ou charge ?',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Investissement ou charge', "Charges d'exploitation", 'Écritures composées', 'Rabais sur un investissement', 'Bouclement'],
  raisonSociale: 'Chaussures Rey',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Pour chaque opération, demandez-vous si la dépense sert plusieurs années (un compte d'actif) ou si elle est " +
    `consommée tout de suite (un compte de charges). Deux opérations touchent plus de deux comptes. ${CONSIGNE_BOUCLEMENT}`,
  situation:
    "Nathalie Rey tient Chaussures Rey, un magasin de chaussures de la rue Saint-Joseph, à Carouge. Elle emploie une " +
    "vendeuse et livre aussi quelques hôtels de la région.\n\n" +
    "En janvier, elle a rénové son magasin : nouvelles étagères, caisse enregistreuse, canapé d'essayage. Elle vous " +
    "demande de comptabiliser les opérations du mois.",
  operations: [
    { numero: '1', date: '2026-01-05', texte: "Facture reçue du menuisier pour de nouvelles étagères, 4'800.00." },
    { numero: '2', date: '2026-01-07', texte: 'Paiement en espèces de la location de deux places de parc pour les clients, devant le magasin, 360.00.' },
    { numero: '3', date: '2026-01-09', texte: "Virement bancaire pour la prime annuelle d'assurance du magasin, 1'150.00." },
    {
      numero: '4',
      date: '2026-01-14',
      texte: "Achat à crédit d'une caisse enregistreuse, 1'900.00, et d'une petite décoration pour la vitrine, 240.00 (une seule facture).",
    },
    { numero: '5', date: '2026-01-16', texte: "Un client paie sur le compte postal une facture déjà comptabilisée, 1'250.00." },
    { numero: '6', date: '2026-01-19', texte: "Vente à crédit de chaussons à un hôtel de la région, 1'680.00." },
    { numero: '7', date: '2026-01-21', texte: 'Le menuisier accorde un rabais de 300.00 pour un léger défaut des étagères (opération 1) ; nous recevons sa note de crédit.' },
    {
      numero: '8',
      date: '2026-01-26',
      texte: "Factures reçues : un canapé d'essayage pour le magasin, 1'350.00, et la réparation du chauffage, 420.00.",
    },
    { numero: '9', date: '2026-01-30', texte: "Virement bancaire du salaire de janvier de la vendeuse, 4'800.00." },
    { numero: '10', date: '2026-01-31', texte: "Ventes au comptant de janvier, encaissées en caisse, 14'700.00." },
  ],
  ouvertureActif: montants({ '1000': 2800, '1010': 4500, '1020': 19000, '1100': 1900, '1200': 48000, '1510': 26000 }),
  ouverturePassif: montants({ '2000': 12400, '2010': 2300, '2800': 87500 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: s('1510', '2010', 4800) },
    { piece: '2', lignes: s('6000', '1000', 360) },
    { piece: '3', lignes: s('6300', '1020', 1150) },
    { piece: '4', lignes: lignesCaisseDecoration('1520', '6600'), variantes: variantesCaisseDecoration },
    { piece: '5', lignes: s('1010', '1100', 1250) },
    { piece: '6', lignes: s('1100', '3200', 1680) },
    { piece: '7', lignes: s('2010', '1510', 300) },
    { piece: '8', lignes: [D('1510', 1350), D('6100', 420), C('2010', 1770)] },
    { piece: '9', lignes: s('5200', '1020', 4800) },
    { piece: '10', lignes: s('1000', '3200', 14700) },
  ],
};

/**
 * Bureau de conseil : récapitulatifs de l'année, intérêts et amortissements à montant donné (fiches 14 et 18).
 * 3400, 6800, 6900 et 6950 ouverts par `comptesAjoutes` (décision de l'enseignant du 01.12.2026). Amortissement direct.
 */
export const journalMorelConseils: Exercice = {
  id: 'exercice-cfc1-morel-conseils-charges-produits',
  titre: "Morel Conseils — charges et produits de l'année",
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Prestations de services (honoraires)', "Charges d'exploitation", 'Intérêts', 'Amortissements (montant donné)', 'Bouclement'],
  raisonSociale: 'Morel Conseils',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Les opérations résument toute l'année : chacune regroupe plusieurs paiements de même nature. Les montants des " +
    "intérêts et des amortissements vous sont donnés. Un amortissement diminue directement la valeur de " +
    `l'immobilisation au bilan. ${CONSIGNE_BOUCLEMENT}`,
  situation:
    "Olivier Morel dirige Morel Conseils, un bureau de conseil aux petites entreprises installé à Lancy. Il aide ses " +
    "clients à choisir leurs assurances, à préparer leurs budgets et à organiser leur administration. Une assistante " +
    "travaille avec lui.\n\n" +
    "En fin d'année, il vous remet le résumé de ses encaissements et de ses paiements, ainsi que les montants des " +
    "intérêts et des amortissements calculés par sa fiduciaire. Il veut savoir combien son bureau a gagné.",
  operations: [
    { numero: '1', date: '2026-12-20', texte: "Honoraires de l'année encaissés sur le compte postal, 52'000.00." },
    { numero: '2', date: '2026-12-20', texte: "Honoraires de l'année encaissés sur le compte bancaire, 116'000.00." },
    { numero: '3', date: '2026-12-20', texte: "Salaires de l'année de l'assistante, versés par la banque, 78'000.00." },
    { numero: '4', date: '2026-12-20', texte: "Loyers du bureau de l'année, payés par virement postal, 31'200.00." },
    { numero: '5', date: '2026-12-20', texte: "Frais d'administration de l'année, payés par la banque, 7'800.00." },
    { numero: '6', date: '2026-12-20', texte: "La banque débite notre compte bancaire des intérêts de l'emprunt bancaire, 720.00." },
    { numero: '7', date: '2026-12-20', texte: "Autres charges d'exploitation de l'année, payées par virement postal, 8'600.00." },
    { numero: '8', date: '2026-12-20', texte: 'La banque crédite notre compte bancaire des intérêts en notre faveur, 85.00.' },
    { numero: '9', date: '2026-12-20', texte: "Frais de carburant de l'année pour le véhicule du bureau, payés en espèces, 2'700.00." },
    { numero: '10', date: '2026-12-20', texte: "Paiement par la banque d'une facture déjà comptabilisée d'un fournisseur de mobilier, 480.00." },
    { numero: '11', date: '2026-12-31', texte: 'Amortissement du mobilier, 360.00.' },
    { numero: '12', date: '2026-12-31', texte: "Amortissement de l'infrastructure informatique, 800.00." },
    { numero: '13', date: '2026-12-31', texte: "Amortissement du véhicule, 6'000.00." },
  ],
  ouvertureActif: montants({ '1000': 4200, '1010': 3500, '1020': 42000, '1510': 1800, '1521': 3200, '1530': 24000 }),
  ouverturePassif: montants({ '2010': 480, '2400': 18000, '2800': 60220 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['3400', '6800', '6900', '6950'], corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: s('1010', '3400', 52000) },
    { piece: '2', lignes: s('1020', '3400', 116000) },
    { piece: '3', lignes: s('5200', '1020', 78000) },
    { piece: '4', lignes: s('6000', '1010', 31200) },
    { piece: '5', lignes: s('6500', '1020', 7800) },
    { piece: '6', lignes: s('6900', '1020', 720) },
    { piece: '7', lignes: s('6700', '1010', 8600) },
    { piece: '8', lignes: s('1020', '6950', 85) },
    { piece: '9', lignes: s('6200', '1000', 2700) },
    { piece: '10', lignes: s('2010', '1020', 480) },
    { piece: '11', lignes: s('6800', '1510', 360) },
    { piece: '12', lignes: s('6800', '1521', 800) },
    { piece: '13', lignes: s('6800', '1530', 6000) },
  ],
};

// ───────────────────────── Journal (chapitre 25) ─────────────────────────

const CONSIGNE_JOURNAL_SEUL =
  "Passez au journal les écritures des opérations ci-dessous, en indiquant le numéro de l'opération comme numéro de " +
  "pièce. Le bouclement n'est pas demandé.";

/** Journal seul : vente d'un immeuble, encaissements de trois façons, apport, vente d'un véhicule (fiche 25d). */
export const journalJardinsPasche: Exercice = {
  id: 'exercice-cfc1-jardins-pasche-journal',
  titre: 'Jardins Pasche — journal',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Journal', 'Écritures composées', 'Facture comptabilisée ou non', 'Apport du propriétaire'],
  raisonSociale: 'Jardins Pasche',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction: `La TVA est laissée de côté. ${CONSIGNE_JOURNAL_SEUL} Lisez bien chaque opération : la facture était-elle déjà comptabilisée ?`,
  situation:
    "Thomas Pasche dirige Jardins Pasche, une entreprise d'entretien de jardins installée à Onex. Il tond, taille et " +
    "plante pour des particuliers et des communes ; il vend aussi des plantes et du terreau à ses clients.\n\n" +
    "Au printemps, il réorganise son entreprise : il vend un ancien dépôt, remet de l'argent dans l'entreprise et " +
    "change de matériel. Il vous demande de passer au journal les opérations d'avril.",
  operations: [
    { numero: '1', date: '2026-04-01', texte: "Nous vendons notre ancien dépôt à sa valeur au bilan ; l'acheteur vire 68'000.00 sur notre compte bancaire." },
    { numero: '2', date: '2026-04-03', texte: 'Facture reçue pour la mise à jour de notre logiciel de planification des chantiers, 290.00.' },
    {
      numero: '3',
      date: '2026-04-07',
      texte:
        "Des clients règlent des factures déjà comptabilisées : 1'150.00 en espèces, 2'870.00 par virement bancaire et " +
        "1'640.00 par virement postal.",
    },
    { numero: '4', date: '2026-04-09', texte: "Achat à crédit d'étagères pour l'atelier, 1'480.00." },
    {
      numero: '5',
      date: '2026-04-14',
      texte: "Un client nous paie par virement postal des plantes et du terreau que nous n'avions pas encore facturés, 4'350.00.",
    },
    { numero: '6', date: '2026-04-16', texte: "Nous payons en espèces une facture déjà comptabilisée de notre fournisseur de plantes destinées à la vente, 165.00." },
    { numero: '7', date: '2026-04-20', texte: "Thomas Pasche augmente son apport dans l'entreprise par un virement sur le compte bancaire, 90'000.00." },
    { numero: '8', date: '2026-04-22', texte: "Nous vendons au comptant une vieille camionnette à sa valeur au bilan, 5'800.00." },
    { numero: '9', date: '2026-04-27', texte: "Nous payons en espèces la facture des étagères (opération 4)." },
    { numero: '10', date: '2026-04-30', texte: "Retrait de 1'200.00 au Postomat pour alimenter la caisse." },
  ],
  ouvertureActif: montants({ '1000': 2100, '1010': 3900, '1020': 12600, '1100': 8400, '1200': 6500, '1500': 24000, '1530': 31800, '1600': 68000 }),
  ouverturePassif: montants({ '2000': 2300, '2010': 1900, '2400': 40000, '2800': 113100 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['6570'] },
  corrige: [
    { piece: '1', lignes: s('1020', '1600', 68000) },
    // Logiciel : 6570 ou 1521 admis (décision de l'enseignant du 01.12.2026).
    { piece: '2', lignes: s('6570', '2010', 290), variantes: [s('1521', '2010', 290)] },
    { piece: '3', lignes: [D('1000', 1150), D('1020', 2870), D('1010', 1640), C('1100', 5660)] },
    { piece: '4', lignes: s('1510', '2010', 1480) },
    { piece: '5', lignes: s('1010', '3200', 4350) },
    { piece: '6', lignes: s('2000', '1000', 165) },
    { piece: '7', lignes: s('1020', '2800', 90000) },
    { piece: '8', lignes: s('1000', '1530', 5800) },
    { piece: '9', lignes: s('2010', '1000', 1480) },
    { piece: '10', lignes: s('1000', '1010', 1200) },
  ],
};

/** Journal seul : achat d'un local avec hypothèque, reprise d'un véhicule, rabais en pourcentage (fiche 25e). */
export const journalCoutureNguyen: Exercice = {
  id: 'exercice-cfc1-couture-nguyen-journal',
  titre: 'Atelier de couture Nguyen — journal',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Journal', 'Écritures composées', 'Hypothèque', "Reprise d'un véhicule", 'Rabais sur un investissement'],
  raisonSociale: 'Atelier de couture Nguyen',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction: `La TVA est laissée de côté. ${CONSIGNE_JOURNAL_SEUL} Deux opérations demandent une écriture composée ; une demande un petit calcul.`,
  situation:
    "Linh Nguyen tient l'Atelier de couture Nguyen à Chêne-Bourg : retouches, vêtements sur mesure et vente de tissus " +
    "au mètre. Jusqu'ici locataire, elle achète cette année le local de son atelier.\n\n" +
    "Elle en profite pour moderniser son équipement. Elle vous confie les opérations de mai et vous demande de les " +
    "passer au journal.",
  operations: [
    {
      numero: '1',
      date: '2026-05-04',
      texte:
        "Achat du local de l'atelier pour 280'000.00 : nous virons 80'000.00 par la banque, et la banque nous accorde " +
        'un prêt hypothécaire pour le solde.',
    },
    { numero: '2', date: '2026-05-06', texte: "Des clients versent en espèces 1'850.00 pour régler des factures déjà comptabilisées." },
    { numero: '3', date: '2026-05-08', texte: "Achat à crédit d'un logiciel de création de patrons, 780.00." },
    { numero: '4', date: '2026-05-12', texte: "Nous payons par virement postal une facture déjà comptabilisée de notre fournisseur de tissus destinés à la vente, 2'450.00." },
    {
      numero: '5',
      date: '2026-05-15',
      texte:
        "Achat d'une nouvelle camionnette pour 32'000.00 : le garage reprend l'ancienne à sa valeur au bilan, 9'500.00, " +
        'et nous virons le solde par la banque.',
    },
    { numero: '6', date: '2026-05-18', texte: "Achat à crédit de deux machines à coudre industrielles, 6'800.00." },
    { numero: '7', date: '2026-05-20', texte: "Nous recevons un avis de crédit de la banque : virement de 3'000.00 depuis notre compte postal." },
    { numero: '8', date: '2026-05-22', texte: "Le fournisseur des machines nous accorde un rabais de 10 % en raison d'un défaut (opération 6)." },
    { numero: '9', date: '2026-05-29', texte: 'Nous payons par la banque le solde de la facture des machines (opérations 6 et 8).' },
  ],
  ouvertureActif: montants({ '1000': 1600, '1010': 9800, '1020': 128000, '1100': 4300, '1200': 7200, '1500': 14000, '1530': 9500 }),
  ouverturePassif: montants({ '2000': 3600, '2010': 1200, '2800': 169600 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['6570'] },
  corrige: [
    { piece: '1', lignes: [D('1600', 280000), C('1020', 80000), C('2401', 200000)] },
    { piece: '2', lignes: s('1000', '1100', 1850) },
    // Logiciel : 1521 ou 6570 admis (décision de l'enseignant du 01.12.2026).
    { piece: '3', lignes: s('1521', '2010', 780), variantes: [s('6570', '2010', 780)] },
    { piece: '4', lignes: s('2000', '1010', 2450) },
    { piece: '5', lignes: [D('1530', 32000), C('1530', 9500), C('1020', 22500)] },
    { piece: '6', lignes: s('1500', '2010', 6800) },
    { piece: '7', lignes: s('1020', '1010', 3000) },
    { piece: '8', lignes: s('2010', '1500', 680) },
    { piece: '9', lignes: s('2010', '1020', 6120) },
  ],
};

// ───────────────────────── Cycle complet et bouclement (chapitres 17 et 30) ─────────────────────────

/** Fiduciaire : avis de débit groupé, rabais sur du mobilier, privé, amortissements (fiches 17a et 30a). */
export const cycleFiduciaireRamseyer: Exercice = {
  id: 'exercice-cfc1-fiduciaire-ramseyer-cycle',
  titre: 'Fiduciaire Ramseyer — du bilan initial au bilan final',
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ["Bilan d'ouverture", 'Prestations de services (honoraires)', 'Écritures composées', 'Compte privé', 'Amortissements (montant donné)', 'Bouclement'],
  raisonSociale: 'Fiduciaire Ramseyer',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Passez au journal les écritures des opérations ci-dessous, en indiquant le numéro de l'opération comme numéro de " +
    "pièce. Bouclez ensuite l'exercice au 31.12.2026, puis contrôlez le compte de résultat et le bilan final. La TVA " +
    "et les intérêts de l'emprunt sont laissés de côté.",
  situation:
    "Claire Ramseyer dirige la Fiduciaire Ramseyer, un petit bureau de la Servette qui tient la comptabilité d'artisans " +
    "et de commerçants du quartier et remplit leurs déclarations d'impôts.\n\n" +
    "Elle vous remet les opérations de décembre, le dernier mois de l'exercice ; pour simplifier, on admet qu'il ne " +
    "s'est rien passé d'autre depuis le 1er janvier. Attention : un avis de débit de la banque regroupe trois " +
    "paiements, et Mme Ramseyer a prélevé de l'argent pour ses besoins personnels.",
  operations: [
    { numero: '1', date: '2026-12-15', texte: "Facturation des honoraires de décembre à divers clients, 18'650.00." },
    { numero: '2', date: '2026-12-15', texte: "Paiement du loyer du bureau par virement postal, 2'480.00." },
    { numero: '3', date: '2026-12-16', texte: "Achat au comptant de papier et de cartouches pour l'imprimante, 210.00." },
    {
      numero: '4',
      date: '2026-12-17',
      texte:
        "Avis de débit de la banque pour trois paiements : le garage, pour le service de la voiture, 680.00 ; " +
        "l'assurance responsabilité civile du bureau, pour la prime de l'année, 1'140.00 ; un retrait au Bancomat pour la caisse, 1'000.00. Les " +
        "factures du garage et de l'assurance n'avaient pas été comptabilisées.",
    },
    { numero: '5', date: '2026-12-18', texte: 'Un client règle par virement postal des honoraires déjà comptabilisés, 920.00.' },
    { numero: '6', date: '2026-12-18', texte: "Facture reçue pour l'achat d'une armoire de classement, 1'850.00." },
    { numero: '7', date: '2026-12-21', texte: "Paiement par virement bancaire du salaire de l'employé, 4'100.00." },
    { numero: '8', date: '2026-12-22', texte: "Claire Ramseyer prélève 3'900.00 sur le compte bancaire pour ses dépenses personnelles." },
    { numero: '9', date: '2026-12-23', texte: "Le fournisseur de l'armoire accorde un rabais de 200.00 pour une rayure (opération 6)." },
    { numero: '10', date: '2026-12-31', texte: "Amortissement du mobilier, 1'900.00, et de la voiture, 4'400.00." },
  ],
  ouvertureActif: montants({ '1000': 450, '1010': 2860, '1020': 15240, '1100': 1120, '1510': 9800, '1521': 4200, '1530': 22000 }),
  ouverturePassif: montants({ '2010': 1740, '2400': 6000, '2800': 47930 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['3400', '6570', '6800'], corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: s('1100', '3400', 18650) },
    { piece: '2', lignes: s('6000', '1010', 2480) },
    // Fournitures pour l'imprimante : 6500 Frais d'administration, 6570 Frais d'informatique admis (fiche 17a).
    { piece: '3', lignes: s('6500', '1000', 210), variantes: [s('6570', '1000', 210)] },
    { piece: '4', lignes: [D('6200', 680), D('6300', 1140), D('1000', 1000), C('1020', 2820)] },
    { piece: '5', lignes: s('1010', '1100', 920) },
    { piece: '6', lignes: s('1510', '2010', 1850) },
    { piece: '7', lignes: s('5200', '1020', 4100) },
    { piece: '8', lignes: s('2850', '1020', 3900) },
    { piece: '9', lignes: s('2010', '1510', 200) },
    { piece: '10', lignes: [D('6800', 6300), C('1510', 1900), C('1530', 4400)] },
  ],
};

/** Cabinet de services : 15 opérations de l'année, rabais accordé, privé, intérêts, amortissements (fiche 17d). */
export const cyclePhysioAubert: Exercice = {
  id: 'exercice-cfc1-physiotherapie-aubert-cycle',
  titre: "Physiothérapie Aubert — l'année complète",
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Prestations de services (honoraires)', 'Écritures composées', 'Compte privé', 'Intérêts', 'Amortissements (montant donné)', 'Bouclement'],
  raisonSociale: 'Physiothérapie Aubert',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Les opérations résument toute l'année. Passez-les au journal, en indiquant le numéro de l'opération comme numéro " +
    "de pièce, puis bouclez l'exercice au 31.12.2026 (aucune autre opération jusqu'à cette date). Les intérêts de " +
    "l'emprunt bancaire et la TVA sont laissés de côté.",
  situation:
    "Marc Aubert dirige Physiothérapie Aubert, un cabinet installé à Champel. Avec deux physiothérapeutes salariées, il " +
    "soigne des sportifs, des personnes âgées et des patients après une opération.\n\n" +
    "Sa fiduciaire lui a préparé le résumé des opérations de l'année et les montants des amortissements. Il vous " +
    "demande de les passer au journal et de boucler l'exercice : il veut connaître le bénéfice de son cabinet et ce " +
    "qu'il en reste après ses prélèvements.",
  operations: [
    { numero: '1', date: '2026-12-20', texte: "Nous facturons les traitements de l'année à nos patients, 286'400.00." },
    {
      numero: '2',
      date: '2026-12-20',
      texte:
        "Des patients règlent leurs factures, déjà comptabilisées : 38'200.00 en espèces, 81'500.00 par virement bancaire " +
        "et 162'900.00 par virement postal.",
    },
    { numero: '3', date: '2026-12-20', texte: "Nous réglons par virement postal diverses charges d'exploitation non comptabilisées, 8'400.00." },
    { numero: '4', date: '2026-12-20', texte: "Nous réglons par virement bancaire des factures déjà comptabilisées de nos fournisseurs, 24'300.00." },
    { numero: '5', date: '2026-12-20', texte: "Nous payons en espèces le service de la voiture du cabinet (facture non comptabilisée), 1'620.00." },
    { numero: '6', date: '2026-12-20', texte: "Nous achetons au comptant du mobilier pour la salle d'attente, 9'800.00." },
    { numero: '7', date: '2026-12-20', texte: 'Nous accordons à un patient un rabais sur une facture déjà comptabilisée, 540.00.' },
    { numero: '8', date: '2026-12-20', texte: "La banque nous informe qu'elle a payé les loyers de l'année, 38'400.00." },
    { numero: '9', date: '2026-12-20', texte: "Marc Aubert retire 31'200.00 de la caisse pour ses besoins personnels." },
    { numero: '10', date: '2026-12-20', texte: "Nous versons les salaires de l'année par virement postal, 142'600.00." },
    { numero: '11', date: '2026-12-20', texte: 'Nous achetons au comptant des fournitures de bureau, 560.00.' },
    { numero: '12', date: '2026-12-20', texte: "Nous remboursons une partie de l'emprunt bancaire par la banque, 10'000.00." },
    { numero: '13', date: '2026-12-20', texte: 'La banque crédite notre compte bancaire des intérêts en notre faveur, 65.00.' },
    { numero: '14', date: '2026-12-31', texte: "Amortissement du mobilier et des installations, 14'200.00." },
    { numero: '15', date: '2026-12-31', texte: "Amortissement de la voiture, 3'500.00." },
  ],
  ouvertureActif: montants({ '1000': 12000, '1010': 8400, '1020': 36000, '1100': 38500, '1510': 142000, '1530': 14000 }),
  ouverturePassif: montants({ '2010': 27600, '2400': 120000, '2800': 103300 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['3400', '6800', '6950'], corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: s('1100', '3400', 286400) },
    { piece: '2', lignes: [D('1000', 38200), D('1020', 81500), D('1010', 162900), C('1100', 282600)] },
    { piece: '3', lignes: s('6700', '1010', 8400) },
    { piece: '4', lignes: s('2010', '1020', 24300) },
    { piece: '5', lignes: s('6200', '1000', 1620) },
    { piece: '6', lignes: s('1510', '1000', 9800) },
    // Rabais accordé : au débit des honoraires (fiche 17d) ; 3209 Déductions accordées admis.
    { piece: '7', lignes: s('3400', '1100', 540), variantes: [s('3209', '1100', 540)] },
    { piece: '8', lignes: s('6000', '1020', 38400) },
    { piece: '9', lignes: s('2850', '1000', 31200) },
    { piece: '10', lignes: s('5200', '1010', 142600) },
    { piece: '11', lignes: s('6500', '1000', 560) },
    { piece: '12', lignes: s('2400', '1020', 10000) },
    { piece: '13', lignes: s('1020', '6950', 65) },
    { piece: '14', lignes: s('6800', '1510', 14200) },
    { piece: '15', lignes: s('6800', '1530', 3500) },
  ],
};

/**
 * Comptes partiellement tenus (fiches 17b et 17c) : les écritures de janvier à novembre sont déjà passées (pièces
 * automatiques R1 à R10, comme la balance de vérification des fiches), l'élève passe décembre et boucle.
 */
export const cycleCabinetKeller: Exercice = {
  id: 'exercice-cfc1-cabinet-keller-balance',
  titre: "Cabinet médical Keller — terminer l'année",
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Comptes partiellement tenus', 'Compte privé', 'Intérêts', 'Amortissements (montant donné)', 'Bouclement'],
  raisonSociale: 'Cabinet médical Keller',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "La comptabilité est déjà tenue jusqu'au 30 novembre : les pièces R1 à R10, en tête du journal, résument ces onze " +
    "mois ; le salaire de décembre de l'assistante y est déjà compris. Commencez par regarder la balance. Passez " +
    "ensuite au journal les cinq opérations de décembre, en indiquant le numéro de l'opération comme numéro de " +
    "pièce, puis bouclez l'exercice au 31.12.2026. La TVA est laissée de côté.",
  situation:
    "La Dre Sophie Keller dirige le Cabinet médical Keller, un cabinet de médecine générale au Petit-Saconnex. Une " +
    "assistante médicale l'aide à l'accueil et au laboratoire.\n\n" +
    "Sa comptable est tombée malade fin novembre. Les comptes sont tenus jusqu'au 30 novembre ; il reste à passer les " +
    "opérations de décembre et à boucler l'année. La Dre Keller veut savoir combien son cabinet a gagné et combien il " +
    "lui en reste après ses prélèvements.",
  operations: [
    { numero: '1', date: '2026-12-01', texte: "Paiement du loyer de décembre par la banque, 4'000.00." },
    { numero: '2', date: '2026-12-08', texte: "Facture reçue pour une prime d'assurance, à comptabiliser, 1'250.00." },
    { numero: '3', date: '2026-12-18', texte: "La Dre Keller prélève 3'000.00 en espèces pour ses besoins personnels." },
    { numero: '4', date: '2026-12-31', texte: 'La banque crédite notre compte bancaire des intérêts en notre faveur, 60.00.' },
    { numero: '5', date: '2026-12-31', texte: "Amortissement du mobilier et des installations, 9'600.00." },
  ],
  ecrituresAutomatiques: [
    { date: '2026-11-30', piece: 'R1', libelle: 'Honoraires facturés de janvier à novembre', lignes: s('1100', '3400', 412000) },
    { date: '2026-11-30', piece: 'R2', libelle: 'Rabais accordés sur des honoraires', lignes: s('3400', '1100', 1800) },
    { date: '2026-11-30', piece: 'R3', libelle: 'Paiements des patients sur le compte bancaire', lignes: s('1020', '1100', 398000) },
    { date: '2026-11-30', piece: 'R4', libelle: 'Paiements des patients en espèces', lignes: s('1000', '1100', 12000) },
    { date: '2026-11-30', piece: 'R5', libelle: "Salaires de l'assistante médicale, janvier à décembre", lignes: s('5200', '1020', 71500) },
    { date: '2026-11-30', piece: 'R6', libelle: 'Loyers du cabinet, janvier à novembre', lignes: s('6000', '1020', 44000) },
    { date: '2026-11-30', piece: 'R7', libelle: "Factures reçues : autres charges d'exploitation", lignes: s('6700', '2010', 38600) },
    { date: '2026-11-30', piece: 'R8', libelle: 'Paiements des autres dettes par la banque', lignes: s('2010', '1020', 36900) },
    { date: '2026-11-30', piece: 'R9', libelle: 'Prélèvements privés par la banque', lignes: s('2850', '1020', 132000) },
    { date: '2026-11-30', piece: 'R10', libelle: 'Fournitures de bureau payées en espèces', lignes: s('6500', '1000', 2400) },
  ],
  ouvertureActif: montants({ '1000': 3200, '1020': 24000, '1100': 18500, '1510': 96000, '1521': 8000 }),
  ouverturePassif: montants({ '2010': 6400, '2800': 143300 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['3400', '6800', '6950'], corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: s('6000', '1020', 4000) },
    { piece: '2', lignes: s('6300', '2010', 1250) },
    { piece: '3', lignes: s('2850', '1000', 3000) },
    { piece: '4', lignes: s('1020', '6950', 60) },
    { piece: '5', lignes: s('6800', '1510', 9600) },
  ],
};

// ───────────────────────── Pour aller plus loin (chapitre 34) ─────────────────────────

/**
 * Deux activités et un immeuble loué en partie, écritures composées (fiche 34, lot D). Loyers encaissés en 7500
 * Produits d'immeubles, comme les manuels (règle du cours ; décision de l'enseignant du 01.12.2026) ; matériaux
 * achetés pour la revente en 4200 / 3200. Au-delà du programme : « Pour aller plus loin ».
 */
export const plusLoinArchitectureDumont: Exercice = {
  id: 'exercice-cfc1-architecture-dumont-plus-loin',
  titre: 'Architecture Dumont — deux activités et un immeuble',
  plusLoin: true,
  niveau: 'CFC1',
  filiere: 'CFC',
  difficulte: 1,
  sujets: ['Écritures composées', 'Prestations de services (honoraires)', 'Achats et ventes de marchandises', "Produits d'immeubles", 'Bouclement'],
  raisonSociale: 'Architecture Dumont',
  formeJuridique: 'raison individuelle',
  debut: '2026-01-01',
  fin: '2026-12-31',
  introduction:
    "Passez au journal les écritures des opérations ci-dessous, en indiquant le numéro de l'opération comme numéro de " +
    "pièce : cinq d'entre elles touchent plus de deux comptes. Bouclez ensuite l'exercice au 31.12.2026. La TVA, les " +
    "intérêts de l'hypothèque et le stock de matériaux sont laissés de côté.",
  situation:
    "Sarah Dumont dirige Architecture Dumont, à Plan-les-Ouates. Elle dessine des maisons familiales et des " +
    "transformations, et vend aussi à ses clients les matériaux d'isolation qu'elle recommande. Elle est propriétaire " +
    "de l'immeuble de son bureau ; deux petites entreprises y louent des locaux.\n\n" +
    "Elle vous remet les opérations de décembre, le dernier mois de l'exercice ; pour simplifier, on admet qu'il ne " +
    "s'est rien passé d'autre depuis le 1er janvier. Elle veut savoir ce que chacune de ses trois sources de revenus " +
    "a produit.",
  operations: [
    {
      numero: '1',
      date: '2026-12-02',
      texte:
        "Achat d'une armoire à plans, 1'640.00, et de fournitures de bureau, 180.00 : nous payons 300.00 en espèces, " +
        'le solde à crédit.',
    },
    { numero: '2', date: '2026-12-03', texte: "Facture du grossiste pour des matériaux d'isolation destinés à la revente, 4'600.00." },
    {
      numero: '3',
      date: '2026-12-05',
      texte:
        "Relevé du compte postal : plein d'essence de la voiture payé par carte postale, 240.00 ; retrait au guichet pour " +
        'la caisse, 260.00.',
    },
    { numero: '4', date: '2026-12-08', texte: "Les deux entreprises locataires virent sur le compte postal les loyers d'octobre à décembre, 7'350.00." },
    { numero: '5', date: '2026-12-11', texte: "Paiement par la banque d'une facture déjà comptabilisée du menuisier, pour la réparation des fenêtres du bureau, 1'740.00." },
    {
      numero: '6',
      date: '2026-12-14',
      texte: "Facture envoyée à un client : plans d'une maison, 8'500.00, et matériaux d'isolation livrés, 1'360.00.",
    },
    {
      numero: '7',
      date: '2026-12-16',
      texte: "Facture du garage : service de la voiture, 520.00, et pose d'un crochet d'attelage, un équipement durable qui augmente la valeur de la voiture, 1'450.00.",
    },
    {
      numero: '8',
      date: '2026-12-21',
      texte:
        "Achat d'un petit local de dépôt voisin, 36'000.00 : 12'000.00 par la banque, le solde par une augmentation de " +
        "l'hypothèque.",
    },
    { numero: '9', date: '2026-12-23', texte: "Un client vire sur le compte postal le règlement d'une facture déjà comptabilisée, 6'200.00." },
  ],
  ouvertureActif: montants({ '1000': 9800, '1010': 28400, '1020': 41500, '1100': 7300, '1510': 22600, '1520': 9400, '1530': 48000, '1600': 420000 }),
  ouverturePassif: montants({ '2000': 8600, '2010': 6300, '2401': 210000, '2800': 362100 }),
  mode: 'entrainement',
  parametres: { ...parametresBase, comptesAjoutes: ['3400', '7500'], corrigerBouclement: true },
  corrige: [
    { piece: '1', lignes: [D('1510', 1640), D('6500', 180), C('1000', 300), C('2010', 1520)] },
    { piece: '2', lignes: s('4200', '2000', 4600) },
    { piece: '3', lignes: [D('6200', 240), D('1000', 260), C('1010', 500)] },
    { piece: '4', lignes: s('1010', '7500', 7350) },
    { piece: '5', lignes: s('2010', '1020', 1740) },
    { piece: '6', lignes: [D('1100', 9860), C('3400', 8500), C('3200', 1360)] },
    // Crochet d'attelage à l'actif ; tout en charge admis (expert-comptable, 01.12.2026).
    { piece: '7', lignes: [D('6200', 520), D('1530', 1450), C('2010', 1970)], variantes: [s('6200', '2010', 1970)] },
    { piece: '8', lignes: [D('1600', 36000), C('1020', 12000), C('2401', 24000)] },
    { piece: '9', lignes: s('1010', '1100', 6200) },
  ],
};

/** Lots A à D, dans l'ordre des cours (Golay Événements reste le plus difficile des comptes de bilan). */
export const exercicesCfc1: Exercice[] = [
  bilanElectroMorand, bilanBijouterieLombard, comptesNettoyagesPittet, comptesDroguerieVernet, comptesCordonnerieBaud,
  journalEpicerieFerreira, journalChaussuresRey, journalMorelConseils,
  journalJardinsPasche, journalCoutureNguyen, cycleFiduciaireRamseyer, cyclePhysioAubert, cycleCabinetKeller,
  plusLoinArchitectureDumont,
];
