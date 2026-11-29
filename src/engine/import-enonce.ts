// Import d'un énoncé (maquette public/maquettes/import-enonce.html, validée le 29.11.2026) : l'enseignant dépose un
// document (PDF avec texte, Word, LibreOffice, texte) ; on en tire ici, à partir du texte seul, ce qui ressemble à
// l'entreprise, à la période, au bilan d'ouverture et aux opérations. Tout est proposé, rien n'est décidé : l'enseignant
// relit et corrige avant de créer l'exercice. Aucun compte n'est créé : un nom du document est rattaché à un compte du
// plan du cours seulement s'il porte exactement le même nom ; sinon le rattachement est une proposition à confirmer.
// Décision du 29.11.2026 : le texte des opérations reste celui du document ; le corrigé ne se reconnaît pas, il se saisit.

import type { Centimes } from './money';
import type { Compte } from './plan';
import type { FormeJuridique } from './dossier';

// ---------- Montants ----------

export interface MontantTrouve {
  /** Position dans le texte (début inclus, fin exclue). */
  debut: number;
  fin: number;
  centimes: Centimes;
}

/**
 * Montants écrits dans un texte : avec deux décimales (1'234.50, 1 234,50, 1’234.50, 85.00), ou entiers précédés ou
 * suivis de « CHF » / « fr. ». Les années, quantités et pour cent ne sont pas des montants.
 */
