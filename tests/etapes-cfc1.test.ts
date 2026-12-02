import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { ETAPES_CFC1, etapeCfc1 } from '../src/data/etapes-cfc1';
import { parcoursDe } from '../src/engine/exercice';

// Maquette `exercices-1cfc.html`, validée le 01.12.2026 : exercices de 1ère CFC rangés en quatre étapes.
describe('étapes des exercices de 1ère CFC', () => {
  it('quatre étapes, dans l’ordre des cours', () => {
    expect(ETAPES_CFC1.map((e) => e.titre)).toEqual(['Bilan et comptes de bilan', 'Charges et produits', 'Journal', 'Cycle complet et bouclement']);
  });

  it('chaque exercice de 1ère CFC au programme est dans une seule étape ; chaque identifiant existe', () => {
    const ids = ETAPES_CFC1.flatMap((e) => e.ids);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const ex = exercicesDemo.find((e) => e.id === id);
      expect(ex, id).toBeDefined();
      expect(parcoursDe(ex!), id).toBe('cfc1');
      expect(ex!.plusLoin, id).toBeFalsy();
    }
    // Les exercices « Comme en entreprise » ont leur propre rubrique (01.12.2026).
    for (const ex of exercicesDemo.filter((e) => parcoursDe(e) === 'cfc1' && !e.plusLoin && !e.entreprise)) expect(etapeCfc1(ex.id), ex.id).toBeGreaterThan(0);
  });

  it('un exercice inconnu (fichier ancien, importé) n’a pas d’étape', () => {
    expect(etapeCfc1('exercice-importe')).toBe(0);
  });
});
