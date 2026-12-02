// Programme d'une année sur la page d'accueil (maquette `accueil-reference.html`, validée le 29.11.2026) : les
// chapitres de théorie de l'année, dans l'ordre du sommaire, avec le nombre d'exercices qui les travaillent et l'état
// des notions d'Apprendre qui s'y rattachent. Seule la maîtrise prouvée est montrée (décision du 27.11.2026).

import type { Exercice, Parcours } from '../engine/exercice';
import { filiereDe, parcoursDe } from '../engine/exercice';
import type { Niveau } from '../engine/plan';
import { etatNotion, type EtatNotion } from '../engine/revision';
import { CHAPITRES_PLUS_LOIN, chapitrePourComptes, parcoursChapitre, SOMMAIRE } from './theorie-index';
import type { EntreeSommaire } from './theorie-index';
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

/** Exercice proposé à la fin d'un chapitre de théorie, avec le nombre de ses opérations qui relèvent du chapitre. */
export interface ExerciceDuChapitre {
  exercice: Exercice;
  /** Opérations du chapitre ; `null` pour une fiche à établir (bilan d'ouverture, facturation, budget). */
  operations: number | null;
}

/** Fiche à établir qui relève d'un chapitre sans passer par le journal, et sa mention dans la liste. */
const FICHES: Record<string, { est: (ex: Exercice) => boolean; mention: string }> = {
  bilan: { est: (ex) => !!ex.parametres.ficheBilanOuverture, mention: "bilan d'ouverture à établir" },
  facturation: { est: (ex) => !!ex.parametres.facturation, mention: 'documents de vente à établir' },
  budget: { est: (ex) => !!ex.parametres.budget, mention: 'budget à établir' },
};
export const mentionFiche = (chapitre: string): string => FICHES[chapitre]?.mention ?? '';

const ORDRE_NIVEAUX: Niveau[] = ['CFC1', 'CFC2', 'MP'];

export interface OptionsExercicesDuChapitre {
  /** Année du lecteur : rien d'une année supérieure ; en maturité, seulement les exercices de maturité. */
  niveauLecteur: Niveau;
  /** Exercices déjà cités dans le chapitre (« Pour s'exercer ») : pas répétés. */
  exclure?: ReadonlySet<string>;
  max?: number;
}

/**
 * « D'autres exercices sur ce chapitre » à la fin d'un chapitre de théorie (comparaison avec lacompta.ch, 02.12.2026) :
 * les exercices d'entraînement qui en ont le plus d'opérations, d'après les comptes du corrigé (même règle que le
 * programme de l'accueil) ; au moins deux opérations ou le quart de l'exercice ; les fiches à établir d'abord ;
 * « Pour aller plus loin » à la fin. Seulement l'année du lecteur ou une année précédente, dans sa filière.
 */
export function exercicesDuChapitre(chapitre: Pick<EntreeSommaire, 'id' | 'niveau'>, exercices: readonly Exercice[], o: OptionsExercicesDuChapitre): ExerciceDuChapitre[] {
  const parcoursDuChapitre = parcoursChapitre(chapitre);
  const lecteurMp = o.niveauLecteur === 'MP';
  const lies: (ExerciceDuChapitre & { score: number })[] = [];
  for (const ex of exercices) {
    if (ex.mode !== 'entrainement' || ex.entreprise || o.exclure?.has(ex.id)) continue;
    if (lecteurMp) {
      if (filiereDe(ex) !== 'MP') continue;
    } else {
      if (filiereDe(ex) !== 'CFC' || ORDRE_NIVEAUX.indexOf(ex.niveau) > ORDRE_NIVEAUX.indexOf(o.niveauLecteur)) continue;
      const p = parcoursDe(ex);
      if (p !== parcoursDuChapitre && !REPRIS[p]?.includes(chapitre.id)) continue;
    }
    if (FICHES[chapitre.id]?.est(ex)) {
      lies.push({ exercice: ex, operations: null, score: Infinity });
      continue;
    }
    const corrige = ex.corrige ?? [];
    const n = corrige.filter((c) => chapitrePourComptes(c.lignes.flatMap((l) => [l.debit, l.credit]).filter((x): x is string => !!x), ex.niveau)?.id === chapitre.id).length;
    if (n >= 2 || (n > 0 && n * 4 >= corrige.length)) lies.push({ exercice: ex, operations: n, score: n + n / corrige.length });
  }
  return lies
    .sort((a, b) => Number(!!a.exercice.plusLoin) - Number(!!b.exercice.plusLoin) || b.score - a.score || (a.exercice.difficulte ?? 0) - (b.exercice.difficulte ?? 0))
    .slice(0, o.max ?? 4)
    .map(({ exercice, operations }) => ({ exercice, operations }));
}
