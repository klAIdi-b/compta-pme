import { describe, expect, it } from 'vitest';
import { etatChapitre, programmeDe } from '../src/data/programme';
import { exercicesDemo } from '../src/data/demos';
import { MODULES, parcoursModule } from '../src/data/apprendre';
import { parcoursChapitre, SOMMAIRE } from '../src/data/theorie-index';
import type { Parcours } from '../src/engine/exercice';

describe("programme de l'année (page d'accueil)", () => {
  const PARCOURS: Parcours[] = ['cfc1', 'cfc2', 'finances', 'mp'];

  it('reprend les chapitres de théorie de chaque année, dans l’ordre du sommaire', () => {
    for (const p of PARCOURS) {
      const prog = programmeDe(p, exercicesDemo, {});
      expect(prog.chapitres.length).toBeGreaterThan(0);
      const ordre = SOMMAIRE.map((c) => c.id);
      expect(prog.chapitres.map((c) => ordre.indexOf(c.id))).toEqual([...prog.chapitres.map((c) => ordre.indexOf(c.id))].sort((a, b) => a - b));
      expect(prog.notions).toBe(MODULES.filter((m) => parcoursModule(m) === p).length);
    }
  });

  it('reprend Marchandises au programme de la 2ème CFC (CREME, vol. 3, ch. 22)', () => {
    const cfc2 = programmeDe('cfc2', exercicesDemo, {});
    expect(cfc2.chapitres[0]!.id).toBe('marchandises');
    expect(cfc2.chapitres[0]!.exercices).toBeGreaterThan(0);
    for (const c of cfc2.chapitres.slice(1)) expect(parcoursChapitre(SOMMAIRE.find((x) => x.id === c.id)!)).toBe('cfc2');
  });

  it("ne range pas l'échelle des prix (« Pour aller plus loin ») dans le programme de 1ère CFC", () => {
    expect(programmeDe('cfc1', exercicesDemo, {}).chapitres.map((c) => c.id)).not.toContain('prix');
  });

  it('compte les exercices qui travaillent un chapitre', () => {
    const cfc1 = programmeDe('cfc1', exercicesDemo, {});
    expect(cfc1.chapitres.find((c) => c.id === 'credit')!.exercices).toBeGreaterThan(0);
    for (const c of cfc1.chapitres) expect(c.exercices).toBeLessThanOrEqual(cfc1.exercices);
  });

  it('montre seulement la maîtrise prouvée par Apprendre', () => {
    const vide = programmeDe('cfc1', exercicesDemo, {});
    expect(vide.notionsReussies).toBe(0);
    for (const c of vide.chapitres) expect([null, 'pasCommence']).toContain(c.etat);
    const bilan = vide.chapitres.find((c) => c.notions.length)!;
    const suivi = Object.fromEntries(bilan.notions.map((id) => [id, { maitrise: true, confirmations: 2 }]));
    const fait = programmeDe('cfc1', exercicesDemo, suivi);
    expect(fait.chapitres.find((c) => c.id === bilan.id)!.etat).toBe('confirme');
    expect(fait.notionsReussies).toBe(bilan.notions.length);
  });

  it('état d’un chapitre : à raviver d’abord, puis la notion la moins avancée', () => {
    expect(etatChapitre([])).toBeNull();
    expect(etatChapitre(['confirmee', 'aRaviver'])).toBe('aRaviver');
    expect(etatChapitre(['confirmee', 'reussieUneFois'])).toBe('reussi');
    expect(etatChapitre(['confirmee', 'confirmee'])).toBe('confirme');
    expect(etatChapitre(['aFaire', 'aFaire'])).toBe('pasCommence');
    expect(etatChapitre(['aFaire', 'reussieUneFois'])).toBe('enCours');
  });
});
