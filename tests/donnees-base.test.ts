import { describe, expect, it } from 'vitest';
import { enCsv, lignesAdresse, prixTtcDuModule, tableArticles, tableClients, tableConditions } from '../src/engine/donnees-base';
import { facturationAnimalerie, situationAnimalerie } from '../src/data/exercices-facturation-module';

// Données de base de la facturation (demande de l'enseignant du 01.12.2026).
describe('données de base de la facturation', () => {
  const module = facturationAnimalerie.parametres.facturation!.module!;

  it('liste de prix : chaque article avec son code, son prix et son taux, rangés par code', () => {
    const t = tableArticles(module.fichiers.articles, prixTtcDuModule(module));
    expect(t.entetes).toContain('Prix hors TVA');
    expect(t.lignes.map((l) => l[0])).toEqual([...module.fichiers.articles.map((a) => a.code)].sort());
    expect(t.lignes.find((l) => l[0] === 'A-110')).toEqual(['A-110', 'Laisse en nylon', 'pce', '18.40', '8,1 %']);
  });

  it('liste de prix TVA comprise quand le module facture en prix TVA comprise', () => {
    const m2 = situationAnimalerie.parametres.facturation!.module!;
    const t = tableArticles(m2.fichiers.articles, prixTtcDuModule(m2));
    expect(t.entetes).toContain('Prix TVA comprise');
    // 18.40 hors TVA × 1,081 = 19.89, liste de prix arrondie à 19.90.
    expect(t.lignes.find((l) => l[0] === 'A-110')![3]).toBe('19.90');
  });

  it('adresse : pays indiqué hors de Suisse', () => {
    expect(lignesAdresse({ nom: 'Tierpark GmbH', rue: 'Hauptstrasse', numero: '3', npa: '79539', localite: 'Lörrach', pays: 'DE' })).toEqual(['Tierpark GmbH', 'Hauptstrasse 3', '79539 Lörrach (DE)']);
    expect(lignesAdresse({ nom: 'X', npa: '1205', localite: 'Genève', pays: 'CH' })).toEqual(['X', '1205 Genève']);
  });

  it('clients et conditions', () => {
    expect(tableClients(module.fichiers.clients).lignes[0]).toEqual(['C-014', 'Pension canine des Bois', 'Chemin des Bois 12, 1255 Veyrier']);
    expect(tableConditions(module.fichiers.conditions).lignes.length).toBe(module.fichiers.conditions.length);
  });

  it('CSV pour Excel : BOM, « ; », montants sans apostrophe, guillemets si nécessaire', () => {
    const csv = enCsv({ titre: 'x', entetes: ['Code', 'Nom', 'Prix'], lignes: [['A-1', 'Tapis; grand', "1'234.50"]], nombres: [2] });
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('Code;Nom;Prix\r\n');
    expect(csv).toContain('A-1;"Tapis; grand";1234.50\r\n');
  });
});
