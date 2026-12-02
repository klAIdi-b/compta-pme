import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { exercicesDuChapitre } from '../src/data/programme';
import { filiereDe, parcoursDe } from '../src/engine/exercice';
import { SOMMAIRE, parcoursChapitre } from '../src/data/theorie-index';

// « S'exercer sur ce chapitre » à la fin d'un chapitre de théorie (02.12.2026).
describe("exercices proposés à la fin d'un chapitre de théorie", () => {
  const chap = (id: string) => SOMMAIRE.find((c) => c.id === id)!;

  it("six au plus, d'entraînement, de l'année du chapitre, hors « Comme en entreprise »", () => {
    for (const c of SOMMAIRE) {
      const l = exercicesDuChapitre(c, exercicesDemo, { niveauLecteur: 'CFC2', max: 6 });
      expect(l.length).toBeLessThanOrEqual(6);
      for (const { exercice: ex } of l) {
        expect(ex.mode).toBe('entrainement');
        expect(ex.entreprise).toBeFalsy();
        expect(parcoursDe(ex) === parcoursChapitre(c) || (c.id === 'marchandises' && parcoursDe(ex) === 'cfc2'), `${c.id} ${ex.id}`).toBe(true);
      }
    }
  });

  it("les fiches entières d'abord, puis le plus d'opérations du chapitre", () => {
    expect(exercicesDuChapitre(chap('bilan'), exercicesDemo, { niveauLecteur: 'CFC1' }).every((a) => a.operations === null && !!a.exercice.parametres.ficheBilanOuverture)).toBe(true);
    expect(exercicesDuChapitre(chap('budget'), exercicesDemo, { niveauLecteur: 'CFC2' }).every((a) => !!a.exercice.parametres.budget)).toBe(true);
    const tva = exercicesDuChapitre(chap('tva'), exercicesDemo, { niveauLecteur: 'CFC2' }).map((a) => a.operations!);
    expect(tva.length).toBeGreaterThan(0);
    expect([...tva].sort((a, b) => b - a)).toEqual(tva);
  });

  it('un chapitre sans exercice ne propose rien', () => {
    expect(exercicesDuChapitre(chap('cadre-legal'), exercicesDemo, { niveauLecteur: 'CFC1' })).toEqual([]);
  });

  it("l'année du lecteur : rien d'une année supérieure ; en maturité, seulement la maturité", () => {
    for (const a of exercicesDuChapitre(chap('marchandises'), exercicesDemo, { niveauLecteur: 'CFC1' })) expect(a.exercice.niveau).toBe('CFC1');
    for (const c of SOMMAIRE) for (const a of exercicesDuChapitre(c, exercicesDemo, { niveauLecteur: 'MP' })) expect(filiereDe(a.exercice)).toBe('MP');
  });

  it("au moins deux opérations du chapitre ou le quart de l'exercice", () => {
    for (const c of SOMMAIRE) {
      for (const a of exercicesDuChapitre(c, exercicesDemo, { niveauLecteur: 'CFC2', max: 50 })) {
        if (a.operations === null) continue;
        expect(a.operations >= 2 || a.operations * 4 >= (a.exercice.corrige?.length ?? 0), `${c.id} ${a.exercice.id}`).toBe(true);
      }
    }
  });

  it('les exercices déjà cités dans le chapitre ne sont pas répétés ; quatre au plus par défaut', () => {
    const tous = exercicesDuChapitre(chap('credit'), exercicesDemo, { niveauLecteur: 'CFC1', max: 50 });
    const premier = tous[0]!.exercice.id;
    const sans = exercicesDuChapitre(chap('credit'), exercicesDemo, { niveauLecteur: 'CFC1', exclure: new Set([premier]) });
    expect(sans.map((a) => a.exercice.id)).not.toContain(premier);
    expect(sans.length).toBeLessThanOrEqual(4);
  });
});
