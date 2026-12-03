import { describe, expect, it } from 'vitest';
import { estOptionFinances, parcoursDe } from '../src/engine/exercice';
import { exercicesDemo } from '../src/data/demos';
import { CHAPITRES, parcoursChapitre, ETIQUETTES_SECTIONS, CHAPITRES_PLUS_LOIN } from '../src/data/theorie';
import { MODULES, parcoursModule } from '../src/data/apprendre';

// Parcours ORFO 23 (maquette parcours-orfo23.html, validée le 29.11.2026 ; classement revu le 29.11.2026 d'après le
// manuel CREME, vol. 3 : marchandises et opérations de clôture au programme commun de 2e année).
const ex = (id: string) => exercicesDemo.find((e) => e.id === id)!;

describe('parcours des exercices', () => {
  it('par défaut d’après la formation et la difficulté (anciens fichiers)', () => {
    expect(parcoursDe({ filiere: 'CFC', niveau: 'CFC1', difficulte: 1 })).toBe('cfc1');
    expect(parcoursDe({ filiere: 'CFC', niveau: 'CFC2', difficulte: 3 })).toBe('finances');
    expect(parcoursDe({ niveau: 'MP', difficulte: 2 })).toBe('mp');
  });
  it('2ème CFC : budget, marchandises, transitoires ; clôture avancée pour aller plus loin', () => {
    expect(parcoursDe(ex('budget-cfc2-cycles-du-leman-journee'))).toBe('cfc2');
    expect(estOptionFinances(ex('budget-cfc2-cycles-du-leman-trimestre'))).toBe(false);
    expect(parcoursDe(ex('exercice-cfc1-cave-eaux-vives'))).toBe('cfc2');
    expect(ex('exercice-cfc1-cave-eaux-vives').plusLoin).toBeFalsy();
    expect(parcoursDe(ex('dossier-cfc1-son-image-servette'))).toBe('cfc2');
    const cfc2 = exercicesDemo.filter((e) => parcoursDe(e) === 'cfc2');
    expect(cfc2.filter((e) => !e.plusLoin)).toHaveLength(23); // + Berthoud et Brunner (« Comme en entreprise ») : 03.12.2026 ; + Mabillard, Bonvin, Chevalley, Favez, Animalerie (5) ; Délices et Mandement (prorata) : 30.11.2026 ; Bovard et Ducret : 01.12.2026 ; Lachat (« Comme en entreprise ») : 02.12.2026
    expect(cfc2.filter((e) => e.plusLoin)).toHaveLength(6); // + Dunand (30.11.2026)
  });
  it('1ère CFC : 26 exercices ; option Finances : TVA, salaires et synthèses (11)', () => {
    expect(exercicesDemo.filter((e) => parcoursDe(e) === 'cfc1')).toHaveLength(26); // + lots A (5), B (4), C (5) et D (1, pour aller plus loin) des cours de 1ère CFC, et « Comme en entreprise » (4), 01.12.2026
    expect(exercicesDemo.filter((e) => parcoursDe(e) === 'finances')).toHaveLength(11); // + Imprimerie Rossetti (01.12.2026) ; + Salon Ferreira et Fromagerie Vuagnat (« Comme en entreprise », accord de l'enseignant du 03.12.2026)
  });
});

describe('parcours des modules et des chapitres', () => {
  it('modules : amortissements, transitoires et créances en 2ème CFC', () => {
    const p = (id: string) => parcoursModule(MODULES.find((m) => m.id === id)!);
    expect(p('amortissements-ecritures')).toBe('cfc2');
    expect(p('creances-ecritures')).toBe('cfc2');
    expect(p('tva-ecritures')).toBe('finances');
    expect(p('salaires-ecritures')).toBe('finances');
    expect(p('synthese-cfc2')).toBe('finances');
  });
  it('chapitres : facturation, budget et clôture en 2ème CFC, TVA et salaires en option Finances', () => {
    const p = (id: string) => parcoursChapitre(CHAPITRES.find((c) => c.id === id)!);
    expect(p('bilan')).toBe('cfc1');
    expect(p('facturation')).toBe('cfc2');
    expect(p('transitoires')).toBe('cfc2');
    expect(p('tva')).toBe('finances');
    expect(p('salaires')).toBe('finances');
    expect(p('societes')).toBe('mp');
  });
  it('les étiquettes visent des chapitres et des sections qui existent', () => {
    for (const id of CHAPITRES_PLUS_LOIN) expect(CHAPITRES.some((c) => c.id === id)).toBe(true);
    for (const cle of Object.keys(ETIQUETTES_SECTIONS)) {
      const [id, titre] = cle.split('|');
      expect(CHAPITRES.find((c) => c.id === id)?.sections.some((s) => s.titre === titre), cle).toBe(true);
    }
  });
});
