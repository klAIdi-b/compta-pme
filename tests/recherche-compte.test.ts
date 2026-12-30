import { describe, expect, it } from 'vitest';
import type { Compte } from '../src/engine/plan';
import { lireMontant } from '../src/engine/money';
import { chercherComptes } from '../src/ui/recherche-compte';

const c = (numero: string, intitule: string) => ({ numero, intitule }) as Compte;
const comptes = [c('1200', 'Stock de marchandises'), c('3200', 'Ventes de marchandises'), c('4200', 'Achats de marchandises'), c('4270', "Frais d'achats"), c('6400', 'Électricité, gaz')];
const noms = (t: string) => chercherComptes(comptes, t).map((x) => x.numero);

describe('recherche de compte par la frappe', () => {
  it('cherche chaque mot séparément, dans n’importe quel ordre', () => {
    expect(noms('achats marchandises')).toEqual(['4200']);
    expect(noms('march achat')).toEqual(['4200']);
    expect(noms('electricite')).toEqual(['6400']);
  });
  it('place d’abord les noms qui commencent par le texte', () => expect(noms('achat')).toEqual(['4200', '4270']));
  it('numéro : par son début ; texte vide : liste complète ; inconnu : rien', () => {
    expect(noms('42')).toEqual(['4200', '4270']);
    expect(noms('')).toHaveLength(5);
    expect(noms('achats velo')).toEqual([]);
    expect(noms("'")).toEqual([]);
  });
});

describe('montants écrits à la suisse', () => {
  it.each([['4800.-', 480000], ["4'800.–", 480000], ['4800.--', 480000], ['CHF 4800', 480000], ['4800 CHF', 480000], ['Fr. 12.50', 1250], ['fr 5', 500], ['-20', -2000]])('%s', (t, v) => expect(lireMontant(t)).toBe(v));
  it.each(['4800-', 'CHF', '.-', '12.345', '4800.5-', 'abc'])('%s reste refusé', (t) => expect(lireMontant(t)).toBeNull());
});
