import { describe, expect, it } from 'vitest';
import { detailSorties, dureeLisible, lireSorties, noterSortie, resumeSorties, reunirSorties, suiviSorties, totalSecondes, transitionSortie } from '../src/engine/sorties';
import { exporterCopie, importerCopie } from '../src/io/fichiers';
import { ajouterCopies, classeVide, exporterClasse, importerClasse } from '../src/io/classe';
import { creerDossier } from '../src/engine/exercice';
import { exercicesDemo } from '../src/data/demos';
import { plan } from './fixtures';

// Sorties de la page pendant une évaluation (demande de l'enseignant du 02.12.2026).
describe('sorties de la page pendant une évaluation', () => {
  const t = (hms: string) => new Date(`2026-12-02T${hms}`);

  it('toutes les évaluations, notées et formatives ; jamais en entraînement', () => {
    expect(suiviSorties('evaluation')).toBe(true);
    expect(suiviSorties('formative')).toBe(true);
    expect(suiviSorties('entrainement')).toBe(false);
  });

  it('une sortie de moins de 2 secondes ne compte pas ; la liste d’origine ne change pas', () => {
    const vide: never[] = [];
    expect(noterSortie(vide, t('10:00:00'), t('10:00:01'))).toEqual([]);
    const une = noterSortie(vide, t('10:42:00'), t('10:42:48'));
    expect(vide).toEqual([]);
    expect(une).toEqual([{ depart: t('10:42:00').toISOString(), secondes: 48, cause: 'page' }]);
    const deux = noterSortie(une, t('10:50:00'), t('10:51:17'), 'pleinEcran');
    expect(deux).toHaveLength(2);
    expect(totalSecondes(deux)).toBe(125);
  });

  it('résumés lisibles pour l’élève et l’enseignant', () => {
    expect(dureeLisible(48)).toBe('48 s');
    expect(dureeLisible(65)).toBe('1 min 05');
    expect(dureeLisible(3720)).toBe('1 h 02 min');
    expect(resumeSorties(undefined)).toBe('Non enregistré');
    expect(resumeSorties([])).toBe('Aucune');
    const s = noterSortie(noterSortie([], t('10:12:00'), t('10:12:35')), t('10:31:00'), t('10:34:10'), 'pleinEcran');
    expect(resumeSorties(s)).toBe('2 sorties · 3 min 45');
    expect(detailSorties(s)).toMatch(/35 s — .*3 min 10 \(plein écran\)$/);
  });

  it('lecture prudente : entrées invalides écartées, liste absente = ancienne copie', () => {
    expect(lireSorties(undefined)).toBeUndefined();
    expect(lireSorties([{ depart: '2026-12-02T09:00:00.000Z', secondes: 12.4, cause: 'x' }, { depart: 3 }, null])).toEqual([
      { depart: '2026-12-02T09:00:00.000Z', secondes: 12, cause: 'page' },
    ]);
  });

  it('les sorties voyagent dans la copie et le fichier de classe ; une ancienne copie reste lisible', () => {
    const ex = exercicesDemo[0]!;
    const base = {
      eleve: { prenom: 'Léa', nom: 'Martin', classe: '2CFC2' },
      exerciceId: ex.id,
      exerciceTitre: ex.titre,
      mode: 'evaluation' as const,
      dossier: creerDossier(ex, plan),
      suivi: {},
    };
    const sorties = noterSortie([], t('10:42:00'), t('10:42:48'));
    const copie = importerCopie(exporterCopie({ ...base, sorties }));
    expect(copie.sorties).toEqual(sorties);
    const ancienne = importerCopie(exporterCopie(base));
    expect(ancienne.sorties).toBeUndefined();
    const classe = importerClasse(exporterClasse(ajouterCopies(classeVide('2CFC2'), [copie], ex.id)));
    expect(classe.copies[0]!.sorties).toEqual(sorties);
  });
});

// Constats de la relecture du 02.12.2026.
describe('sorties : transitions et reprise', () => {
  const t = (hms: string) => new Date(`2026-12-02T${hms}`);

  it('plein écran quitté, puis onglet quitté, puis retour hors du plein écran : deux sorties distinctes', () => {
    let e = transitionSortie([], null, 'pleinEcran', t('10:00:00'));
    expect(e.absent).toEqual({ depart: t('10:00:00').toISOString(), cause: 'pleinEcran' });
    e = transitionSortie(e.sorties, e.absent, 'page', t('10:00:01'));
    expect(e.absent?.cause).toBe('page');
    e = transitionSortie(e.sorties, e.absent, 'pleinEcran', t('10:01:00'));
    expect(e.notee).toEqual({ depart: t('10:00:00').toISOString(), secondes: 60, cause: 'page' });
    expect(e.absent).toEqual({ depart: t('10:01:00').toISOString(), cause: 'pleinEcran' });
    e = transitionSortie(e.sorties, e.absent, null, t('10:01:30'));
    expect(e.absent).toBeNull();
    expect(e.sorties).toHaveLength(2);
    expect(e.notee?.cause).toBe('pleinEcran');
  });

  it('même cause : rien ne change ; retour en moins de 2 secondes : rien n’est noté', () => {
    const a = transitionSortie([], null, 'page', t('10:00:00'));
    expect(transitionSortie(a.sorties, a.absent, 'page', t('10:00:05')).absent).toEqual(a.absent);
    const b = transitionSortie(a.sorties, a.absent, null, t('10:00:01'));
    expect(b).toEqual({ sorties: [], absent: null, notee: null });
  });

  it('reprise d’une copie : sorties de la copie et du navigateur réunies sans doublon', () => {
    const x = noterSortie([], t('10:00:00'), t('10:00:30'));
    const y = noterSortie(x, t('10:20:00'), t('10:21:00'));
    expect(reunirSorties(x, y)).toEqual(y);
    expect(reunirSorties(undefined, undefined)).toBeUndefined();
    expect(reunirSorties([], undefined)).toEqual([]);
  });

  it('durée en toutes lettres pour le message à l’élève', () => {
    expect(dureeLisible(48, true)).toBe('48 secondes');
    expect(dureeLisible(65, true)).toBe('1 min 05');
  });
});
