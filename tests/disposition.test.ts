import { describe, expect, it } from 'vitest';
import { etatTuile, lireMenu, menuEnIcones, nomTuile, resumeTuiles } from '../src/ui/disposition';

describe("tuiles d'opérations", () => {
  it('donne un état sans verdict quand il n’y a pas de retour (évaluation)', () => {
    expect(etatTuile({ saisie: false, retour: false, diagnostic: null, solutionVue: false })).toBe('afaire');
    expect(etatTuile({ saisie: true, retour: false, diagnostic: 'inversee', solutionVue: false })).toBe('saisie');
    expect(etatTuile({ saisie: true, retour: false, diagnostic: 'juste', solutionVue: false })).toBe('saisie');
  });

  it('distingue juste, juste avec la solution, à revoir et incomplète en entraînement', () => {
    expect(etatTuile({ saisie: true, retour: true, diagnostic: 'juste', solutionVue: false })).toBe('juste');
    expect(etatTuile({ saisie: true, retour: true, diagnostic: 'juste', solutionVue: true })).toBe('solution');
    expect(etatTuile({ saisie: true, retour: true, diagnostic: 'compte', solutionVue: true })).toBe('revoir');
    expect(etatTuile({ saisie: true, retour: true, diagnostic: 'incomplete', solutionVue: false })).toBe('incomplete');
    expect(etatTuile({ saisie: true, retour: true, diagnostic: 'manquante', solutionVue: false })).toBe('saisie');
    expect(etatTuile({ saisie: false, retour: true, diagnostic: 'juste', solutionVue: false })).toBe('afaire');
  });

  it('nomme chaque tuile en mots', () => {
    expect(nomTuile('3', 'revoir', false)).toBe('Opération 3, à revoir');
    expect(nomTuile('6', 'afaire', true)).toBe('Opération 6, en cours');
    expect(nomTuile('2', 'solution', true, 'Pièce')).toBe('Pièce 2, en cours, juste avec la solution');
  });

  it('résume la ligne de tuiles', () => {
    expect(resumeTuiles(['juste', 'solution', 'revoir', 'juste', 'juste', ...Array(10).fill('afaire')])).toBe(
      '4 justes (dont 1 avec la solution) · 1 à revoir · 10 à faire',
    );
    expect(resumeTuiles(['saisie', 'saisie', 'saisie', 'saisie', 'saisie', 'afaire'])).toBe('5 saisies · 1 à faire');
    expect(resumeTuiles(['juste', 'incomplete'])).toBe('1 juste · 1 incomplète');
    expect(resumeTuiles([])).toBe('0 à faire');
  });
});

describe('menu latéral en icônes', () => {
  it('lit une préférence absente ou abîmée comme « auto »', () => {
    expect(lireMenu(undefined)).toBe('auto');
    expect(lireMenu('n’importe quoi')).toBe('auto');
    expect(lireMenu(3)).toBe('auto');
    expect(lireMenu('replie')).toBe('replie');
    expect(lireMenu('deplie')).toBe('deplie');
  });

  it('se replie seul entre 1440 et 1599 px, jamais sur téléphone', () => {
    expect(menuEnIcones('auto', 1439)).toBe(false);
    expect(menuEnIcones('auto', 1440)).toBe(true);
    expect(menuEnIcones('auto', 1599)).toBe(true);
    expect(menuEnIcones('auto', 1600)).toBe(false);
    expect(menuEnIcones('replie', 1280)).toBe(true);
    expect(menuEnIcones('replie', 900)).toBe(false);
    expect(menuEnIcones('deplie', 1500)).toBe(false);
    // Exercice avec pièces : replié dès 1200 px pour garder la pièce à côté de la grille ; le choix de l'élève l'emporte.
    expect(menuEnIcones('auto', 1366, true)).toBe(true);
    expect(menuEnIcones('auto', 1199, true)).toBe(false);
    expect(menuEnIcones('auto', 1600, true)).toBe(false);
    expect(menuEnIcones('deplie', 1366, true)).toBe(false);
  });
});
