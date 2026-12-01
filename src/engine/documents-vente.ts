// Module Facturation, étape 1 : documents de vente (maquette facturation-module.html validée le 30.11.2026).
// L'élève établit les documents ; il passe lui-même les écritures au journal (décision de l'enseignant du 30.11.2026).
// Règles de TVA vérifiées par l'expert-comptable le 30.11.2026 (LTVA, Infos TVA 04, 15 et 16 de l'AFC) :
// - TVA calculée par taux sur le total hors TVA de ce taux, chaque taux arrondi aux 5 centimes ;
// - rabais en pour cent appliqué au sous-total de chaque taux (prorata) ;
// - frais de port soumis à la TVA, au taux de la livraison ; facture à deux taux : au taux normal (variante admise
//   par l'AFC, Info 16, ch. 2.4.3) ;
// - prix TVA comprise : TVA = TTC × taux ÷ (100 + taux), arrondie aux 5 centimes, hors taxe = TTC − TVA ;
// - client établi à l'étranger (services) : pas de TVA suisse, lieu de la prestation au siège du destinataire
//   (art. 8 al. 1 LTVA), mention sur la facture ;
// - escompte sur le total TVA comprise, arrondi aux 5 centimes ; échéance et escompte comptés depuis la date du document.
// Moteur pur, montants en centimes.

import type { ChampAttendu } from './champs';
import type { DateISO } from './dates';
import { ajouterJours, montantEscompte, type Escompte } from './facturation';
import type { Centimes } from './money';
import { tvaSurHT, tvaSurTTC } from './tva';

// ---------- Fichiers de base ----------

export interface Adresse {
  rue?: string;
  numero?: string;
  npa: string;
  localite: string;
  /** Code pays ISO à deux lettres (CH par défaut). */
  pays?: string;
}

export interface EntrepriseFacturation extends Adresse {
  nom: string;
  /** Titulaire (raison individuelle), facultatif. */
  titulaire?: string;
  iban: string;
  numeroTva: string;
}

export interface ClientFacturation extends Adresse {
  code: string;
  nom: string;
}

export interface ArticleFacturation {
  code: string;
  designation: string;
  /** Prix unitaire, hors TVA (ou TVA comprise si le document est en prix TVA comprise). */
  prix: Centimes;
  /** Taux de TVA en dixièmes de pour cent (8,1 % = 81, 2,6 % = 26). */
  tauxTva: number;
  /** Unité affichée (pièce par défaut ; jour, heure, kg…). */
  unite?: string;
  /** Étape 4 (stock) : prix d'achat hors TVA, stock au début de la période, stock minimum. */
  prixAchat?: Centimes;
  stock?: number;
  minimum?: number;
}

export interface ConditionsPaiement {
  code: string;
  libelle: string;
  delaiNet: number;
  escompte?: Escompte;
}

export interface FichiersFacturation {
  entreprise: EntrepriseFacturation;
  clients: ClientFacturation[];
  articles: ArticleFacturation[];
  conditions: ConditionsPaiement[];
}

// ---------- Document de vente ----------

export interface LigneDocument {
  article: string;
  quantite: number;
}

export interface DocumentVente {
  /** Facture (par défaut) ou note de crédit (même calcul, montants en faveur du client, sans section de paiement). */
  type?: 'facture' | 'note-credit';
  numero: string;
  date: DateISO;
  client: string;
  lignes: LigneDocument[];
  /** Rabais en dixièmes de pour cent (5 % = 50). */
  rabais?: number;
  fraisPort?: Centimes;
  /** Frais de port donnés TVA comprise alors que les prix sont hors TVA (ec8c54) : le hors taxe s'en déduit. */
  portTTC?: boolean;
  conditions: string;
  /** Prix des articles et frais de port TVA comprise. */
  prixTTC?: boolean;
  dateLivraison?: DateISO;
  /** Référence du bulletin de livraison ou de la commande, imprimée sur le document. */
  reference?: string;
}

export const TAUX_NORMAL = 81;
export const MENTION_ETRANGER = 'Prestation non soumise à la TVA suisse (lieu de la prestation à l’étranger, art. 8 al. 1 LTVA).';

export const estEtranger = (c: Pick<Adresse, 'pays'> | undefined) => !!c && (c.pays ?? 'CH') !== 'CH';

export interface LigneCalculee extends LigneDocument {
  designation: string;
  unite: string;
  prix: Centimes;
  montant: Centimes;
  tauxTva: number;
}

export interface TotalTaux {
  taux: number;
  /** Sous-total des positions de ce taux. */
  positions: Centimes;
  rabais: Centimes;
  port: Centimes;
  ht: Centimes;
  tva: Centimes;
  ttc: Centimes;
}

