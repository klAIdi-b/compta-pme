// Tri des pièces avant la comptabilisation (« Comme en entreprise », demande de l'enseignant du 01.12.2026) : au bureau,
// les pièces arrivent en vrac ; avant de comptabiliser, on écarte les doublons, les dépenses privées payées hors de
// l'entreprise, ce qui a déjà été comptabilisé et les documents qui ne constatent aucune opération (offre, bulletin de
// livraison, joint ensuite à sa facture). Les pièces retenues sont les opérations de l'exercice, avec le même numéro. Moteur pur.
import type { DateISO } from './dates';
import type { PieceComptable } from './pieces';

export type MotifTri = 'comptabiliser' | 'doublon' | 'prive' | 'exercicePrecedent' | 'pasPiece';

export const LIBELLES_TRI: Record<MotifTri, string> = {
  comptabiliser: 'À comptabiliser',
  doublon: 'Doublon : la même pièce est déjà dans la boîte',
  prive: "Dépense privée payée hors de l'entreprise",
  exercicePrecedent: "Déjà comptabilisée l'année précédente",
  pasPiece: 'Ne se comptabilise pas : aucune opération (offre, bulletin de livraison…)',
};

/** Indice montré en entraînement après un choix faux : une question qui oriente sans donner la réponse. */
export const INDICES_TRI: Record<MotifTri, string> = {
  comptabiliser: "Cette pièce change-t-elle un compte de l'entreprise ? Regardez qui a payé, ou qui doit payer, et avec quel argent.",
  doublon: 'Comparez le numéro et le montant de cette pièce avec ceux des autres pièces de la boîte.',
  prive: "Qui a payé, et avec quel argent : l'argent de l'entreprise ou un argent personnel ?",
  exercicePrecedent: 'Regardez la date de cette pièce et les mentions qu\'elle porte (tampon).',
  pasPiece: 'Ce document demande-t-il un paiement, ou constate-t-il une vente ou un paiement ?',
};
export const MOTIFS_TRI = Object.keys(LIBELLES_TRI) as MotifTri[];

export interface PieceATrier {
  numero: string;
  date: DateISO;
  piece: PieceComptable;
  attendu: MotifTri;
  /** Raison, montrée en entraînement quand le choix est juste ou avec la solution. */
  explication: string;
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
export function controlerTri(pieces: readonly PieceATrier[], operations: readonly { numero: string }[]): string[] {
  const erreurs: string[] = [];
  const vus = new Set<string>();
  for (const p of pieces) {
    if (vus.has(p.numero)) erreurs.push(`Tri des pièces : le numéro ${p.numero} figure deux fois.`);
    vus.add(p.numero);
  }
  const aComptabiliser = new Set(pieces.filter((p) => p.attendu === 'comptabiliser').map((p) => p.numero));
  for (const n of aComptabiliser) if (!operations.some((o) => o.numero === n)) erreurs.push(`Tri des pièces : la pièce ${n} est à comptabiliser mais n'est pas une opération.`);
  for (const o of operations) if (!aComptabiliser.has(o.numero)) erreurs.push(`Tri des pièces : l'opération ${o.numero} n'est pas une pièce à comptabiliser.`);
  return erreurs;
}
