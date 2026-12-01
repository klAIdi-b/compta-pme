// Section de paiement de la QR-facture suisse (module Facturation, maquette facturation-module.html validée le
// 30.11.2026). Contenu du code QR d'après les directives suisses de mise en œuvre de la QR-facture (version 2.x) :
// en-tête « SPC », version « 0200 », codage « 1 », adresses structurées (« S »), référence « NON » avec un IBAN
// ordinaire (une référence QR demande un QR-IBAN). Moteur pur : le dessin du code est fait par le PDF.

import type { Centimes } from './money';

export interface AdresseQr {
  nom: string;
  rue?: string;
  numero?: string;
  npa: string;
  localite: string;
  /** Code pays ISO à deux lettres. */
  pays: string;
}

export interface DonneesQr {
  iban: string;
  creancier: AdresseQr;
  /** Montant en centimes ; absent : montant laissé en blanc. */
  montant?: Centimes;
  monnaie: 'CHF' | 'EUR';
  debiteur?: AdresseQr;
  /** Communication non structurée (par exemple « Facture 4107 »), 140 caractères au plus. */
  message?: string;
}

/** IBAN sans espaces, en majuscules. */
export const ibanCompact = (iban: string) => iban.replace(/\s+/g, '').toUpperCase();

/** IBAN groupé par quatre caractères, comme sur la section de paiement. */
export const ibanGroupe = (iban: string) => ibanCompact(iban).replace(/(.{4})(?=.)/g, '$1 ');

/** Contrôle de l'IBAN (modulo 97) ; seuls les IBAN suisses et liechtensteinois sont admis sur une QR-facture. */
export function ibanValide(iban: string): boolean {
  const s = ibanCompact(iban);
  if (!/^(CH|LI)\d{2}[0-9A-Z]{17}$/.test(s)) return false;
  const reordonne = s.slice(4) + s.slice(0, 4);
  let reste = 0;
  for (const c of reordonne) {
    const v = /\d/.test(c) ? c : String(c.charCodeAt(0) - 55);
    for (const chiffre of v) reste = (reste * 10 + Number(chiffre)) % 97;
  }
  return reste === 1;
}

/** Un QR-IBAN (identifiant de banque 30000 à 31999) exige une référence QR : non utilisé dans les exercices. */
export const estQrIban = (iban: string) => {
  const iid = Number(ibanCompact(iban).slice(4, 9));
  return iid >= 30000 && iid <= 31999;
};

const adresse = (a: AdresseQr | undefined): string[] =>
  a ? ['S', a.nom.slice(0, 70), (a.rue ?? '').slice(0, 70), (a.numero ?? '').slice(0, 16), a.npa.slice(0, 16), a.localite.slice(0, 35), a.pays] : ['', '', '', '', '', '', ''];

const montantTexte = (c: Centimes) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

/** Texte du code QR (séparateur : retour à la ligne), ou une erreur en français. */
export function contenuQr(d: DonneesQr): { ok: true; texte: string } | { ok: false; erreur: string } {
  if (!ibanValide(d.iban)) return { ok: false, erreur: "L'IBAN du créancier n'est pas valide (IBAN suisse ou liechtensteinois)." };
  if (estQrIban(d.iban)) return { ok: false, erreur: 'Un QR-IBAN exige une référence QR : utilisez un IBAN ordinaire.' };
  if (d.montant !== undefined && (d.montant <= 0 || d.montant > 99999999999)) return { ok: false, erreur: 'Le montant doit être compris entre 0.01 et 999 999 999.99.' };
  const lignes = [
    'SPC', '0200', '1',
    ibanCompact(d.iban),
    ...adresse(d.creancier),
    ...adresse(undefined), // créancier final : réservé, toujours vide
    d.montant === undefined ? '' : montantTexte(d.montant),
    d.monnaie,
    ...adresse(d.debiteur),
    'NON', '',
    (d.message ?? '').slice(0, 140),
    'EPD',
  ];
  return { ok: true, texte: lignes.join('\n') };
}
