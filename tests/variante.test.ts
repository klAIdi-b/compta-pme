import { describe, expect, it } from 'vitest';
import { exercicesDemo } from '../src/data/demos';
import { controlerExercice, creerDossier } from '../src/engine/exercice';
import { ajouterEcriture } from '../src/engine/journal';
import { balance } from '../src/engine/ledger';
import { resultatExercice } from '../src/engine/statements';
import { multiplierTexte, varianteExercice } from '../src/engine/variante';
import { plan } from './fixtures';

describe('variante d’évaluation', () => {
  it('multiplie les montants d’un texte, pas les taux, quantités ni cours', () => {
    expect(multiplierTexte("Achat de 300 actions au cours de 85.00, frais 280.00 ; TVA 8,1 % ; total 25'780.00", 2)).toBe(
      "Achat de 300 actions au cours de 170.00, frais 560.00 ; TVA 8,1 % ; total 51'560.00",
    );
    expect(multiplierTexte('cours vente 0.94, année 2026', 3)).toBe('cours vente 0.94, année 2026');
    // Une date n'est pas un montant (relecture du 01.12.2026).
    expect(multiplierTexte("au 31.12.2026, 1'200.00", 2)).toBe("au 31.12.2026, 2'400.00");
    expect(multiplierTexte('Au 31.12, les actions valent 85.00.', 2)).toBe('Au 31.12, les actions valent 170.00.');
    expect(multiplierTexte('ventes du 02 au 28.02 ; livraison du 12.03 ; le 25.02, 300.00', 3)).toBe('ventes du 02 au 28.02 ; livraison du 12.03 ; le 25.02, 900.00');
    expect(multiplierTexte("au 01.01. puis 4'200.00", 2)).toBe("au 01.01. puis 8'400.00");
    // Apostrophe typographique : le montant entier est multiplié.
    expect(multiplierTexte('bilan d’ouverture : 63’000.00.', 2)).toBe("bilan d’ouverture : 126'000.00.");
    // Un montant ordinaire de moins de 32 francs reste multiplié hors contexte de date.
    expect(multiplierTexte('frais de port 12.50', 2)).toBe('frais de port 25.00');
  });

  it('multiplie les écritures déjà passées sans changer leurs pièces ni leurs dates', async () => {
    const { cycleCabinetKeller: ex } = await import('../src/data/exercices-cfc1');
    const v = varianteExercice(ex, 3, 'v');
    expect(v.ecrituresAutomatiques!.map((e) => [e.piece, e.date])).toEqual(ex.ecrituresAutomatiques!.map((e) => [e.piece, e.date]));
    expect(v.ecrituresAutomatiques![0]!.lignes[0]!.montant).toBe(ex.ecrituresAutomatiques![0]!.lignes[0]!.montant * 3);
    expect(creerDossier(v, plan).ecritures.map((e) => e.id)).toEqual(ex.ecrituresAutomatiques!.map((_, i) => `A${i + 1}`));
    expect(v.introduction).toContain('31.12.2026');
  });

  // Tri des pièces (accord de l'enseignant du 02.12.2026) : entraînement seulement, sans variante.
  it.each(exercicesDemo.filter((e) => !e.parametres.tri?.length).map((e) => [e.titre, e] as const))('%s : variante valide, corrigé équilibré, bénéfice × facteur', (_t, ex) => {
    const v = varianteExercice(ex, 2, `${ex.id}-v`);
    expect(v.mode).toBe('evaluation');
    expect(controlerExercice(v, plan).erreurs).toEqual([]);
    const corriger = (e: typeof ex) => {
      let d = creerDossier(e, plan);
      (e.corrige ?? []).forEach((c, i) => {
        const op = e.operations.find((o) => o.numero === c.piece)!;
        const r = ajouterEcriture(d, { id: `E${i + 1}`, date: op.date, piece: c.piece, libelle: 'x', lignes: c.lignes });
        expect(r.ok, c.piece).toBe(true);
        if (r.ok) d = r.valeur;
      });
      return d;
    };
    const dv = corriger(v);
    expect(balance(dv).equilibree).toBe(true);
    expect(resultatExercice(dv)).toBe(2 * resultatExercice(corriger(ex)));
  });
});