export interface CalculDocument {
  lignes: LigneCalculee[];
  positions: Centimes;
  rabais: Centimes;
  port: Centimes;
  parTaux: TotalTaux[];
  ht: Centimes;
  tva: Centimes;
  ttc: Centimes;
  sansTva: boolean;
  echeance: DateISO;
  escompteJusquau: DateISO | null;
  montantEscompte: Centimes | null;
  aPayerAvecEscompte: Centimes | null;
}

const pourCent = (m: Centimes, dixiemes: number) => Math.round((m * dixiemes) / 1000);

/** Calcul complet d'un document ; erreurs en français si une donnée manque. */
export function calculDocument(f: FichiersFacturation, d: DocumentVente): { ok: true; valeur: CalculDocument } | { ok: false; erreurs: string[] } {
  const erreurs: string[] = [];
  const client = f.clients.find((c) => c.code === d.client);
  if (!client) erreurs.push(`Client inconnu : ${d.client}.`);
  // Une note de crédit n'a pas de conditions de paiement : délai nul, sans escompte.
  const cond = f.conditions.find((c) => c.code === d.conditions) ?? (d.type === 'note-credit' ? { code: '', libelle: '', delaiNet: 0 } : undefined);
  if (!cond) erreurs.push(`Conditions de paiement inconnues : ${d.conditions}.`);
  const lignes: LigneCalculee[] = [];
  for (const l of d.lignes) {
    const a = f.articles.find((x) => x.code === l.article);
    if (!a) { erreurs.push(`Article inconnu : ${l.article}.`); continue; }
    if (!(l.quantite > 0)) erreurs.push(`Quantité non valable pour ${a.designation}.`);
    lignes.push({ ...l, designation: a.designation, unite: a.unite ?? 'pce', prix: a.prix, montant: Math.round(l.quantite * a.prix), tauxTva: a.tauxTva });
  }
  if (lignes.length === 0) erreurs.push('Le document ne contient aucune position.');
  if (erreurs.length) return { ok: false, erreurs };

  const sansTva = estEtranger(client);
  const tauxDe = (l: LigneCalculee) => (sansTva ? 0 : l.tauxTva);
  const taux = [...new Set(lignes.map(tauxDe))].sort((a, b) => b - a);
  // Frais de port : au taux de la livraison ; à deux taux, au taux normal.
  const tauxPort = taux.length === 1 ? taux[0]! : TAUX_NORMAL;
  const portDonne = d.fraisPort ?? 0;
  const port = d.portTTC && !d.prixTTC ? portDonne - tvaSurTTC(portDonne, tauxPort) : portDonne;
  if (port && !taux.includes(tauxPort)) taux.push(tauxPort);
  const parTaux: TotalTaux[] = taux.map((t) => {
    const positions = lignes.filter((l) => tauxDe(l) === t).reduce((s, l) => s + l.montant, 0);
    const rabais = d.rabais ? pourCent(positions, d.rabais) : 0;
    const p = t === tauxPort ? port : 0;
    const base = positions - rabais + p;
    if (d.prixTTC) {
      const tva = tvaSurTTC(base, t);
      return { taux: t, positions, rabais, port: p, ht: base - tva, tva, ttc: base };
    }
    const tva = tvaSurHT(base, t);
    return { taux: t, positions, rabais, port: p, ht: base, tva, ttc: base + tva };
  });
  const somme = (k: keyof TotalTaux) => parTaux.reduce((s, x) => s + (x[k] as number), 0);
  const ttc = somme('ttc');
  const esc = cond!.escompte;
  return {
    ok: true,
    valeur: {
      lignes,
      positions: somme('positions'),
      rabais: somme('rabais'),
      port,
      parTaux,
      ht: somme('ht'),
      tva: somme('tva'),
      ttc,
      sansTva,
      echeance: ajouterJours(d.date, cond!.delaiNet),
      escompteJusquau: esc ? ajouterJours(d.date, esc.jours) : null,
      montantEscompte: esc ? montantEscompte(ttc, esc) : null,
      aPayerAvecEscompte: esc ? ttc - montantEscompte(ttc, esc) : null,
    },
  };
}

// ---------- Saisie de l'élève ----------

/**
 * Document de l'élève, enregistré comme les autres fiches (textes) : client, conditions, date, rabais (en %), port,
 * lignes a0/q0, a1/q1… et, quand l'exercice demande les calculs à l'élève, les montants (l0, l1…, positions, ht,
 * tva:81, ttc, echeance…). « valide » vaut « 1 » quand l'élève a validé le document.
 */
