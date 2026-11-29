// Import d'un énoncé (maquette validée le 29.11.2026) : reconnaissance du texte, rattachement aux comptes du plan du
// cours, contrôle des montants du corrigé, lecture de Word, LibreOffice et texte.
import { describe, expect, it } from 'vitest';
import { analyserEnonce, montantsDans, montantsHorsTexte, rattacherCompte, cleJustifie } from '../src/engine/import-enonce';
import { lireDocument, lignesPdf, texteBrut, texteDocx, texteOdt } from '../src/io/lire-document';
import { creerZip } from '../src/io/zip';
import { comptesDuNiveau } from '../src/engine/plan';
import { plan } from './fixtures';

const ENONCE = [
  'Exercice 7 · Fleurs du Bourg',
  '',
  'Mme Anne Dubois exploite en raison individuelle le magasin Fleurs du Bourg. Exercice du 01.01.2026 au 31.12.2026.',
  '',
  "Bilan d'ouverture : Caisse 2'400.00 ; Banque 15'600.00 ; Stock de marchandises 8'000.00 ; Mobilier 12'000.00 ; Fournisseurs 4'500.00 ; Capital 33'500.00.",
  '',
  "1. 03.01 Achat de fleurs à crédit, 1'200.00.",
  "2. 05.01 Ventes au comptant, 2'850.00.",
  '3. 10.01 Versement de la caisse à la banque,',
  "2'000.00.",
  "4. 15.01 Paiement du loyer par la banque, 1'400.00.",
  '5. 20.01 Mme Dubois prélève 300.00 en espèces pour ses besoins privés.',
  "6. 31.01 Paiement par la banque de la facture de l'opération 1.",
  '',
  'Travail à faire : passez les écritures au journal, puis établissez le bilan.',
].join('\n');

describe('montants', () => {
  it('reconnaît les montants suisses, pas les dates ni les quantités', () => {
    const t = "Le 03.01.2026, 12 vélos pour 1'200.00, 1’850,50 et CHF 300 ; 8,1 %.";
    expect(montantsDans(t).map((m) => m.centimes)).toEqual([120000, 185050, 30000]);
    expect(t.slice(montantsDans(t)[0]!.debut, montantsDans(t)[0]!.fin)).toBe("1'200.00");
  });
});

