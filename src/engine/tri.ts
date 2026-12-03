// Tri des pièces avant la comptabilisation (« Comme en entreprise », demande de l'enseignant du 01.12.2026) : au bureau,
// les pièces arrivent en vrac ; avant de comptabiliser, on écarte les doublons, les dépenses privées payées hors de
// l'entreprise, ce qui a déjà été comptabilisé et les documents qui ne constatent aucune opération (offre, bulletin de
// livraison, joint ensuite à sa facture). Les pièces retenues sont les opérations de l'exercice, avec le même numéro. Moteur pur.
//
// Contrôle des factures (« Comme en entreprise », accord de l'enseignant du 03.12.2026, sans maquette à sa demande) :
// même fiche, autre genre (`genreTri: 'factures'`). Chaque facture d'achat se compare à sa commande, son bulletin de
// livraison ou son offre (`documents`) : conforme, ou l'écart trouvé. Toutes les factures se comptabilisent telles que
// reçues, sauf le doublon ; les notes de crédit obtenues après réclamation sont des opérations de plus.
import type { DateISO } from './dates';
import type { PieceComptable } from './pieces';

export type MotifTri =
  | 'comptabiliser' | 'doublon' | 'prive' | 'exercicePrecedent' | 'pasPiece'
  | 'conforme' | 'quantite' | 'prix' | 'calcul' | 'deduction';

/** `boite` : boîte de pièces à trier (Librairie Mendes) ; `factures` : factures d'achat à contrôler. */
export type GenreTri = 'boite' | 'factures';

export const LIBELLES_TRI: Record<MotifTri, string> = {
  comptabiliser: 'À comptabiliser',
  doublon: 'Doublon : la même pièce est déjà dans la boîte',
  prive: "Dépense privée payée hors de l'entreprise",
  exercicePrecedent: "Déjà comptabilisée l'année précédente",
  pasPiece: 'Ne se comptabilise pas : aucune opération (offre, bulletin de livraison…)',
  conforme: 'Conforme : elle correspond aux documents',
  quantite: 'Quantité facturée différente de la quantité livrée',
  prix: "Prix différent de la commande ou de l'offre",
  calcul: 'Erreur de calcul dans la facture',
  deduction: 'Rabais, remise ou escompte convenu oublié',
};

/** Indice montré en entraînement après un choix faux : une question qui oriente sans donner la réponse. */
export const INDICES_TRI: Record<MotifTri, string> = {
  comptabiliser: "Cette pièce change-t-elle un compte de l'entreprise ? Regardez qui a payé, ou qui doit payer, et avec quel argent.",
  doublon: 'Comparez le numéro et le montant de cette pièce avec ceux des autres pièces de la boîte.',
  prive: "Qui a payé, et avec quel argent : l'argent de l'entreprise ou un argent personnel ?",
  exercicePrecedent: 'Regardez la date de cette pièce et les mentions qu\'elle porte (tampon).',
  pasPiece: 'Ce document demande-t-il un paiement, ou constate-t-il une vente ou un paiement ?',
  conforme: 'Comparez ligne par ligne : quantités du bulletin de livraison, prix de la commande ou de l\'offre, puis refaites les calculs.',
  quantite: 'Comparez chaque quantité facturée avec la quantité inscrite sur le bulletin de livraison.',
  prix: "Comparez chaque prix unitaire avec celui de la commande ou de l'offre.",
  calcul: 'Refaites chaque multiplication, puis l\'addition des lignes.',
  deduction: 'Relisez les conditions convenues dans la commande : la facture les applique-t-elle ?',
};

/** Motifs proposés selon le genre de la fiche. */
export const MOTIFS_GENRE: Record<GenreTri, MotifTri[]> = {
  boite: ['comptabiliser', 'doublon', 'prive', 'exercicePrecedent', 'pasPiece'],
  factures: ['conforme', 'quantite', 'prix', 'calcul', 'deduction', 'doublon'],
};
export const MOTIFS_TRI = MOTIFS_GENRE.boite;

/** Libellé d'un motif dans la fiche de ce genre (le doublon se dit autrement pour une facture). */
export const libelleTri = (genre: GenreTri, m: MotifTri): string =>
  genre === 'factures' && m === 'doublon' ? 'Facture déjà reçue : doublon, à écarter' : LIBELLES_TRI[m];

/** Indice d'un motif dans la fiche de ce genre (le doublon se cherche parmi les factures). */
export const indiceTri = (genre: GenreTri, m: MotifTri): string =>
  genre === 'factures' && m === 'doublon' ? 'Comparez le numéro, la date et le montant de cette facture avec ceux des autres factures.' : INDICES_TRI[m];

