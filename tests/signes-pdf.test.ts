import { describe, expect, it } from 'vitest';
import { avecSignesPdf, signesPdf } from '../src/pdf/signes';

describe('signes absents d’Helvetica dans les PDF', () => {
  it('remplace le signe moins et la flèche, garde les accents et les guillemets', () => {
    expect(signesPdf('actif − passif → « été » l’œuvre 1’234.50')).toBe('actif – passif > « été » l’œuvre 1’234.50');
  });
  it('une ligne avec un signe moins garde sa largeur normale', async () => {
    const { jsPDF } = await import('jspdf');
    const doc = avecSignesPdf(new jsPDF({ unit: 'mm', format: 'a4' }));
    expect(doc.getTextWidth('produits − charges')).toBeCloseTo(doc.getTextWidth('produits – charges'), 5);
    doc.text(['produits − charges'], 10, 10);
    const brut = doc.output();
    expect(brut).toContain('produits');
  });
});
