// PDF des documents de la vente que l'élève reçoit (demande de l'enseignant du 01.12.2026 : se rapprocher de la
// pratique) : bon de commande du client et bulletin de livraison, comme une pièce jointe d'e-mail ; et données de base
// (clients, articles, conditions) comme l'impression d'un logiciel de gestion. Police Helvetica, jsPDF chargé à la
// demande.
import { avecSignesPdf } from './signes';
import type { TableDonnees } from '../engine/donnees-base';

export interface DocumentRecu {
  /** « BON DE COMMANDE » ou « BULLETIN DE LIVRAISON ». */
  titre: string;
  numero: string;
  dateTexte: string;
  emetteur: string[];
  destinataire: string[];
  lignes: { code: string; designation: string; quantite: string }[];
  remarque?: string;
  /** Bulletin de livraison : ligne de signature du client. */
  signature?: boolean;
}

const TEINTE: [number, number, number] = [15, 76, 67];

async function outils() {
  const { jsPDF } = await import('jspdf');
  const { autoTable } = await import('jspdf-autotable');
  return { doc: avecSignesPdf(new jsPDF({ unit: 'mm', format: 'a4' })), autoTable };
}

export async function pdfDocumentRecu(d: DocumentRecu): Promise<Blob> {
  const { doc, autoTable } = await outils();
  const g = 20;
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(20);
  d.emetteur.forEach((l, i) => doc.setFont('helvetica', i === 0 ? 'bold' : 'normal').text(l, g, 22 + i * 5));
  doc.setFont('helvetica', 'normal').setFontSize(10);
  d.destinataire.forEach((l, i) => doc.text(l, 120, 50 + i * 5));
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...TEINTE).text(d.titre, g, 85);
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(60).text(d.numero ? `N° ${d.numero} · ${d.dateTexte}` : d.dateTexte, g, 92);
  autoTable(doc, {
    startY: 100,
    margin: { left: g, right: g },
    head: [['Code', 'Désignation', 'Quantité']],
    body: d.lignes.map((l) => [l.code, l.designation, l.quantite]),
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 2 },
    headStyles: { fillColor: TEINTE, textColor: 255 },
    columnStyles: { 0: { cellWidth: 28 }, 2: { halign: 'right', cellWidth: 28 } },
  });
  let y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120) + 10;
  doc.setTextColor(20);
  if (d.remarque) {
    doc.setFont('helvetica', 'italic').setFontSize(10);
    for (const l of doc.splitTextToSize(`Remarque : ${d.remarque}`, 170) as string[]) {
      doc.text(l, g, y);
      y += 5;
    }
    y += 5;
  }
  if (d.signature) {
    doc.setFont('helvetica', 'normal').setFontSize(10).text('Marchandise reçue en bon état. Date et signature du client :', g, y + 6);
    doc.setDrawColor(150).line(g, y + 20, g + 90, y + 20);
  }
  return doc.output('blob');
}

/** Données de base imprimées : une table par fichier (clients, articles, conditions). */
export async function pdfDonneesBase(entreprise: string, tables: readonly TableDonnees[]): Promise<Blob> {
  const { doc, autoTable } = await outils();
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...TEINTE).text(`Données de base · ${entreprise}`, 20, 22);
  let y = 30;
  for (const t of tables) {
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(20).text(t.titre, 20, y + 4);
    autoTable(doc, {
      startY: y + 7,
      margin: { left: 20, right: 20 },
      head: [t.entetes],
      body: t.lignes,
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.6 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: Object.fromEntries(t.nombres.map((i) => [i, { halign: 'right' }])),
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 8;
  }
  return doc.output('blob');
}
