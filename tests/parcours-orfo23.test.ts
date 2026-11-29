import { describe, expect, it } from 'vitest';
import { estOptionFinances, parcoursDe } from '../src/engine/exercice';
import { exercicesDemo } from '../src/data/demos';
import { CHAPITRES, parcoursChapitre, SECTIONS_PLUS_LOIN, CHAPITRES_PLUS_LOIN } from '../src/data/theorie';

// Parcours ORFO 23 (maquette parcours-orfo23.html, validée le 29.11.2026).
describe('parcours des exercices', () => {
  it('par défaut d’après la formation et la difficulté (anciens fichiers)', () => {
    expect(parcoursDe({ filiere: 'CFC', niveau: 'CFC1', difficulte: 1 })).toBe('cfc1');
    expect(parcoursDe({ filiere: 'CFC', niveau: 'CFC2', difficulte: 3 })).toBe('finances');
    expect(parcoursDe({ niveau: 'MP', difficulte: 2 })).toBe('mp');
  });
  it('budget en 2ème CFC, rabais et stock de 1ère CFC pour aller plus loin', () => {
    const p = (id: string) => exercicesDemo.find((e) => e.id === id)!;
    expect(parcoursDe(p('budget-cfc2-cycles-du-leman-journee'))).toBe('cfc2');
    expect(estOptionFinances(p('budget-cfc2-cycles-du-leman-trimestre'))).toBe(false);
    expect(p('exercice-cfc1-cave-eaux-vives').plusLoin).toBe(true);
    expect(p('dossier-cfc1-son-image-servette').plusLoin).toBe(true);
    const cfc1 = exercicesDemo.filter((e) => parcoursDe(e) === 'cfc1');
    expect(cfc1.filter((e) => !e.plusLoin)).toHaveLength(7);
  });
});

describe('parcours des chapitres de théorie', () => {
  it('facturation et budget en 2ème CFC, TVA et clôture en option Finances', () => {
    const p = (id: string) => parcoursChapitre(CHAPITRES.find((c) => c.id === id)!);
    expect(p('bilan')).toBe('cfc1');
    expect(p('facturation')).toBe('cfc2');
    expect(p('budget')).toBe('cfc2');
    expect(p('tva')).toBe('finances');
    expect(p('salaires')).toBe('finances');
    expect(p('societes')).toBe('mp');
  });
  it('les étiquettes « Pour aller plus loin » visent des chapitres et des sections qui existent', () => {
    for (const id of CHAPITRES_PLUS_LOIN) expect(CHAPITRES.some((c) => c.id === id)).toBe(true);
    for (const cle of SECTIONS_PLUS_LOIN) {
      const [id, titre] = cle.split('|');
      expect(CHAPITRES.find((c) => c.id === id)?.sections.some((s) => s.titre === titre), cle).toBe(true);
    }
  });
});
