import { describe, expect, it } from 'vitest';
import { contenuQr, ibanGroupe, ibanValide, estQrIban } from '../src/engine/qr-facture';

// Section de paiement de la QR-facture (module Facturation, maquette validée le 30.11.2026).
const creancier = { nom: 'Animalerie du Rhône', rue: 'Rue de Carouge', numero: '54', npa: '1205', localite: 'Genève', pays: 'CH' };

describe('QR-facture', () => {
  it('contrôle l’IBAN par le modulo 97', () => {
    expect(ibanValide('CH93 0076 2011 6238 5295 7')).toBe(true);
    expect(ibanValide('CH93 0076 2011 6238 5295 8')).toBe(false);
    expect(ibanValide('DE89 3704 0044 0532 0130 00')).toBe(false); // pas un IBAN suisse
    expect(ibanGroupe('CH9300762011623852957')).toBe('CH93 0076 2011 6238 5295 7');
    expect(estQrIban('CH44 3199 9123 0008 8901 2')).toBe(true);
  });

  it('produit les 31 lignes du code, avec en-tête, montant et référence NON', () => {
    const r = contenuQr({
      iban: 'CH93 0076 2011 6238 5295 7', creancier, montant: 29490, monnaie: 'CHF',
      debiteur: { nom: 'Pension canine des Bois', rue: 'Chemin des Bois', numero: '12', npa: '1255', localite: 'Veyrier', pays: 'CH' },
      message: 'Facture 4107',
    });
    expect(r.ok).toBe(true);
    const l = r.ok ? r.texte.split('\n') : [];
    expect(l).toHaveLength(31);
    expect(l.slice(0, 4)).toEqual(['SPC', '0200', '1', 'CH9300762011623852957']);
    expect(l.slice(4, 11)).toEqual(['S', 'Animalerie du Rhône', 'Rue de Carouge', '54', '1205', 'Genève', 'CH']);
    expect(l.slice(11, 18)).toEqual(['', '', '', '', '', '', '']);
    expect(l[18]).toBe('294.90');
    expect(l[19]).toBe('CHF');
    expect(l[20]).toBe('S');
    expect(l.slice(27, 31)).toEqual(['NON', '', 'Facture 4107', 'EPD']);
  });

  it('refuse un IBAN faux ou un QR-IBAN sans référence QR', () => {
    expect(contenuQr({ iban: 'CH00 0000', creancier, monnaie: 'CHF' }).ok).toBe(false);
    expect(contenuQr({ iban: 'CH44 3199 9123 0008 8901 2', creancier, monnaie: 'CHF' }).ok).toBe(false);
  });
});

describe('PDF de la facture', () => {
  it('contient la facture, les totaux et la section de paiement QR', async () => {
    const { pdfFacture } = await import('../src/pdf/facture');
    const blob = await pdfFacture({
      titre: 'Facture', numero: '4108', dateTexte: 'Genève, le 22.06.2026',
      emetteur: ['Animalerie du Rhône', 'Rue de Carouge 54', '1205 Genève'], numeroTva: 'CHE-123.456.789 TVA',
      destinataire: ['Mme Inès Roulet', 'Route de Chancy 88', '1213 Onex'], references: ['Livraison : BL-211'],
      lignes: [{ designation: 'Arbre à chat, 140 cm', quantite: '1', unite: '', prix: '159.00', montant: '159.00' }],
      totaux: [['Total à payer', "281.05", true]], conditions: ['Conditions : 30 jours net.'],
      qr: { iban: 'CH52 0483 5012 3456 7100 0', creancier, monnaie: 'CHF', montant: 28105, message: 'Facture 4108' },
      montantQr: '281.05',
    });
    const texte = await blob.text();
    expect(texte.startsWith('%PDF')).toBe(true);
    for (const t of ['Facture n', '4108', 'Section paiement', 'Compte / Payable', 'CH52 0483 5012 3456 7100 0', '281.05']) expect(texte).toContain(t);
  }, 20000); // génération du PDF parfois lente quand toute la suite tourne
});