export function montantsDans(texte: string): MontantTrouve[] {
  const r: MontantTrouve[] = [];
  const motif = /(?<![\d'’.,])(\d{1,3}(?:['’   ]\d{3})+|\d+)([.,]\d{2})?(?![\d])(?:\s*(?:CHF|fr\.|francs)\b)?/gi;
  for (const m of texte.matchAll(motif)) {
    const entier = m[1]!.replace(/['’   ]/g, '');
    const dec = m[2];
    const avant = texte.slice(Math.max(0, m.index! - 5), m.index!);
    const monnaie = /(CHF|fr\.)\s*$/i.test(avant) || /(CHF|fr\.|francs)$/i.test(m[0]);
    if (!dec && !monnaie) continue;
    // Une date (03.01 ou 03.01.2026) n'est pas un montant.
    const apres = texte.slice(m.index! + m[0].length);
    if (dec && /^[.]\d/.test(apres)) continue;
    if (dec && entier.length <= 2 && /^\.\d{2}$/.test(dec) && /^[.]?\s/.test(apres) === false && /^\.\d{2,4}/.test(apres)) continue;
    const centimes = Number(entier) * 100 + (dec ? Number(dec.slice(1)) : 0);
    if (centimes <= 0) continue;
    const fin = m.index! + m[1]!.length + (dec?.length ?? 0);
    r.push({ debut: m.index!, fin, centimes });
  }
  return r;
}

// ---------- Dates ----------

const DATE = /\b(\d{1,2})\.(\d{1,2})(?:\.(?:(\d{4})|(\d{2})))?(?![\d.])/;

function dateIso(j: string, m: string, annee: number): string | null {
  const jj = Number(j);
  const mm = Number(m);
  if (mm < 1 || mm > 12 || jj < 1 || jj > 31) return null;
  return `${annee}-${String(mm).padStart(2, '0')}-${String(jj).padStart(2, '0')}`;
}

// ---------- Énoncé reconnu ----------

export interface OperationReconnue {
  numero: string;
  /** Date ISO, ou null si le document n'en donne pas. */
  date: string | null;
  texte: string;
}

export interface PosteReconnu {
  /** Nom tel qu'il est écrit dans le document. */
  nom: string;
  centimes: Centimes;
  /** Côté indiqué par le document (titre « Actif » / « Passif »), s'il y en a un. */
  cote: 'actif' | 'passif' | null;
}

export interface EnonceReconnu {
  entreprise: string;
  formeJuridique: FormeJuridique;
  debut: string;
  fin: string;
  operations: OperationReconnue[];
  bilan: PosteReconnu[];
  /** Lignes qui ne sont ni une opération ni un poste du bilan : introduction et consigne. */
  consigne: string[];
}

/** Début d'une opération : « 1. », « 1) », « 1 - », « Op. 1 : », « Opération 12a. ». */
const OPERATION = /^\s*(?:op(?:ération)?\.?\s*)?(\d{1,3}[a-z]?)\s*[.):\-–]\s+(.+)$/i;
const TITRE_BILAN = /bilan\s+(d['’]\s*ouverture|initial|au\s+1(?:er)?\.?\s*janvier|au\s+01\.01)/i;
const MOTS_EXCLUS = /^(total|totaux|actif|passif|bilan|somme|solde)s?\b/i;

function normaliser(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Forme juridique d'après le texte (par défaut, raison individuelle). */
function formeDe(texte: string): FormeJuridique {
  if (/\bS\.?\s?A\b|soci[ée]t[ée] anonyme/.test(texte)) return 'SA';
  if (/\bS[àa]rl\b|responsabilit[ée] limit[ée]e/i.test(texte)) return 'Sàrl';
  return 'raison individuelle';
}

/** Postes « nom montant » d'une ligne du bilan (séparés par ; , tabulation, ou plusieurs paires sur une ligne). */
function postesDeLigne(ligne: string, cote: 'actif' | 'passif' | null): PosteReconnu[] {
  const r: PosteReconnu[] = [];
  let reste = ligne.replace(TITRE_BILAN, ' ').replace(/^[^:]*bilan[^:]*:/i, ' ');
  for (const m of montantsDans(reste).reverse()) {
    const avant = reste.slice(0, m.debut).replace(/[\s;,:=·•\-–]+$/, '');
    const morceau = avant.split(/[;\t]|\s{2,}|(?<=\d)\s+(?=[A-Za-zÀ-ÿ])/).pop() ?? '';
    const nom = morceau.replace(/[:=·•\-–]+\s*$/, '').replace(/^\s*[:,·•\-–]+/, '').replace(/\bCHF\b|\bfr\.\s*$/gi, '').trim();
    if (nom && /[A-Za-zÀ-ÿ]{2,}/.test(nom) && !MOTS_EXCLUS.test(nom)) r.unshift({ nom, centimes: m.centimes, cote });
    reste = avant.slice(0, avant.length - morceau.length);
  }
  return r;
}

/**
 * Analyse le texte d'un énoncé. Les lignes vides séparent les paragraphes ; une ligne qui ne commence pas par un numéro
 * et suit une opération inachevée (sans point final) la continue (retour à la ligne d'un PDF).
 */
export function analyserEnonce(texte: string, anneeParDefaut = new Date().getFullYear()): EnonceReconnu {
  const lignes = texte.replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/g, '').replace(/^\s+/g, ''));
  const tout = lignes.join(' ');
  // Période : deux dates complètes (« du 01.01.2026 au 31.12.2026 »), sinon l'année la plus citée.
  const completes = [...tout.matchAll(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g)];
  const annees = completes.map((m) => Number(m[3]));
  const annee = annees.length ? annees.sort((a, b) => annees.filter((x) => x === b).length - annees.filter((x) => x === a).length)[0]! : anneeParDefaut;
  const periode = tout.match(/du\s+(\d{1,2})\.(\d{1,2})\.(\d{4})\s+au\s+(\d{1,2})\.(\d{1,2})\.(\d{4})/i);
  const debut = (periode && dateIso(periode[1]!, periode[2]!, Number(periode[3]))) || `${annee}-01-01`;
  const fin = (periode && dateIso(periode[4]!, periode[5]!, Number(periode[6]))) || `${annee}-12-31`;
  const anneeOps = Number(debut.slice(0, 4));

  const operations: OperationReconnue[] = [];
  const bilan: PosteReconnu[] = [];
  const consigne: string[] = [];
  let dansBilan = false;
  let cote: 'actif' | 'passif' | null = null;
  let derniere: OperationReconnue | null = null;
  let entreprise = '';

  for (const ligne of lignes) {
    if (!ligne) {
      derniere = null;
      continue;
    }
    const op = ligne.match(OPERATION);
    if (op && !(dansBilan && montantsDans(ligne).length > 1 && !/[a-z]{4,}.*[a-z]{4,}/i.test(op[2]!.replace(/[\d'’.,\s]/g, '')))) {
      dansBilan = false;
      let reste = op[2]!.trim();
      let date: string | null = null;
      const d = reste.match(new RegExp(`^${DATE.source}\\s*[:,\\-–]?\\s*`));
      if (d) {
        date = dateIso(d[1]!, d[2]!, d[3] ? Number(d[3]) : d[4] ? 2000 + Number(d[4]) : anneeOps);
        reste = reste.slice(d[0].length);
      }
      derniere = { numero: op[1]!, date, texte: reste };
      operations.push(derniere);
      continue;
    }
    if (derniere && !/[.!?»]$/.test(derniere.texte)) {
      derniere.texte = `${derniere.texte} ${ligne}`;
      continue;
    }
    derniere = null;
    if (TITRE_BILAN.test(ligne)) {
      dansBilan = true;
      cote = null;
    }
    if (dansBilan) {
      if (/^actifs?\b/i.test(ligne)) cote = 'actif';
      else if (/^passifs?\b/i.test(ligne)) cote = 'passif';
      const postes = postesDeLigne(ligne, cote);
      if (postes.length) {
        bilan.push(...postes);
        continue;
      }
      if (/^(actifs?|passifs?)\s*:?$/i.test(ligne) || TITRE_BILAN.test(ligne)) continue;
      if (!montantsDans(ligne).length && bilan.length) dansBilan = false;
    }
    if (!entreprise && operations.length === 0) {
      // Titre : la partie après « · », « : » ou « – » de la première ligne (« Exercice 7 · Fleurs du Bourg »).
      const t = ligne.split(/\s[·:–-]\s/).pop()!.trim();
      if (t.length <= 60 && !montantsDans(t).length) {
        entreprise = t.replace(/^exercice\s+\d+\s*/i, '').trim() || t;
        continue;
      }
    }
    consigne.push(ligne);
  }
  return { entreprise, formeJuridique: formeDe(tout), debut, fin, operations, bilan, consigne };
}

// ---------- Rattachement des comptes ----------

export interface Rattachement {
  numero: string;
  /** « identique » : même nom que le compte du plan ; « propose » : à confirmer par l'enseignant. */
  certitude: 'identique' | 'propose';
}

/**
 * Compte du plan du cours pour un nom du document. Nom identique (sans accents ni majuscules) : rattaché. Sinon, une
 * proposition : le compte dont le nom commence par celui du document, ou qui en contient tous les mots ; parmi
 * plusieurs, celui du côté indiqué, puis le nom le plus court. Rien de trouvé : null (l'enseignant choisit).
 */
export function rattacherCompte(nom: string, comptes: readonly Compte[], cote: 'actif' | 'passif' | null = null): Rattachement | null {
  const n = normaliser(nom);
  if (!n) return null;
  const bilanSeul = comptes.filter((c) => c.type === 'actif' || c.type === 'passif');
  const identique = bilanSeul.find((c) => normaliser(c.intitule) === n);
  if (identique) return { numero: identique.numero, certitude: 'identique' };
  const mots = n.split(' ').filter((m) => m.length > 2);
  const candidats = bilanSeul.filter((c) => {
    const i = normaliser(c.intitule);
    return i.startsWith(`${n} `) || (mots.length > 0 && mots.every((m) => ` ${i} `.includes(` ${m} `) || ` ${i} `.includes(` ${m.replace(/s$/, '')} `)));
  });
  if (!candidats.length) return null;
  const score = (c: Compte) => (cote && c.type === cote ? 0 : 1) * 1000 + (normaliser(c.intitule).startsWith(n) ? 0 : 100) + c.intitule.length;
  const choisi = [...candidats].sort((a, b) => score(a) - score(b) || a.numero.localeCompare(b.numero))[0]!;
  return { numero: choisi.numero, certitude: 'propose' };
}

// ---------- Contrôle du corrigé ----------

export interface MontantAVerifier {
  piece: string;
  centimes: Centimes;
}

/** Clé d'un montant marqué « justifié » par l'enseignant. */
export const cleJustifie = (m: MontantAVerifier) => `${m.piece}|${m.centimes}`;

/**
 * Garde-fou contre un montant mal lu ou mal recopié : pour chaque opération, les montants du corrigé qui ne figurent
 * pas dans son texte (ni comme somme ou différence de deux montants du texte). Les montants marqués « justifiés » par
 * l'enseignant ne sont plus signalés.
 */
export function montantsHorsTexte(
  operations: readonly { numero: string; texte: string }[],
  corrige: readonly { piece: string; lignes: readonly { montant: Centimes }[] }[],
  justifies: readonly string[] = [],
): MontantAVerifier[] {
  const r: MontantAVerifier[] = [];
  for (const c of corrige) {
    const op = operations.find((o) => o.numero === c.piece);
    if (!op) continue;
    const dansTexte = montantsDans(op.texte).map((m) => m.centimes);
    const admis = new Set(dansTexte);
    for (const a of dansTexte) for (const b of dansTexte) if (a !== b) {
      admis.add(a + b);
      admis.add(Math.abs(a - b));
    }
    for (const montant of new Set(c.lignes.map((l) => l.montant))) {
      const m = { piece: c.piece, centimes: montant };
      if (!admis.has(montant) && !justifies.includes(cleJustifie(m))) r.push(m);
    }
  }
  return r;
}
