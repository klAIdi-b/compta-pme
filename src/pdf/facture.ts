// PDF d'un document de vente du module Facturation (maquette facturation-module.html validée le 30.11.2026) :
// en-tête de l'entreprise, destinataire, positions, totaux par taux de TVA, conditions, puis la section de paiement
// de la QR-facture (récépissé de 62 mm et section paiement, 105 mm de haut, code QR de 46 mm avec la croix suisse).
// Police Helvetica. Bibliothèques chargées au moment de l'export.

import { avecSignesPdf } from './signes';
import { contenuQr, ibanGroupe, type DonneesQr } from '../engine/qr-facture';
import { formatMontant as m } from '../engine/money';

export interface LigneImprimable {
  designation: string;
  quantite: string;
  unite: string;
  prix: string;
  montant: string;
}

export interface FactureImprimable {
  titre: string;
  numero: string;
  dateTexte: string;
  emetteur: string[];
  numeroTva: string;
  destinataire: string[];
  references: string[];
  lignes: LigneImprimable[];
  /** Lignes de total : [libellé, montant, en gras]. */
  totaux: [string, string, boolean][];
  conditions: string[];
  qr: DonneesQr | null;
  /** Montant affiché dans la section de paiement (vide si le total n'est pas encore calculé). */
  montantQr: string;
}

const MM_QR = 46;

export async function pdfFacture(f: FactureImprimable): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = avecSignesPdf(new jsPDF({ unit: 'mm', format: 'a4' }));
  doc.setFont('helvetica', 'normal');
  const g = 20;
  const d = 190;

  // En-tête
  doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(15, 76, 67);
  doc.text(f.emetteur[0] ?? '', g, 20);
  doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(27, 36, 48);
  f.emetteur.slice(1).forEach((l, i) => doc.text(l, g, 25 + i * 4.2));
  doc.text(f.numeroTva, g, 25 + (f.emetteur.length - 1) * 4.2);
  doc.text(f.dateTexte, d, 20, { align: 'right' });
  f.destinataire.forEach((l, i) => doc.text(l, 120, 50 + i * 4.6));

  // Titre et références
  doc.setFontSize(14).setFont('helvetica', 'bold').setTextColor(15, 39, 66);
  doc.text(`${f.titre} n° ${f.numero}`, g, 78);
  doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(27, 36, 48);
  f.references.forEach((l, i) => doc.text(l, g, 84 + i * 4.2));

  // Positions
  let y = 84 + f.references.length * 4.2 + 6;
  const col = { des: g, qte: 125, prix: 155, mt: d };
  doc.setFillColor(241, 244, 248).rect(g, y - 4, d - g, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('Désignation', col.des + 1, y);
  doc.text('Quantité', col.qte, y, { align: 'right' });
  doc.text('Prix', col.prix, y, { align: 'right' });
  doc.text('Montant CHF', col.mt - 1, y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  y += 6;
  for (const l of f.lignes) {
    doc.text(doc.splitTextToSize(l.designation, 85) as string[], col.des + 1, y);
    doc.text(`${l.quantite} ${l.unite}`.trim(), col.qte, y, { align: 'right' });
    doc.text(l.prix, col.prix, y, { align: 'right' });
    doc.text(l.montant, col.mt - 1, y, { align: 'right' });
    y += 5.5;
  }
  doc.setDrawColor(223, 229, 236).line(g, y - 3.5, d, y - 3.5);
  for (const [lib, mt, gras] of f.totaux) {
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    doc.text(lib, 120, y);
    doc.text(mt, col.mt - 1, y, { align: 'right' });
    y += 5;
  }
  doc.setFont('helvetica', 'normal');
  y += 3;
  for (const c of f.conditions) {
    const lignes = doc.splitTextToSize(c, d - g) as string[];
    doc.text(lignes, g, y);
    y += lignes.length * 4.4;
  }

  // Section de paiement (bas de page, 105 mm)
  if (f.qr) {
    const haut = 297 - 105;
    doc.setLineDashPattern([1, 1], 0).setDrawColor(120, 120, 120);
    doc.line(0, haut, 210, haut);
    doc.line(62, haut, 62, 297);
    doc.setLineDashPattern([], 0);
    const adr = (a: DonneesQr['creancier']) => [a.nom, [a.rue, a.numero].filter(Boolean).join(' '), `${a.npa} ${a.localite}`].filter((x) => x.trim());
    const bloc = (x: number, yy: number, titre: string, lignes: string[], taille = 8) => {
      doc.setFont('helvetica', 'bold').setFontSize(6);
      doc.text(titre, x, yy);
      doc.setFont('helvetica', 'normal').setFontSize(taille);
      lignes.forEach((l, i) => doc.text(l, x, yy + 3.5 + i * 3.5));
      return yy + 3.5 + lignes.length * 3.5 + 2.5;
    };
    // Récépissé
    doc.setFont('helvetica', 'bold').setFontSize(11);
    doc.text('Récépissé', 5, haut + 10);
    let yr = bloc(5, haut + 17, 'Compte / Payable à', [ibanGroupe(f.qr.iban), ...adr(f.qr.creancier)]);
    if (f.qr.debiteur) yr = bloc(5, yr, 'Payable par', adr(f.qr.debiteur));
    bloc(5, haut + 68, 'Monnaie', [f.qr.monnaie]);
    bloc(22, haut + 68, 'Montant', [f.montantQr]);
    // Section paiement
    doc.setFont('helvetica', 'bold').setFontSize(11);
    doc.text('Section paiement', 67, haut + 10);
    const qr = contenuQr(f.qr);
    if (qr.ok) {
      const { default: qrcode } = await import('qrcode-generator');
      // La QR-facture est codée en UTF-8 : la bibliothèque code par défaut un octet par caractère.
      qrcode.stringToBytes = (s: string) => [...new TextEncoder().encode(s)];
      const q = qrcode(0, 'M');
      q.addData(qr.texte, 'Byte');
      q.make();
      const n = q.getModuleCount();
      const t = MM_QR / n;
      const x0 = 67;
      const y0 = haut + 17;
      doc.setFillColor(0, 0, 0);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) doc.rect(x0 + c * t, y0 + r * t, t + 0.01, t + 0.01, 'F');
      // Croix suisse de 7 mm au centre.
      const cx = x0 + MM_QR / 2;
      const cy = y0 + MM_QR / 2;
      doc.setFillColor(255, 255, 255).rect(cx - 3.9, cy - 3.9, 7.8, 7.8, 'F');
      doc.setFillColor(0, 0, 0).rect(cx - 3.5, cy - 3.5, 7, 7, 'F');
      doc.setFillColor(255, 255, 255).rect(cx - 0.6, cy - 2.3, 1.2, 4.6, 'F').rect(cx - 2.3, cy - 0.6, 4.6, 1.2, 'F');
    }
    bloc(67, haut + 68, 'Monnaie', [f.qr.monnaie]);
    bloc(84, haut + 68, 'Montant', [f.montantQr]);
    let yp = bloc(118, haut + 10, 'Compte / Payable à', [ibanGroupe(f.qr.iban), ...adr(f.qr.creancier)], 9);
    if (f.qr.message) yp = bloc(118, yp, 'Informations supplémentaires', [f.qr.message], 9);
    if (f.qr.debiteur) bloc(118, yp, 'Payable par', adr(f.qr.debiteur), 9);
  }
  return doc.output('blob');
}

/** Montant affiché, ou vide. */
export const montantAffiche = (c: number | null) => (c === null ? '' : m(c));
