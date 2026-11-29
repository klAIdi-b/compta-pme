import { describe, expect, it } from 'vitest';
import { MODULES, ORDRE_MODULES } from '../src/data/apprendre';

// Avis pédagogique, action 6 (29.11.2026) : ordre des modules selon les prérequis.
describe('ordre des modules d’Apprendre', () => {
  it('la liste d’ordre contient chaque module une fois, et seulement eux', () => {
    expect(new Set(ORDRE_MODULES).size).toBe(ORDRE_MODULES.length);
    expect([...ORDRE_MODULES].sort()).toEqual(MODULES.map((m) => m.id).sort());
  });
  it('par année, la synthèse en dernier', () => {
    const ids = (niv: string) => MODULES.filter((m) => m.niveau === niv).map((m) => m.id);
    expect(ids('CFC1').at(-1)).toBe('synthese-cfc1');
    expect(ids('CFC2').at(-1)).toBe('synthese-cfc2');
    expect(ids('MP')[0]).toBe('classes-pme');
  });
  it('les modules de calcul suivent leur notion', () => {
    const i = (id: string) => MODULES.findIndex((m) => m.id === id);
    expect(i('classer-pieces')).toBeLessThan(i('synthese-cfc1'));
    expect(i('livres-auxiliaires')).toBeGreaterThan(i('creances-ecritures'));
    expect(i('declaration-salaire')).toBeGreaterThan(i('salaires-ecritures'));
  });
});
