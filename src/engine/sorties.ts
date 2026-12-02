// Sorties de la page pendant une évaluation (demande de l'enseignant du 02.12.2026, maquette
// `public/maquettes/sorties-evaluation.html`). Évaluations notées et formatives : chaque fois que l'élève quitte la page
// (autre onglet, fenêtre réduite, autre application, sortie du plein écran), l'heure et la durée sont notées dans sa
// copie. Une sortie de moins de 2 secondes n'est pas comptée (notification, clic hors de la fenêtre). Rien n'est envoyé
// en ligne : les sorties voyagent dans le fichier `.compta-copie.json`. C'est un indice, pas une preuve.
import type { Mode } from './exercice';

export interface SortiePage {
  /** Début de la sortie (date et heure ISO). */
  depart: string;
  /** Durée en secondes entières. */
  secondes: number;
  /** Cause de la sortie : page quittée (onglet, fenêtre, application) ou plein écran quitté. */
  cause: 'page' | 'pleinEcran';
}

/** Une sortie plus courte n'est pas comptée. */
export const SEUIL_SORTIE_SECONDES = 2;

/** Le suivi vaut pour toutes les évaluations, notées et formatives ; jamais en entraînement. */
export const suiviSorties = (mode: Mode): boolean => mode !== 'entrainement';

/** Ajoute une sortie terminée, si elle dure au moins le seuil ; la liste d'origine n'est pas modifiée. */
export function noterSortie(sorties: readonly SortiePage[] | undefined, depart: Date, retour: Date, cause: SortiePage['cause'] = 'page'): SortiePage[] {
  const liste = [...(sorties ?? [])];
  const secondes = Math.round((retour.getTime() - depart.getTime()) / 1000);
  if (!(secondes >= SEUIL_SORTIE_SECONDES)) return liste;
  liste.push({ depart: depart.toISOString(), secondes, cause });
  return liste;
}

/** Durée lisible : « 48 s » (« 48 secondes » en toutes lettres), « 1 min 05 », « 1 h 02 min ». */
export function dureeLisible(secondes: number, enLettres = false): string {
  const s = Math.max(0, Math.round(secondes));
  if (s < 60) return enLettres ? `${s} seconde${s > 1 ? 's' : ''}` : `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;
}

/** Heure locale d'une sortie : « 10 h 42 ». */
export function heureSortie(iso: string): string {
  const d = new Date(iso);
  return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
}

export const totalSecondes = (sorties: readonly SortiePage[] | undefined): number => (sorties ?? []).reduce((t, x) => t + x.secondes, 0);

/** Résumé : « Aucune », « 1 sortie · 12 s », « 3 sorties · 4 min 20 » ; `undefined` (ancienne copie) : « Non enregistré ». */
export function resumeSorties(sorties: readonly SortiePage[] | undefined): string {
  if (sorties === undefined) return 'Non enregistré';
  if (sorties.length === 0) return 'Aucune';
  return `${sorties.length} sortie${sorties.length > 1 ? 's' : ''} · ${dureeLisible(totalSecondes(sorties))}`;
}

/** Détail : « 10 h 12 · 35 s — 10 h 31 · 3 min 10 (plein écran) ». */
export function detailSorties(sorties: readonly SortiePage[] | undefined): string {
  return (sorties ?? []).map((x) => `${heureSortie(x.depart)} · ${dureeLisible(x.secondes)}${x.cause === 'pleinEcran' ? ' (plein écran)' : ''}`).join(' — ');
}

/** Lecture prudente d'une liste venue d'un fichier : seules les entrées valides sont gardées ; absente : `undefined`. */
export function lireSorties(brut: unknown): SortiePage[] | undefined {
  if (!Array.isArray(brut)) return undefined;
  return brut
    .filter((x): x is SortiePage => !!x && typeof x === 'object' && typeof (x as SortiePage).depart === 'string' && Number.isFinite((x as SortiePage).secondes))
    .map((x) => ({ depart: x.depart, secondes: Math.max(0, Math.round(x.secondes)), cause: x.cause === 'pleinEcran' ? 'pleinEcran' : 'page' }));
}

/** Sortie en cours (enregistrée dans la session pour survivre à un rechargement). */
export interface AbsenceEnCours {
  depart: string;
  cause: SortiePage['cause'];
}

/**
 * Passage d'un état à l'autre quand la page change (onglet, focus, plein écran). `cause` : pourquoi l'élève est absent
 * maintenant, `null` s'il est revenu. Hors du plein écran puis hors de la page : une seule sortie, de cause « page ».
 * Retour sur la page mais hors du plein écran : la sortie « page » est close et une sortie « plein écran » commence.
 */
export function transitionSortie(
  sorties: readonly SortiePage[] | undefined,
  absent: AbsenceEnCours | null | undefined,
  cause: SortiePage['cause'] | null,
  maintenant: Date,
): { sorties: SortiePage[] | undefined; absent: AbsenceEnCours | null; notee: SortiePage | null } {
  const iso = maintenant.toISOString();
  if (!absent) return { sorties: sorties ? [...sorties] : sorties, absent: cause ? { depart: iso, cause } : null, notee: null };
  if (cause === absent.cause) return { sorties: sorties ? [...sorties] : sorties, absent, notee: null };
  if (cause === 'page') return { sorties: sorties ? [...sorties] : sorties, absent: { ...absent, cause }, notee: null };
  const avant = sorties?.length ?? 0;
  const apres = noterSortie(sorties, new Date(absent.depart), maintenant, absent.cause);
  return {
    sorties: apres,
    absent: cause ? { depart: iso, cause } : null,
    notee: apres.length > avant ? apres[apres.length - 1]! : null,
  };
}

/** Sorties d'une copie reprise et de ce navigateur, réunies sans doublon, dans l'ordre. */
export function reunirSorties(a: readonly SortiePage[] | undefined, b: readonly SortiePage[] | undefined): SortiePage[] | undefined {
  if (!a && !b) return undefined;
  const parDepart = new Map<string, SortiePage>();
  for (const x of [...(a ?? []), ...(b ?? [])]) if (!parDepart.has(x.depart)) parDepart.set(x.depart, x);
  return [...parDepart.values()].sort((x, y) => x.depart.localeCompare(y.depart));
}
