// Énoncé papier en évaluation (maquette enonce-papier-evaluation.html, validée le 02.12.2026).
import { describe, expect, it } from 'vitest';
import { demoCfc1 } from '../src/data/demo-cfc1';
import { exercicesDemo } from '../src/data/demos';
import { codeExercice, copiePapierPour, estCodeEvaluation, exerciceDuCode, exercicePapier, normaliserCode } from '../src/engine/papier';

describe('énoncé papier en évaluation', () => {
  const infos = { raisonSociale: 'Cycles du Léman', formeJuridique: 'raison individuelle' as const, niveau: 'CFC1' as const, debut: '2026-01-01', fin: '2026-12-31' };

  it('le code d’évaluation est le code de l’exercice précédé de EVAL-', () => {
    expect(codeExercice(demoCfc1, 'fourni', true)).toBe(`EVAL-${codeExercice(demoCfc1, 'fourni')}`);
    expect(codeExercice(demoCfc1, 'saisi', true)).toBe(`EVAL-${codeExercice(demoCfc1, 'saisi')}`);
  });

  it('reconnu comme évaluation, même tapé en minuscules ou sans tiret', () => {
    const code = codeExercice(demoCfc1, 'fourni', true);
    expect(estCodeEvaluation(code)).toBe(true);
    expect(estCodeEvaluation(code.toLowerCase().replace(/-/g, ' '))).toBe(true);
    expect(estCodeEvaluation(codeExercice(demoCfc1, 'fourni'))).toBe(false);
    expect(estCodeEvaluation('EVAL-')).toBe(false);
    expect(estCodeEvaluation('')).toBe(false);
  });

  it('l’exercice du catalogue est retrouvé malgré le préfixe ; la copie est rattachée au bon exercice', () => {
    const r = exerciceDuCode(codeExercice(demoCfc1, 'saisi', true), exercicesDemo);
    expect(r?.exercice.id).toBe(demoCfc1.id);
    expect(r?.variante).toBe('saisi');
    expect(copiePapierPour(demoCfc1, { code: codeExercice(demoCfc1, 'fourni', true) })).toBe('oui');
  });

  it('code EVAL- : dossier en évaluation notée ; sans préfixe : entraînement, comme avant', () => {
    expect(exercicePapier('p1', { ...infos, code: codeExercice(demoCfc1, 'fourni', true) }).mode).toBe('evaluation');
    expect(exercicePapier('p2', { ...infos, code: 'EVAL-MON-EXO' }).mode).toBe('evaluation');
    expect(exercicePapier('p3', { ...infos, code: codeExercice(demoCfc1, 'fourni') }).mode).toBe('entrainement');
    expect(exercicePapier('p4', { ...infos, code: '' }).mode).toBe('entrainement');
  });

  it('aucun code du catalogue ne commence par EVAL (il passerait pour un code d’évaluation)', () => {
    for (const ex of exercicesDemo) {
      expect(normaliserCode(codeExercice(ex, 'fourni')).startsWith('EVAL')).toBe(false);
    }
  });
});

describe('énoncé papier en évaluation : séparateur exigé (relecture du 02.12.2026)', () => {
  it('un code ordinaire tiré d’un nom comme « Evaluna » n’est pas un code d’évaluation', () => {
    expect(estCodeEvaluation('EVALUNA-K7Q')).toBe(false);
    expect(estCodeEvaluation('eval cycles pt5')).toBe(true);
    expect(estCodeEvaluation('EVAL-')).toBe(false);
  });
});