describe('analyse de l’énoncé', () => {
  const e = analyserEnonce(ENONCE, 2030);

  it('trouve l’entreprise, la forme, la période', () => {
    expect(e.entreprise).toBe('Fleurs du Bourg');
    expect(e.formeJuridique).toBe('raison individuelle');
    expect([e.debut, e.fin]).toEqual(['2026-01-01', '2026-12-31']);
  });

  it('trouve les opérations, leur date et leur texte, même coupé en deux lignes', () => {
    expect(e.operations.map((o) => o.numero)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(e.operations[0]).toEqual({ numero: '1', date: '2026-01-03', texte: "Achat de fleurs à crédit, 1'200.00." });
    expect(e.operations[2]!.texte).toBe("Versement de la caisse à la banque, 2'000.00.");
  });

  it('trouve les postes du bilan d’ouverture et garde le reste comme consigne', () => {
    expect(e.bilan.map((p) => [p.nom, p.centimes])).toEqual([
      ['Caisse', 240000],
      ['Banque', 1560000],
      ['Stock de marchandises', 800000],
      ['Mobilier', 1200000],
      ['Fournisseurs', 450000],
      ['Capital', 3350000],
    ]);
    expect(e.consigne).toEqual([
      'Mme Anne Dubois exploite en raison individuelle le magasin Fleurs du Bourg. Exercice du 01.01.2026 au 31.12.2026.',
      'Travail à faire : passez les écritures au journal, puis établissez le bilan.',
    ]);
  });

  it('lit un bilan en tableau (deux colonnes, titres Actif et Passif) et une SA', () => {
    const t = [
      'Lémanbois SA',
      "Bilan d'ouverture au 01.01.2027",
      'Actif\tCHF\tPassif\tCHF',
      "Caisse\t1'000.00\tDettes fournisseurs\t3'000.00",
      "Banque\t9'000.00\tCapital-actions\t7'000.00",
      "Total\t10'000.00\tTotal\t10'000.00",
      '1) Achat de marchandises, 500.00.',
    ].join('\n');
    const r = analyserEnonce(t);
    expect(r.formeJuridique).toBe('SA');
    expect(r.entreprise).toBe('Lémanbois SA');
    expect(r.bilan.map((p) => [p.nom, p.centimes])).toEqual([
      ['Caisse', 100000],
      ['Dettes fournisseurs', 300000],
      ['Banque', 900000],
      ['Capital-actions', 700000],
    ]);
    expect(r.operations).toEqual([{ numero: '1', date: null, texte: 'Achat de marchandises, 500.00.' }]);
    expect([r.debut, r.fin]).toEqual(['2027-01-01', '2027-12-31']);
  });
});

describe('rattachement aux comptes du plan', () => {
  const comptes = comptesDuNiveau(plan, 'CFC1');
  it('rattache un nom identique, propose un nom proche, ne devine pas le reste', () => {
    expect(rattacherCompte('Caisse', comptes)).toEqual({ numero: '1000', certitude: 'identique' });
    expect(rattacherCompte('CAPITAL', comptes)).toEqual({ numero: '2800', certitude: 'identique' });
    expect(rattacherCompte('Banque', comptes)).toEqual({ numero: '1020', certitude: 'propose' });
    expect(rattacherCompte('Banque', comptes, 'passif')).toEqual({ numero: '2100', certitude: 'propose' });
    expect(rattacherCompte('Mobilier', comptes)).toEqual({ numero: '1510', certitude: 'propose' });
    expect(rattacherCompte('Fournisseurs', comptes)).toEqual({ numero: '2000', certitude: 'propose' });
    expect(rattacherCompte('Liquidités diverses', comptes)).toBe(null);
  });
});

describe('contrôle des montants du corrigé', () => {
  const ops = analyserEnonce(ENONCE).operations;
  const corrige = [
    { piece: '1', lignes: [{ montant: 120000 }] },
    { piece: '4', lignes: [{ montant: 135000 }] },
    { piece: '6', lignes: [{ montant: 120000 }] },
  ];
  it('signale un montant absent du texte, sauf s’il est justifié', () => {
    expect(montantsHorsTexte(ops, corrige)).toEqual([
      { piece: '4', centimes: 135000 },
      { piece: '6', centimes: 120000 },
    ]);
    expect(montantsHorsTexte(ops, corrige, [cleJustifie({ piece: '6', centimes: 120000 })])).toEqual([{ piece: '4', centimes: 135000 }]);
  });
  it('admet une somme ou une différence de deux montants du texte (écriture composée)', () => {
    const o = [{ numero: '14', texte: "Achat de marchandises pour 3'000.00 : 1'000.00 payés en espèces, le solde à crédit." }];
    expect(montantsHorsTexte(o, [{ piece: '14', lignes: [{ montant: 300000 }, { montant: 100000 }, { montant: 200000 }] }])).toEqual([]);
  });
});

describe('lecture des documents', () => {
  const e = new TextEncoder();
  it('Word : paragraphes, tabulations, tableaux, entités', async () => {
    const xml =
      '<w:document><w:body><w:p><w:r><w:t>Fleurs du Bourg</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t xml:space="preserve">1. Achat </w:t></w:r><w:r><w:t>d&apos;un vase, 1&apos;200.00.</w:t></w:r></w:p>' +
      '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Caisse</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2&apos;400.00</w:t></w:r></w:p></w:tc></w:tr></w:tbl>' +
      '</w:body></w:document>';
    expect(texteDocx(xml)).toBe("Fleurs du Bourg\n1. Achat d'un vase, 1'200.00.\nCaisse\t2'400.00");
    const zip = creerZip([{ nom: 'word/document.xml', donnees: e.encode(xml) }]);
    expect(await lireDocument('Exercice 7.docx', zip)).toContain("Caisse\t2'400.00");
  });

  it('LibreOffice : paragraphes, espaces, tableaux', async () => {
    const xml =
      '<office:text><text:h>Fleurs du Bourg</text:h><text:p>1.<text:s/>Ventes, <text:span>2&apos;850.00</text:span>.</text:p>' +
      '<table:table><table:table-row><table:table-cell><text:p>Banque</text:p></table:table-cell>' +
      '<table:table-cell><text:p>15&apos;600.00</text:p></table:table-cell></table:table-row></table:table></office:text>';
    expect(texteOdt(xml)).toBe("Fleurs du Bourg\n1. Ventes, 2'850.00.\nBanque\t15'600.00");
    expect(await lireDocument('ex.odt', creerZip([{ nom: 'content.xml', donnees: e.encode(xml) }]))).toContain('Banque');
  });

  it('texte : UTF-8 ou Windows-1252 ; ancien Word refusé avec un conseil', async () => {
    expect(texteBrut(new Uint8Array([0x43, 0x72, 0xe9, 0x61, 0x6e, 0x63, 0x65]))).toBe('Créance');
    expect(await lireDocument('ex.txt', e.encode('1. Achat, 10.00.\r\n'))).toBe('1. Achat, 10.00.');
    await expect(lireDocument('ex.doc', new Uint8Array(4))).rejects.toThrow(/\.docx ou en PDF/);
    await expect(lireDocument('ex.xlsx', new Uint8Array(4))).rejects.toThrow(/Format non reconnu/);
  });

  it('PDF : les morceaux d’une page deviennent des lignes', () => {
    const it = (str: string, x: number, y: number, width = str.length * 5) => ({ str, transform: [1, 0, 0, 1, x, y], width });
    expect(lignesPdf([it('1. Achat', 50, 700), it("1'200.00", 300, 700), it('2.', 50, 685), it('Ventes', 70, 685)])).toBe("1. Achat\t1'200.00\n2. Ventes");
  });
});
