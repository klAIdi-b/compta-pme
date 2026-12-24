// Liste des exercices d'une année, en blocs dans l'ordre du cours : page « Exercices » et bouton « Exercice suivant ».
import { exercicesDemo } from '../data/demos';
import { ETAPES_CFC1, etapeCfc1, rangDansEtape } from '../data/etapes-cfc1';
import { classerExercices, estModuleFacturation, filiereDe, parcoursDe, type Exercice, type Parcours } from '../engine/exercice';

export const anneeDe = (ex: Exercice): Parcours => (filiereDe(ex) === 'MP' ? 'mp' : parcoursDe(ex));

/** Étapes du module Facturation, dans l'ordre du chapitre 25 du manuel CREME. */
export const etapeFacturation = (ex: Exercice): number => {
  const m = ex.parametres.facturation?.module;
  if (!m) return 0;
  if (m.pieces?.length) return 4;
  if (m.stock) return 3;
  if (m.debiteurs || m.creanciers) return 2;
  return 1;
};
export const TITRES_ETAPES: Record<number, string> = { 1: 'Documents de vente', 2: 'Clients et fournisseurs', 3: 'Stock', 4: 'Situation complète' };
/** Option Finances : la clôture courante est en 2ème CFC (CREME, vol. 3) ; il reste TVA, salaires et synthèses. */
const TITRES_FINANCES: Record<number, string> = { 2: 'TVA', 3: 'Salaires et charges sociales', 4: 'Synthèse de plusieurs chapitres' };
export type Groupe = { cle: string; num: string; titre: string; exercices: Exercice[] };
export const groupesDe = (p: Parcours): Groupe[] => {
  const exs = exercicesDemo.filter((ex) => ex.mode === 'entrainement' && anneeDe(ex) === p);
  const base = exs.filter((x) => !x.entreprise && !estModuleFacturation(x) && !x.plusLoin);
  const out: Groupe[] = [];
  if (p === 'cfc1') {
    // Étapes numérotées dans l'ordre des cours (maquette `exercices-1cfc.html`, validée le 01.12.2026).
    ETAPES_CFC1.forEach((e, i) => out.push({ cle: `e${i + 1}`, num: String(i + 1), titre: e.titre, exercices: base.filter((x) => etapeCfc1(x.id) === i + 1).sort((a, b) => rangDansEtape(a.id) - rangDansEtape(b.id)) }));
    out.push({ cle: 'programme', num: '', titre: 'Au programme', exercices: base.filter((x) => etapeCfc1(x.id) === 0) });
  } else if (p === 'cfc2') out.push({ cle: 'programme', num: '', titre: 'Au programme', exercices: base });
  else classerExercices(base).forEach((g, i) => out.push({ cle: `n${g.difficulte}`, num: String(i + 1), titre: (p === 'finances' && TITRES_FINANCES[g.difficulte]) || g.titre || `Niveau ${g.difficulte}`, exercices: g.exercices }));
  out.push({ cle: 'entreprise', num: '', titre: 'Comme en entreprise : partir des pièces', exercices: exs.filter((x) => x.entreprise) });
  out.push({ cle: 'facturation', num: '', titre: 'Facturation : factures, clients et stock', exercices: exs.filter((x) => !x.entreprise && estModuleFacturation(x)).sort((a, b) => etapeFacturation(a) - etapeFacturation(b)) });
  out.push({ cle: 'loin', num: '', titre: 'Pour aller plus loin', exercices: exs.filter((x) => !x.entreprise && !estModuleFacturation(x) && x.plusLoin) });
  return out.filter((g) => g.exercices.length > 0);
};

/** Exercice qui suit dans la liste de l'année, en passant ceux que l'élève a terminés ; null après le dernier. */
export function exerciceSuivant(ex: Exercice, estFini: (x: Exercice) => boolean = () => false): Exercice | null {
  const liste = groupesDe(anneeDe(ex)).flatMap((g) => g.exercices);
  const i = liste.findIndex((x) => x.id === ex.id);
  return i < 0 ? null : (liste.slice(i + 1).find((x) => !estFini(x)) ?? null);
}