/** La pièce passe-t-elle au journal ? Boîte : « à comptabiliser » seulement ; factures : toutes, sauf le doublon. */
export const estRetenue = (genre: GenreTri, m: MotifTri): boolean => (genre === 'factures' ? m !== 'doublon' : m === 'comptabiliser');

export interface PieceATrier {
  numero: string;
  date: DateISO;
  piece: PieceComptable;
  attendu: MotifTri;
  /** Raison, montrée en entraînement quand le choix est juste ou avec la solution. */
  explication: string;
  /** Contrôle des factures : commande, bulletin de livraison ou offre à comparer avec la facture. */
  documents?: PieceComptable[];
}

/** Saisies de l'élève : `tri:<numéro>` → motif choisi. */
export type SaisiesTri = Record<string, string>;

export const choixTri = (s: SaisiesTri | undefined, numero: string): MotifTri | '' => (s?.[`tri:${numero}`] as MotifTri | undefined) ?? '';

export interface EtatTri {
  total: number;
  choisis: number;
  justes: number;
}

export function etatTri(pieces: readonly PieceATrier[], s: SaisiesTri | undefined): EtatTri {
  return {
    total: pieces.length,
    choisis: pieces.filter((p) => choixTri(s, p.numero) !== '').length,
    justes: pieces.filter((p) => choixTri(s, p.numero) === p.attendu).length,
  };
}

/**
 * Tri terminé : en entraînement, toutes les pièces bien triées (le journal ne montre alors que les pièces retenues) ;
 * sans correction, toutes les pièces triées.
 */
export function triTermine(pieces: readonly PieceATrier[], s: SaisiesTri | undefined, avecCorrection: boolean): boolean {
  const e = etatTri(pieces, s);
  return avecCorrection ? e.justes === e.total : e.choisis === e.total;
}

/** Cohérence d'un exercice avec tri : chaque pièce « à comptabiliser » est une opération, et seulement elles. */
export function controlerTri(pieces: readonly PieceATrier[], operations: readonly { numero: string }[], genre: GenreTri = 'boite'): string[] {
  const erreurs: string[] = [];
  const nom = genre === 'factures' ? 'Contrôle des factures' : 'Tri des pièces';
  const vus = new Set<string>();
  for (const p of pieces) {
    if (vus.has(p.numero)) erreurs.push(`${nom} : le numéro ${p.numero} figure deux fois.`);
    vus.add(p.numero);
    if (!MOTIFS_GENRE[genre].includes(p.attendu)) erreurs.push(`${nom} : la pièce ${p.numero} attend un motif qui n'est pas proposé.`);
  }
  const retenues = new Set(pieces.filter((p) => estRetenue(genre, p.attendu)).map((p) => p.numero));
  for (const n of retenues) if (!operations.some((o) => o.numero === n)) erreurs.push(`${nom} : la pièce ${n} est à comptabiliser mais n'est pas une opération.`);
  const ecartees = new Set(pieces.filter((p) => !estRetenue(genre, p.attendu)).map((p) => p.numero));
  for (const o of operations) {
    // Boîte : seules les pièces retenues sont des opérations ; factures : les notes de crédit s'y ajoutent.
    if (genre === 'boite' ? !retenues.has(o.numero) : ecartees.has(o.numero)) erreurs.push(`${nom} : l'opération ${o.numero} n'est pas une pièce à comptabiliser.`);
  }
  return erreurs;
}

/**
 * Pièces de l'énoncé imprimé : toute la boîte, ou chaque facture suivie de ses documents, puis les opérations hors de
 * la fiche (notes de crédit reçues après les réclamations).
 */
export function piecesImprimees(
  pieces: readonly PieceATrier[],
  operations: readonly { numero: string; date: DateISO; piece?: PieceComptable }[],
): { numero: string; date: DateISO; texte: string; piece: PieceComptable }[] {
  const texte = (p: PieceComptable) => `${p.titre} · ${p.emetteur.nom}`;
  const r: { numero: string; date: DateISO; texte: string; piece: PieceComptable }[] = [];
  for (const p of pieces) {
    r.push({ numero: p.numero, date: p.date, texte: texte(p.piece), piece: p.piece });
    for (const d of p.documents ?? []) r.push({ numero: `${p.numero}, ${d.titre.toLowerCase()}`, date: d.date, texte: texte(d), piece: d });
  }
  const vus = new Set(pieces.map((p) => p.numero));
  for (const o of operations) if (!vus.has(o.numero) && o.piece) r.push({ numero: o.numero, date: o.date, texte: texte(o.piece), piece: o.piece });
  return r;
}
