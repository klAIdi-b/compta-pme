import type { Compte } from '../engine/plan';
import { normaliser } from './format';

const mots = (t: string) => t.split(/[\s/()'’.,-]+/).filter(Boolean);

/**
 * Comptes correspondant à la frappe de l'élève (audit de la saisie du 30.12.2026) : chaque mot est cherché séparément,
 * « achats marchandises » trouve « Achats de marchandises ». Un numéro se cherche par son début.
 * Ordre : noms qui commencent par le texte, puis ceux où chaque mot saisi commence un mot du nom, puis les autres.
 */
export function chercherComptes(comptes: Compte[], texte: string): Compte[] {
  const t = normaliser(texte.trim());
  if (!t) return comptes;
  if (/^\d+$/.test(t)) return comptes.filter((c) => c.numero.startsWith(t));
  const cherches = mots(t);
  if (!cherches.length) return [];
  const rang = (n: string) => (n.startsWith(t) ? 0 : cherches.every((x) => mots(n).some((m) => m.startsWith(x))) ? 1 : 2);
  return comptes
    .map((c) => ({ c, n: normaliser(c.intitule) }))
    .filter(({ n }) => n.includes(t) || cherches.every((x) => n.includes(x)))
    .sort((a, b) => rang(a.n) - rang(b.n) || a.c.numero.localeCompare(b.c.numero))
    .map(({ c }) => c);
}