export type SaisieDocument = Record<string, string>;

export const lignesSaisies = (s: SaisieDocument): { index: number; article: string; quantite: string }[] =>
  Object.keys(s)
    .filter((k) => /^a\d+$/.test(k))
    .map((k) => Number(k.slice(1)))
    .sort((a, b) => a - b)
    .map((i) => ({ index: i, article: s[`a${i}`] ?? '', quantite: s[`q${i}`] ?? '' }))
    .filter((l) => l.article.trim() !== '');

const pc = (dixiemes: number) => `${String(dixiemes / 10).replace('.', ',')} %`;

/**
 * Champs attendus d'un document, pour la correction et les points : contenu (client, positions dans n'importe quel
 * ordre, rabais, port, conditions) et, si `calculsEleve`, les montants. Une position en trop compte comme un champ faux.
 */
export function champsDocument(f: FichiersFacturation, attendu: DocumentVente, saisie: SaisieDocument, calculsEleve: boolean): ChampAttendu[] {
  const r = calculDocument(f, attendu);
  if (!r.ok) return [];
  const c = r.valeur;
  const champs: ChampAttendu[] = [{ cle: 'client', libelle: 'Client', type: 'choix', attendu: attendu.client }];
  const saisies = lignesSaisies(saisie);
  const utilisees = new Set<number>();
  for (const l of c.lignes) {
    const s = saisies.find((x) => x.article === l.article && !utilisees.has(x.index));
    if (s) utilisees.add(s.index);
    if (!s) {
      champs.push({ cle: `manque:${l.article}`, libelle: `Position : ${l.designation}`, type: 'choix', attendu: l.article });
      if (calculsEleve) champs.push({ cle: `manque-montant:${l.article}`, libelle: `Montant : ${l.designation}`, type: 'chf', attendu: l.montant });
      continue;
    }
    champs.push({ cle: `q${s.index}`, libelle: `Quantité : ${l.designation}`, type: 'nombre', attendu: l.quantite });
    if (calculsEleve) champs.push({ cle: `l${s.index}`, libelle: `Montant : ${l.designation}`, type: 'chf', attendu: l.montant });
  }
  for (const s of saisies) {
    if (!utilisees.has(s.index)) champs.push({ cle: `a${s.index}`, libelle: 'Position en trop', type: 'choix', attendu: '' });
  }
  // Rabais et port : corrigés s'ils sont attendus, ou si l'élève en a saisi un (un champ vide vaut zéro).
  const saisiNonNul = (k: string) => (saisie[k] ?? '').trim() !== '' && Number((saisie[k] ?? '').replace(/['’\s%]/g, '').replace(',', '.')) !== 0;
  if (attendu.rabais || saisiNonNul('rabais')) champs.push({ cle: 'rabais', libelle: 'Rabais (%)', type: 'pc', attendu: (attendu.rabais ?? 0) / 10 });
  if (c.port || saisiNonNul('port')) champs.push({ cle: 'port', libelle: attendu.prixTTC ? 'Frais de port TVA comprise' : 'Frais de port hors TVA', type: 'chf', attendu: c.port });
  const nc = attendu.type === 'note-credit';
  // Note de crédit : pas de conditions de paiement ni d'échéance (avoir en faveur du client).
  if (!nc) champs.push({ cle: 'conditions', libelle: 'Conditions de paiement', type: 'choix', attendu: attendu.conditions });
  if (calculsEleve) {
    champs.push({ cle: 'positions', libelle: 'Total des positions', type: 'chf', attendu: c.positions });
    if (c.rabais) champs.push({ cle: 'rabaisMontant', libelle: `Rabais ${pc(attendu.rabais!)}`, type: 'chf', attendu: c.rabais });
    if (!c.sansTva) {
      champs.push({ cle: 'ht', libelle: 'Total hors TVA', type: 'chf', attendu: c.ht });
      for (const t of c.parTaux) champs.push({ cle: `tva:${t.taux}`, libelle: `TVA ${pc(t.taux)}`, type: 'chf', attendu: t.tva });
    }
    champs.push({ cle: 'ttc', libelle: 'Total à payer', type: 'chf', attendu: c.ttc });
    if (!nc) champs.push({ cle: 'echeance', libelle: 'Échéance', type: 'date', attendu: c.echeance });
    if (!nc && c.escompteJusquau && c.aPayerAvecEscompte !== null) {
      champs.push({ cle: 'escompteJusquau', libelle: "Escompte valable jusqu'au", type: 'date', attendu: c.escompteJusquau });
      champs.push({ cle: 'avecEscompte', libelle: 'Montant à payer avec escompte', type: 'chf', attendu: c.aPayerAvecEscompte });
    }
  }
  return champs;
}

/** Document de l'élève relu depuis sa saisie (aperçu et PDF), ou null s'il manque le client, les conditions ou une position. */
export function documentDeSaisie(numero: string, date: DateISO, s: SaisieDocument, prixTTC = false): DocumentVente | null {
  const lignes = lignesSaisies(s)
    .map((l) => ({ article: l.article, quantite: Number(l.quantite.replace(',', '.')) }))
    .filter((l) => l.quantite > 0);
  if (!s.client || lignes.length === 0) return null;
  const rabais = Math.round(Number((s.rabais ?? '').replace(',', '.').replace('%', '')) * 10) || 0;
  const port = Math.round(Number((s.port ?? '').replace(/['’\s]/g, '').replace(',', '.')) * 100) || 0;
  return { numero, date, client: s.client, lignes, conditions: s.conditions ?? '', ...(rabais ? { rabais } : {}), ...(port ? { fraisPort: port } : {}), ...(prixTTC ? { prixTTC } : {}) };
}

// ---------- Exercice ----------

/** Pièce source d'un document (bon de commande du client, bulletin de livraison), montrée à l'élève. */
export interface PieceSource {
  type: 'commande' | 'livraison';
  numero: string;
  date: DateISO;
  lignes: LigneDocument[];
  /** Remarque imprimée sur la pièce (par exemple les frais de transport). */
  remarque?: string;
}

export interface DocumentAEtablir {
  attendu: DocumentVente;
  /** Consigne de la direction pour ce document (conditions, rabais, date). */
  consigne: string;
  sources: PieceSource[];
}

/** Module Facturation d'un exercice : fichiers de base préparés et documents que l'élève établit. */
export interface ModuleFacturation {
  fichiers: FichiersFacturation;
  documents: DocumentAEtablir[];
  /** L'élève calcule lui-même les montants (2ème CFC) ; sinon le module les calcule et seul le contenu est corrigé. */
  calculsEleve: boolean;
  /** Étape 2 : contrôle des débiteurs (rapprochement des encaissements, situations, rappels). */
  debiteurs?: ControleDebiteurs;
  /** Étape 3 : factures des fournisseurs (contrôle, paiements, factures ouvertes). */
  creanciers?: ControleCreanciers;
  /** Étape 4 : état du stock (mouvements de la période, valeur, articles à recommander). */
  stock?: ControleStock;
  /** Situation complète : pièces du jour à trier (ce qu'il faut faire de chacune). */
  pieces?: PieceATraiter[];
}

// ---------- Étape 2 : débiteurs (rapprochement des encaissements, situations, rappels) ----------
// D'après le manuel CREME, vol. 3, ch. 25 (ec8c57) ; frais de rappel soumis à la TVA, au taux de la facture rappelée
// (Info TVA 04 de l'AFC, ch. 3.8.2.3, vérifié par l'expert-comptable le 30.11.2026). Le module suppose des factures
// au taux normal (8,1 %) : une facture à 2,6 % demanderait d'indiquer son taux (non prévu à l'étape 2).

/** Facture ouverte au début du contrôle (état des débiteurs). */
export interface FactureDebiteur {
  numero: string;
  client: string;
  date: DateISO;
  total: Centimes;
  conditions: string;
  /** Note de crédit déjà imputée sur la facture. */
  noteCredit?: { numero: string; montant: Centimes };
}

/** Encaissement du relevé bancaire ou de la caisse. */
export interface CreditDebiteur {
  id: string;
  date: DateISO;
  donneur: string;
  montant: Centimes;
  /** Provenance affichée : relevé bancaire (par défaut) ou ticket de caisse. */
  source?: 'banque' | 'caisse';
  /** Corrigé : facture réellement payée, ou « aucune » (encaissement sans rapport avec une facture). */
  facture: string;
}

export interface ControleDebiteurs {
  /** Jour du contrôle. */
  date: DateISO;
  factures: FactureDebiteur[];
  credits: CreditDebiteur[];
  /** Factures pour lesquelles un rappel est attendu. */
  rappels: string[];
  /** Conditions du rappel : frais TVA comprise et nouveau délai en jours. */
  fraisRappel: Centimes;
  delaiRappel: number;
}

export const AUCUNE_FACTURE = 'aucune';

export type SituationDebiteur = 'payee' | 'escompte-justifie' | 'escompte-hors-delai' | 'partiel' | 'echue' | 'pas-echue';

export const LIBELLES_SITUATION_DEBITEUR: Record<SituationDebiteur, string> = {
  payee: 'Payée',
  'escompte-justifie': 'Payée, escompte justifié',
  'escompte-hors-delai': 'Escompte déduit hors délai (à réclamer)',
  partiel: 'Paiement partiel (solde à relancer)',
  echue: 'Non payée, échue (rappel)',
  'pas-echue': 'Non payée, pas encore échue',
};

/** Montant dû d'une facture, après la note de crédit. */
export const montantDu = (f: FactureDebiteur) => f.total - (f.noteCredit?.montant ?? 0);

export function situationDebiteur(fichiers: FichiersFacturation, c: ControleDebiteurs, f: FactureDebiteur): { situation: SituationDebiteur; reste: Centimes } {
  const du = montantDu(f);
  const credits = c.credits.filter((x) => x.facture === f.numero);
  const paye = credits.reduce((s, x) => s + x.montant, 0);
  const cond = fichiers.conditions.find((x) => x.code === f.conditions);
  if (credits.length === 0) return { situation: c.date > ajouterJours(f.date, cond?.delaiNet ?? 30) ? 'echue' : 'pas-echue', reste: du };
  if (paye >= du) return { situation: 'payee', reste: 0 };
  if (cond?.escompte) {
    const esc = montantEscompte(du, cond.escompte);
    if (paye === du - esc) {
      const dernier = credits.map((x) => x.date).sort().at(-1)!;
      return dernier <= ajouterJours(f.date, cond.escompte.jours) ? { situation: 'escompte-justifie', reste: 0 } : { situation: 'escompte-hors-delai', reste: esc };
    }
  }
  return { situation: 'partiel', reste: du - paye };
}

/** Rappel : nouveau délai et montant à payer (solde dû + frais de rappel TVA comprise). */
export function calculRappel(fichiers: FichiersFacturation, c: ControleDebiteurs, f: FactureDebiteur): { jusquau: DateISO; montant: Centimes; fraisTva: Centimes } {
  const reste = situationDebiteur(fichiers, c, f).reste;
  return { jusquau: ajouterJours(c.date, c.delaiRappel), montant: reste + c.fraisRappel, fraisTva: tvaSurTTC(c.fraisRappel, TAUX_NORMAL) };
}

/**
 * Champs du contrôle des débiteurs : facture payée par chaque encaissement (ou aucune), situation et reste de chaque
 * facture, puis pour chaque rappel attendu sa présence, le nouveau délai et le montant ; un rappel établi sans raison
 * compte comme un champ faux. Saisies dans `fiche.controle` : c:ID, s:NUM, r:NUM, rp:NUM (« 1 »), rpj:NUM, rpm:NUM.
 */
export function champsDebiteurs(fichiers: FichiersFacturation, c: ControleDebiteurs, saisie: Record<string, string>): ChampAttendu[] {
  const champs: ChampAttendu[] = c.credits.map((x) => ({ cle: `c:${x.id}`, libelle: `Encaissement du ${x.date.split('-').reverse().join('.')}, ${x.donneur}`, type: 'choix', attendu: x.facture }));
  for (const f of c.factures) {
    const s = situationDebiteur(fichiers, c, f);
    champs.push({ cle: `s:${f.numero}`, libelle: `Situation de la facture ${f.numero}`, type: 'choix', attendu: s.situation });
    champs.push({ cle: `r:${f.numero}`, libelle: `Reste à encaisser, facture ${f.numero}`, type: 'chf', attendu: s.reste });
  }
  for (const f of c.factures) {
    if (c.rappels.includes(f.numero)) {
      const r = calculRappel(fichiers, c, f);
      champs.push({ cle: `rp:${f.numero}`, libelle: `Rappel de la facture ${f.numero}`, type: 'choix', attendu: '1' });
      champs.push({ cle: `rpj:${f.numero}`, libelle: `Rappel ${f.numero} : payable jusqu'au`, type: 'date', attendu: r.jusquau });
      champs.push({ cle: `rpm:${f.numero}`, libelle: `Rappel ${f.numero} : montant à payer`, type: 'chf', attendu: r.montant });
    } else if (saisie[`rp:${f.numero}`] === '1') {
      champs.push({ cle: `rp:${f.numero}`, libelle: `Rappel de la facture ${f.numero} (pas nécessaire)`, type: 'choix', attendu: '' });
    }
  }
  return champs;
}

// ---------- Étape 3 : créanciers (factures des fournisseurs, contrôle, paiements, factures ouvertes) ----------
// D'après le manuel CREME, vol. 3, ch. 25 (ec8c58) : contrôle commande, livraison et facture ; note de crédit déduite
// avant l'escompte ; escompte compté dès la facture, dès la livraison ou dès la note de crédit, selon la condition
// écrite sur la facture (simple condition contractuelle, vérifié par l'expert-comptable le 30.11.2026).

export interface FournisseurFacturation extends Adresse {
  code: string;
  nom: string;
  iban: string;
}

export interface LigneFournisseur {
  designation: string;
  commande: number;
  /** Quantité reçue en bon état (bulletin de livraison et contrôle de réception). */
  livre: number;
  facture: number;
  /** Prix unitaire hors TVA. */
  prix: Centimes;
}

export interface FactureFournisseur {
  numero: string;
  fournisseur: string;
  date: DateISO;
  dateLivraison: DateISO;
  tauxTva: number;
  lignes: LigneFournisseur[];
  delaiNet: number;
  escompte?: Escompte & { depart: 'facture' | 'livraison' | 'noteCredit' };
  noteCredit?: { numero: string; date: DateISO; montant: Centimes };
  /** Ordre de paiement à préparer pour cette date (absent : pas encore payée). */
  paiement?: DateISO;
  /** Remarque de la réception (contrôle de la livraison). */
  remarque?: string;
}

export interface ControleCreanciers {
  fournisseurs: FournisseurFacturation[];
  factures: FactureFournisseur[];
  /** Jour de la liste des factures ouvertes. */
  date: DateISO;
}

const ttcDe = (ht: Centimes, taux: number) => ht + tvaSurHT(ht, taux);

/** Montants d'une facture fournisseur : facturé, dû après contrôle et note de crédit, escompte et paiement. */
export function calculCreancier(fa: FactureFournisseur) {
  const htFacture = fa.lignes.reduce((s, l) => s + l.facture * l.prix, 0);
  const facture = ttcDe(htFacture, fa.tauxTva);
  const accepte = ttcDe(fa.lignes.reduce((s, l) => s + Math.min(l.livre, l.facture) * l.prix, 0), fa.tauxTva);
  const du = accepte - (fa.noteCredit?.montant ?? 0);
  // Escompte « dès la note de crédit » sans note de crédit : aucun délai d'escompte (pas de repli sur la facture).
  const base = fa.escompte ? (fa.escompte.depart === 'livraison' ? fa.dateLivraison : fa.escompte.depart === 'noteCredit' ? fa.noteCredit?.date ?? null : fa.date) : null;
  const escompteJusquau = fa.escompte && base ? ajouterJours(base, fa.escompte.jours) : null;
  const escompteDeduit = !!fa.paiement && !!escompteJusquau && fa.paiement <= escompteJusquau;
  const montant = escompteDeduit ? du - montantEscompte(du, fa.escompte!) : du;
  return { htFacture, tvaFacture: facture - htFacture, facture, ecart: facture - accepte, du, escompteJusquau, escompteDeduit, montant, echeance: ajouterJours(fa.date, fa.delaiNet) };
}

export type SituationCreancier = 'payee' | 'ouverte' | 'echue';
export const LIBELLES_SITUATION_CREANCIER: Record<SituationCreancier, string> = {
  payee: 'Payée',
  ouverte: 'Ouverte, pas encore échue',
  echue: 'Ouverte et échue (à payer sans tarder)',
};

export function situationCreancier(c: ControleCreanciers, fa: FactureFournisseur): { situation: SituationCreancier; reste: Centimes } {
  const k = calculCreancier(fa);
  if (fa.paiement && fa.paiement <= c.date) return { situation: 'payee', reste: 0 };
  return { situation: c.date > k.echeance ? 'echue' : 'ouverte', reste: k.du };
}

/**
 * Champs d'une facture fournisseur (saisies dans `fiche.paiements[numero]`) : montant dû après contrôle, dernier jour
 * de l'escompte, puis pour l'ordre de paiement l'escompte déduit (oui ou non) et le montant ; et la liste des factures
 * ouvertes (`fiche.paiements.ouvertes` : s:NUM, r:NUM). Un exercice n'a pas à la fois ces factures et les anciens
 * ordres de paiement (`DonneesFacturation.paiements`), qui partagent `fiche.paiements` ; « ouvertes » est réservé.
 */
export function champsCreancier(fa: FactureFournisseur): ChampAttendu[] {
  const k = calculCreancier(fa);
  const champs: ChampAttendu[] = [{ cle: 'du', libelle: `Facture ${fa.numero} : montant dû après contrôle`, type: 'chf', attendu: k.du }];
  if (k.escompteJusquau) champs.push({ cle: 'escompteJusquau', libelle: `Facture ${fa.numero} : escompte valable jusqu'au`, type: 'date', attendu: k.escompteJusquau });
  if (fa.paiement) {
    champs.push({ cle: 'escompte', libelle: `Facture ${fa.numero} : escompte déduit ?`, type: 'choix', attendu: k.escompteDeduit ? 'oui' : 'non' });
    champs.push({ cle: 'montant', libelle: `Facture ${fa.numero} : montant à payer`, type: 'chf', attendu: k.montant });
  }
  return champs;
}

export function champsOuvertes(c: ControleCreanciers): ChampAttendu[] {
  return c.factures.flatMap((fa): ChampAttendu[] => {
    const s = situationCreancier(c, fa);
    return [
      { cle: `s:${fa.numero}`, libelle: `Situation de la facture ${fa.numero} au ${c.date.split('-').reverse().join('.')}`, type: 'choix', attendu: s.situation },
      { cle: `r:${fa.numero}`, libelle: `Reste à payer, facture ${fa.numero}`, type: 'chf', attendu: s.reste },
    ];
  });
}

// ---------- Étape 4 : articles et stock ----------
// D'après le manuel CREME, vol. 3, ch. 25 (ec8c56 et ec8c58 : inventaire et mouvements de stock) : stock final =
// stock initial + entrées − sorties ; valeur au prix d'achat hors TVA ; article à recommander sous le minimum.

export interface MouvementStock {
  date: DateISO;
  article: string;
  /** Entrée (réception, retour d'un client) positive, sortie (livraison) négative. */
  quantite: number;
  libelle: string;
}

export interface ControleStock {
  /** Jour de l'état du stock. */
  date: DateISO;
  mouvements: MouvementStock[];
}

export function calculStock(f: FichiersFacturation, s: ControleStock) {
  return f.articles
    .filter((a) => a.stock !== undefined)
    .map((a) => {
      const mv = s.mouvements.filter((x) => x.article === a.code);
      const entrees = mv.filter((x) => x.quantite > 0).reduce((t, x) => t + x.quantite, 0);
      const sorties = -mv.filter((x) => x.quantite < 0).reduce((t, x) => t + x.quantite, 0);
      const final = a.stock! + entrees - sorties;
      return { code: a.code, designation: a.designation, initial: a.stock!, entrees, sorties, final, valeur: Math.round(final * (a.prixAchat ?? 0)), aCommander: a.minimum !== undefined && final < a.minimum };
    });
}

/** Champs de l'état du stock (saisies dans `fiche.stock`) : stock final, valeur, à recommander, valeur totale. */
export function champsStock(f: FichiersFacturation, s: ControleStock): ChampAttendu[] {
  const lignes = calculStock(f, s);
  return [
    ...lignes.flatMap((l): ChampAttendu[] => [
      { cle: `st:${l.code}`, libelle: `Stock final : ${l.designation}`, type: 'nombre', attendu: l.final },
      { cle: `va:${l.code}`, libelle: `Valeur du stock : ${l.designation}`, type: 'chf', attendu: l.valeur },
      { cle: `cmd:${l.code}`, libelle: `À recommander : ${l.designation}`, type: 'choix', attendu: l.aCommander ? 'oui' : 'non' },
    ]),
    { cle: 'total', libelle: 'Valeur totale du stock', type: 'chf', attendu: lignes.reduce((t, l) => t + l.valeur, 0) },
  ];
}

// ---------- Pièces à traiter (situation complète, maquette écran B) ----------

export type ActionPiece = 'facturer' | 'note-credit' | 'rapprocher' | 'rappel' | 'controler-payer' | 'information';
export const LIBELLES_ACTION_PIECE: Record<ActionPiece, string> = {
  facturer: 'Livrer, puis établir la facture',
  'note-credit': 'Établir une note de crédit',
  rapprocher: 'Rapprocher des factures ouvertes',
  rappel: 'Relancer (rappel)',
  'controler-payer': 'Contrôler, puis payer',
  information: 'Information, rien à faire',
};

/**
 * Contrôle des données du module avant distribution (éditeur, 01.12.2026) : numéros vides ou en double (ils servent de
 * clé dans les vues de l'élève) et renvois vers un client, une facture, un fournisseur ou un article absent.
 */
export function controlerModuleFacturation(m: ModuleFacturation): string[] {
  const e: string[] = [];
  const uniques = (quoi: string, valeurs: string[]) => {
    const vus = new Set<string>();
    for (const v of valeurs) {
      if (!v.trim()) e.push(`${quoi} : un numéro est vide.`);
      else if (vus.has(v)) e.push(`${quoi} : le numéro ${v} figure deux fois.`);
      vus.add(v);
    }
  };
  const clients = new Set(m.fichiers.clients.map((c) => c.code));
  const articles = new Set(m.fichiers.articles.map((a) => a.code));
  uniques('Clients', m.fichiers.clients.map((c) => c.code));
  uniques('Articles', m.fichiers.articles.map((a) => a.code));
  uniques('Documents à établir', m.documents.map((d) => d.attendu.numero));
  if (m.pieces) uniques('Pièces à traiter', m.pieces.map((p) => p.numero));
  if (m.debiteurs) {
    const d = m.debiteurs;
    uniques('Débiteurs, factures ouvertes', d.factures.map((f) => f.numero));
    uniques('Débiteurs, encaissements', d.credits.map((k) => k.id));
    const numeros = new Set(d.factures.map((f) => f.numero));
    for (const f of d.factures) if (!clients.has(f.client)) e.push(`Débiteurs : la facture ${f.numero || '(sans numéro)'} cite un client absent du fichier.`);
    d.credits.forEach((k, i) => {
      if (k.facture !== AUCUNE_FACTURE && !numeros.has(k.facture)) e.push(`Débiteurs : l'encaissement ${i + 1} cite la facture ${k.facture}, absente.`);
    });
  }
  if (m.creanciers) {
    const c = m.creanciers;
    uniques('Créanciers, fournisseurs', c.fournisseurs.map((f) => f.code));
    uniques('Créanciers, factures reçues', c.factures.map((f) => f.numero));
    const codes = new Set(c.fournisseurs.map((f) => f.code));
    for (const f of c.factures) if (!codes.has(f.fournisseur)) e.push(`Créanciers : la facture ${f.numero || '(sans numéro)'} cite un fournisseur absent.`);
  }
  if (m.stock) m.stock.mouvements.forEach((mv, i) => { if (!articles.has(mv.article)) e.push(`Stock : le mouvement ${i + 1} cite un article absent.`); });
  return [...new Set(e)];
}

export interface PieceATraiter {
  numero: string;
  /** Description de la pièce (courrier, e-mail, avis bancaire…). */
  libelle: string;
  /** Texte de la pièce montré à l'élève. */
  texte?: string;
  action: ActionPiece;
  /** Pièce urgente : elle doit passer avant toutes les pièces non urgentes (décision de l'enseignant du 30.11.2026). */
  urgente?: boolean;
}

/**
 * Champs des pièces à traiter (saisies dans `fiche.pieces`) : l'action attendue pour chaque pièce, puis, pour chaque
 * pièce urgente, sa priorité (décision de l'enseignant du 30.11.2026 : seules les urgences sont corrigées ; depuis le
 * 01.12.2026, une pièce à traiter laissée sans priorité rend l'urgence fausse). Une
 * pièce urgente est juste si sa priorité est plus haute (numéro plus petit) que celle de toutes les pièces non
 * urgentes ; les pièces « information » ne comptent pas, l'ordre entre deux urgences est libre. Le contrôle se fait
 * sur la saisie complétée par `saisiePieces` (clé calculée u:NUM).
 */
export function champsPieces(pieces: PieceATraiter[]): ChampAttendu[] {
  return [
    ...pieces.map((p): ChampAttendu => ({ cle: `a:${p.numero}`, libelle: `Pièce ${p.numero} : ce qu'il faut faire`, type: 'choix', attendu: p.action })),
    ...pieces.filter((p) => p.urgente).map((p): ChampAttendu => ({ cle: `u:${p.numero}`, libelle: `Pièce ${p.numero} : à traiter en priorité`, type: 'choix', attendu: '1' })),
  ];
}

/** Saisie des pièces complétée par le résultat du contrôle des urgences (u:NUM = « 1 » si l'urgence passe avant). */
export function saisiePieces(pieces: PieceATraiter[], saisie: Record<string, string> | undefined): Record<string, string> {
  const s = { ...(saisie ?? {}) };
  const rang = (p: PieceATraiter) => {
    const n = Number((s[`p:${p.numero}`] ?? '').trim());
    return (s[`p:${p.numero}`] ?? '').trim() && Number.isFinite(n) ? n : null;
  };
  const autres = pieces.filter((p) => !p.urgente && p.action !== 'information').map(rang);
  for (const p of pieces.filter((x) => x.urgente)) {
    const r = rang(p);
    // Décision du 01.12.2026 : une pièce à traiter laissée sans priorité compte comme une erreur.
    const ok = r !== null && autres.every((a) => a !== null && r < a);
    if (r !== null) s[`u:${p.numero}`] = ok ? '1' : '0';
  }
  return s;
}
