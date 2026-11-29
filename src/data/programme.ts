// Programme d'une année sur la page d'accueil (maquette `accueil-reference.html`, validée le 29.11.2026) : les
// chapitres de théorie de l'année, dans l'ordre du sommaire, avec le nombre d'exercices qui les travaillent et l'état
// des notions d'Apprendre qui s'y rattachent. Seule la maîtrise prouvée est montrée (décision du 27.11.2026).

import type { Exercice, Parcours } from '../engine/exercice';
import { parcoursDe } from '../engine/exercice';
import { etatNotion, type EtatNotion } from '../engine/revision';
import { CHAPITRES_PLUS_LOIN, chapitrePourComptes, parcoursChapitre, SOMMAIRE } from './theorie-index';
import { MODULES, parcoursModule } from './apprendre';

/** État d'un chapitre d'après ses notions ; `null` quand aucune notion d'Apprendre ne s'y rattache. */
export type EtatChapitre = 'pasCommence' | 'enCours' | 'reussi' | 'confirme' | 'aRaviver';

export const LIBELLES_ETAT_CHAPITRE: Record<EtatChapitre, string> = {
  pasCommence: 'Pas commencé',
  enCours: 'En cours',
  reussi: 'Réussi une fois',
  confirme: 'Confirmé',
  aRaviver: 'À raviver',
};

export interface ChapitreProgramme {
  id: string;
  titre: string;
  /** Exercices d'entraînement de l'année dont au moins une opération relève de ce chapitre. */
  exercices: number;
  /** Notions d'Apprendre du chapitre. */
  notions: string[];
  etat: EtatChapitre | null;
}

export interface Programme {
  parcours: Parcours;
  chapitres: ChapitreProgramme[];
  /** Exercices d'entraînement et dossiers de pièces de l'année. */
  exercices: number;
  /** Notions d'Apprendre de l'année, et celles qui sont réussies (une fois au moins). */
  notions: number;
  notionsReussies: number;
}

/** État d'un chapitre : à raviver d'abord, puis le moins avancé de ses notions. */
export function etatChapitre(etats: readonly EtatNotion[]): EtatChapitre | null {
  if (!etats.length) return null;
  if (etats.includes('aRaviver')) return 'aRaviver';
  if (etats.every((e) => e === 'confirmee')) return 'confirme';
  if (etats.every((e) => e === 'confirmee' || e === 'reussieUneFois')) return 'reussi';
  if (etats.every((e) => e === 'aFaire')) return 'pasCommence';
  return 'enCours';
}

/**
 * Chapitres de 1ère CFC repris au programme d'une autre année : les sections avancées de Marchandises sont au programme
 * de 2ème CFC (CREME, vol. 3, ch. 22 ; `ETIQUETTES_SECTIONS`).
 */
const REPRIS: Partial<Record<Parcours, string[]>> = { cfc2: ['marchandises'] };

type Suivi = Record<string, { maitrise: boolean; confirmations?: number; aRaviver?: boolean }>;

export function programmeDe(parcours: Parcours, exercices: readonly Exercice[], progression: Suivi): Programme {
  const exs = exercices.filter((e) => e.mode === 'entrainement' && parcoursDe(e) === parcours);
  // Chapitres travaillés par chaque exercice, d'après les comptes du corrigé de chacune de ses opérations.
  const parChapitre = new Map<string, number>();
  for (const ex of exs) {
    const vus = new Set<string>();
    for (const c of ex.corrige ?? []) {
      const comptes = c.lignes.flatMap((l) => [l.debit, l.credit]).filter((x): x is string => !!x);
      const ch = chapitrePourComptes(comptes, ex.niveau);
      if (ch) vus.add(ch.id);
    }
    for (const id of vus) parChapitre.set(id, (parChapitre.get(id) ?? 0) + 1);
  }
  const modules = MODULES.filter((m) => parcoursModule(m) === parcours);
  const chapitres = SOMMAIRE.filter((c) => (parcoursChapitre(c) === parcours || REPRIS[parcours]?.includes(c.id)) && !CHAPITRES_PLUS_LOIN.has(c.id)).map((c) => {
    const notions = modules.filter((m) => m.chapitre === c.id).map((m) => m.id);
    return {
      id: c.id,
      titre: c.titre,
      exercices: parChapitre.get(c.id) ?? 0,
      notions,
      etat: etatChapitre(notions.map((id) => etatNotion(progression[id]))),
    };
  });
  const reussies = modules.filter((m) => progression[m.id]?.maitrise).length;
  return { parcours, chapitres, exercices: exs.length, notions: modules.length, notionsReussies: reussies };
}
