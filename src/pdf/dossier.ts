// PDF des dossiers d'exercices : dossier de l'élève (situation, consignes, bilan d'ouverture, pièces)
// et corrigé de l'enseignant (écritures pièce par pièce, bouclement, bilan et compte de résultat).
// Fonctionne dans le navigateur (export à la demande) et dans Node (script de génération des fichiers).

import { avecSignesPdf } from './signes';
import type { Exercice } from '../engine/exercice';
import { creerDossier, difficulteDe, estBilanSeul, estSansJournal, etiquetteNiveau, planSelonForme } from '../engine/exercice';
import type { Compte } from '../engine/plan';
import type { PieceComptable } from '../engine/pieces';
import type { Dossier, LigneEcriture } from '../engine/dossier';
import { ajouterEcriture } from '../engine/journal';
import { ecrituresDeBouclement } from '../engine/closing';
import { bilan, compteDeResultat } from '../engine/statements';
import { repartir } from '../engine/repartition';
import { RATIOS, ratios } from '../engine/analyse';
import { degres, fluxTresorerie, seuil } from '../engine/tableaux';
import { bilanOuverture, echelle, margeBrute, MASSES, type BilanOuverture as BilanOuvertureFiche } from '../engine/fiches-cfc';
import { formatMontant as m } from '../engine/money';
import { formatDate as dt } from '../engine/dates';
import { cote, lignesEtat } from './copie';
import { codeExercice, type VarianteCode } from '../engine/papier';
import { libelleTri, piecesImprimees } from '../engine/tri';
import { marqueADroite } from './marque';
import { prixTtcDuModule, tableArticles, tableClients, tableConditions } from '../engine/donnees-base';

/** Exercice accompagné de pièces comptables (même règle que `estDossier` du catalogue, sans charger le catalogue). */
export const estDossier = (ex: Exercice) => ex.operations.length > 0 && ex.operations.every((o) => o.piece);

type JsPDF = import('jspdf').jsPDF;
type AutoTable = (typeof import('jspdf-autotable'))['autoTable'];

const TEINTE: [number, number, number] = [15, 76, 67];
const GRIS: [number, number, number] = [238, 234, 226];
const MARGE = 16;
const LARGEUR = 210 - 2 * MARGE;

async function outils(): Promise<{ doc: JsPDF; autoTable: AutoTable }> {
  const { jsPDF } = await import('jspdf');
  const { autoTable } = await import('jspdf-autotable');
  return { doc: avecSignesPdf(new jsPDF({ unit: 'mm', format: 'a4' })), autoTable };
}

function finY(doc: JsPDF, defaut: number): number {
  return (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? defaut;
}

function piedDePage(doc: JsPDF, nom: string) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(90);
    doc.setDrawColor(200).line(MARGE, 284, 210 - MARGE, 284);
    doc.text(nom, MARGE, 289);
    const page = `Page ${i} / ${total}`;
    doc.text(page, 210 - MARGE, 289, { align: 'right' });
    marqueADroite(doc, 210 - MARGE - doc.getTextWidth(page) - 4, 289);
  }
}

/** Écrit un paragraphe avec retour à la ligne ; renvoie la nouvelle position verticale. */
function paragraphe(doc: JsPDF, texte: string, y: number, taille = 10, largeur = LARGEUR, x = MARGE): number {
  doc.setFont('helvetica', 'normal').setFontSize(taille).setTextColor(25);
  const lignes = doc.splitTextToSize(texte, largeur) as string[];
  for (const l of lignes) {
    if (y > 276) {
      doc.addPage();
      y = MARGE + 4;
    }
    doc.text(l, x, y);
    y += taille * 0.45;
  }
  return y + 1.5;
}

function titreSection(doc: JsPDF, texte: string, y: number): number {
  if (y > 255) {
    doc.addPage();
    y = MARGE + 4;
  }
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...TEINTE).text(texte, MARGE, y);
  return y + 6;
}

/** Dessine une pièce comptable dans un cadre, à partir de la position y (nouvelle page conseillée). */
function dessinerPiece(doc: JsPDF, autoTable: AutoTable, p: PieceComptable, y: number): number {
  const y0 = y;
  const droite = 210 - MARGE - 4;
  // émetteur
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(20).text(p.emetteur.nom, MARGE + 4, y + 6);
  doc.setFont('helvetica', 'normal').setFontSize(9);
  let ya = y + 11;
  for (const l of p.emetteur.adresse ?? []) {
    doc.text(l, MARGE + 4, ya);
    ya += 4.2;
  }
  // titre, numéro, date
  doc.setFont('helvetica', 'bold').setFontSize(12).text(p.titre, droite, y + 6, { align: 'right' });
  doc.setFont('helvetica', 'normal').setFontSize(9);
  let yt = y + 11;
  if (p.numero) {
    doc.text(`N° ${p.numero}`, droite, yt, { align: 'right' });
    yt += 4.2;
  }
  doc.text(dt(p.date), droite, yt, { align: 'right' });
  y = Math.max(ya, yt + 4.2) + 2;
  // destinataire
  if (p.destinataire) {
    doc.setFont('helvetica', 'bold').setFontSize(10).text(p.destinataire.nom, MARGE + LARGEUR / 2, y + 4);
    doc.setFont('helvetica', 'normal').setFontSize(9);
    let yd = y + 8.5;
    for (const l of p.destinataire.adresse ?? []) {
      doc.text(l, MARGE + LARGEUR / 2, yd);
      yd += 4.2;
    }
    y = yd + 2;
  }
  for (const t of p.texte ?? []) y = paragraphe(doc, t, y + 3, 10, LARGEUR - 8, MARGE + 4);
  const monnaie = p.monnaie ?? 'CHF';
  if (p.lignes.length) {
    const avecQ = p.lignes.some((l) => l.quantite !== undefined);
    autoTable(doc, {
      startY: y + 2,
      margin: { left: MARGE + 4, right: MARGE + 4 },
      head: [avecQ ? ['Désignation', 'Quantité', 'Prix unitaire', `Montant ${monnaie}`] : ['Désignation', `Montant ${monnaie}`]],
      body: p.lignes.map((l) =>
        avecQ
          ? [l.designation, l.quantite ?? '', l.prixUnitaire !== undefined ? m(l.prixUnitaire) : '', m(l.montant)]
          : [l.designation, m(l.montant)],
      ),
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.5, textColor: 20 },
      headStyles: { fillColor: GRIS, textColor: 20, fontStyle: 'bold' },
      columnStyles: avecQ
        ? { 1: { halign: 'right', cellWidth: 22 }, 2: { halign: 'right', cellWidth: 28 }, 3: { halign: 'right', cellWidth: 30 } }
        : { 1: { halign: 'right', cellWidth: 34 } },
    });
    y = finY(doc, y) + 3;
  }
  for (const t of p.totaux) {
    doc.setFont('helvetica', t.fort ? 'bold' : 'normal').setFontSize(10).setTextColor(20);
    doc.text(t.libelle, droite - 62, y + 4);
    doc.text(`${monnaie} ${m(t.montant)}`, droite, y + 4, { align: 'right' });
    if (t.fort) doc.setDrawColor(40).line(droite - 62, y, droite, y);
    y += 5.5;
  }
  if (p.mentions?.length) {
    y += 2;
    doc.setDrawColor(190).setLineDashPattern([1, 1], 0).line(MARGE + 4, y, droite, y).setLineDashPattern([], 0);
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(80);
    for (const x of p.mentions) {
      y += 4.3;
      doc.text(x, MARGE + 4, y);
    }
  }
  y += 5;
  doc.setDrawColor(150).rect(MARGE, y0, LARGEUR, y - y0);
  return y;
}

export function texteBilanOuverture(ex: Exercice, plan: Compte[]): { actif: string[][]; passif: string[][]; total: string } {
  const nom = new Map(plan.map((c) => [c.numero, c.intitule]));
  const liste = (r: Record<string, number>) => Object.entries(r).map(([n, v]) => [nom.get(n) ?? n, m(v)]);
  const total = Object.values(ex.ouvertureActif).reduce((s, v) => s + v, 0);
  return { actif: liste(ex.ouvertureActif), passif: liste(ex.ouverturePassif), total: m(total) };
}

/** Lignes vides de chaque masse du bilan à compléter : le plus grand effectif d'une masse, plus une. */
export function lignesParMasse(b: Pick<BilanOuvertureFiche, 'postes'>): number {
  return Math.max(...MASSES.map((x) => b.postes.filter((p) => p.masse === x.cle).length)) + 1;
}

/**
 * Bilan seul : la liste des éléments d'inventaire (sans le capital, à calculer), par ordre alphabétique pour ne pas
 * donner l'ordre du bilan, puis un bilan vide en cinq masses à compléter.
 */
function inventaireABilan(doc: JsPDF, autoTable: AutoTable, ex: Exercice, plan: Compte[], y0: number): number {
  const nom = new Map(plan.map((c) => [c.numero, c.intitule]));
  const b = bilanOuverture(ex.ouvertureActif, ex.ouverturePassif);
  let y = y0;
  const inventaires = ex.parametres.inventaires ?? [];
  if (inventaires.length) {
    // Documents d'inventaire (« Comme en entreprise », 01.12.2026) : l'élève en tire lui-même les montants.
    y = titreSection(doc, "Documents d'inventaire", y + 4);
    for (const d of inventaires) {
      if (y > 230) {
        doc.addPage();
        y = MARGE + 4;
      }
      doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(20).text(`${d.titre}${d.sousTitre ? ` · ${d.sousTitre}` : ''}`, MARGE, y + 3);
      autoTable(doc, {
        startY: y + 5,
        margin: { left: MARGE, right: MARGE },
        head: [d.entetes],
        body: d.lignes,
        styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.2 },
        headStyles: { fillColor: TEINTE, textColor: 255 },
        // Colonnes de nombres alignées à droite (montants, quantités), le texte à gauche.
        columnStyles: Object.fromEntries(
          d.entetes.map((_, i) => i).filter((i) => d.lignes.every((l) => (l[i] ?? '').trim() === '' || /^[−-]?[\d'’]+(\.\d+)?$/.test((l[i] ?? '').trim())) && d.lignes.some((l) => (l[i] ?? '').trim() !== '')).map((i) => [i, { halign: 'right' }]),
        ),
      });
      y = finY(doc, y) + 2;
      for (const p of d.pied ?? []) y = paragraphe(doc, p, y + 1);
      y += 4;
    }
  } else {
    const elements = b.postes.map((p) => [nom.get(p.numero) ?? p.numero, m(p.montant)]).sort((a, c) => a[0]!.localeCompare(c[0]!, 'fr'));
    y = titreSection(doc, `Éléments d'inventaire au ${dt(ex.debut)}`, y + 4);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      head: [['Élément', 'CHF']],
      body: elements,
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: { 1: { halign: 'right', cellWidth: 32 } },
    });
    y = finY(doc, y) + 6;
  }
  // Autant de lignes vides dans chaque masse (le plus grand effectif + 1) : la feuille ne dit pas combien il y en a.
  const n = lignesParMasse(b);
  const vides = (k: number) => Array.from({ length: k }, () => ['', '', '', '']);
  const total = (g: string, d: string) => [g, '', d, ''];
  const corps = [
    ['Actifs circulants', '', 'Capitaux étrangers à court terme', ''], ...vides(n),
    total('Total des actifs circulants', 'Total des CE à court terme'),
    ['Actifs immobilisés', '', 'Capitaux étrangers à long terme', ''], ...vides(n),
    total('Total des actifs immobilisés', 'Total des CE à long terme'),
    ['', '', 'Capitaux propres', ''], ...vides(1),
  ];
  // Le bilan à compléter tient sur une seule page.
  if (y + 12 + (corps.length + 2) * 8 > doc.internal.pageSize.getHeight() - 18) {
    doc.addPage();
    y = MARGE + 4;
  }
  y = titreSection(doc, `Bilan d'ouverture au ${dt(ex.debut)} (à compléter)`, y);
  autoTable(doc, {
    startY: y,
    margin: { left: MARGE, right: MARGE },
    head: [['Actif', 'CHF', 'Passif', 'CHF']],
    body: corps,
    foot: [['Total', '', 'Total', '']],
    showFoot: 'lastPage',
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.2, minCellHeight: 7 },
    headStyles: { fillColor: TEINTE, textColor: 255 },
    footStyles: { fillColor: GRIS, textColor: 20, fontStyle: 'bold' },
    columnStyles: { 1: { halign: 'right', cellWidth: 28 }, 3: { halign: 'right', cellWidth: 28 } },
  });
  return finY(doc, y) + 6;
}

/** Consignes de l'énoncé (communes au PDF et au document Word). */
export function consignesEnonce(ex: Exercice, papier: VarianteCode | undefined, evaluation: boolean, bilanSeul: boolean, sansJournal: boolean): string[] {
  const consignesPapier = papier
    ? [
        `Sur le site « Débit ou Crédit ? », ouvrez « Exercices », puis « J'ai reçu un exercice », « Une feuille avec un code », et tapez le code ${codeExercice(ex, papier, evaluation)}.`,
        ...(evaluation
          ? ["C'est une évaluation : restez sur la page jusqu'à la fin, chaque sortie est notée dans votre copie. La théorie, Apprendre et vos autres dossiers sont fermés jusqu'à ce que vous ayez terminé."]
          : []),
        papier === 'fourni'
          ? "L'entreprise et le bilan d'ouverture se remplissent seuls : vérifiez-les avec cette feuille, puis passez au journal."
          : "L'entreprise se remplit seule. Recopiez ensuite le bilan d'ouverture de cette feuille, puis passez au journal.",
        `Comptabilisez chaque ${estDossier(ex) ? 'pièce' : 'opération'} dans le journal, en indiquant son numéro comme numéro de pièce.`,
        evaluation
          ? 'À la fin, cliquez sur « Exporter ma copie », rendez le fichier dans le devoir Google Classroom, puis terminez l’évaluation.'
          : 'À la fin, cliquez sur « Exporter ma copie » et rendez le fichier dans le devoir Google Classroom.',
      ]
    : sansJournal
      ? [`Faites l'exercice « ${ex.titre} » sur le site « Débit ou Crédit ? » (fichier remis par votre enseignant ou liste des exercices) : les fiches et les documents s'y trouvent.`]
    : bilanSeul
      ? [
          ...(ex.parametres.inventaires?.length
            ? ["Les montants ne sont pas donnés : tirez-les des documents d'inventaire ci-dessous (additionnez ce qui doit l'être ; pour un compte bancaire ou postal, prenez le solde du relevé)."]
            : []),
          "Établissez sur cette feuille le bilan d'ouverture en cinq masses et calculez le capital, ou faites l'exercice " +
            `« ${ex.titre} » sur le site « Débit ou Crédit ? » (fiche « Bilan d'ouverture »).`,
        ]
      : [
          `Ouvrez l'exercice « ${ex.titre} » sur le site « Débit ou Crédit ? » (fichier remis par votre enseignant ou liste des exercices).`,
          ex.parametres.tri?.length && ex.parametres.genreTri === 'factures'
            ? "Contrôlez d'abord chaque facture d'achat avec ses documents joints (fiche « Contrôle des factures ») : " +
              "conforme, ou l'écart constaté. Comptabilisez ensuite les factures telles que reçues, sauf le doublon, puis les " +
              'notes de crédit obtenues après vos réclamations, en indiquant comme numéro de pièce le numéro du document.'
            : ex.parametres.tri?.length
            ? 'Triez d\'abord les pièces de la boîte : pour chacune, décidez si elle se comptabilise ou pourquoi elle ' +
              's\'écarte (fiche « Tri des pièces »). Comptabilisez ensuite les pièces retenues dans le journal, en ' +
              'indiquant comme numéro de pièce leur numéro de la boîte.'
            : estDossier(ex)
            ? 'Chaque pièce de ce dossier correspond à une opération. Lisez-la, déterminez les comptes touchés et ' +
              'comptabilisez-la dans le journal, en indiquant comme numéro de pièce le numéro de la pièce.'
            : "Comptabilisez chaque opération dans le journal, en indiquant son numéro comme numéro de pièce.",
        ];
  // Bilan seul : la consigne papier remplace l'introduction écrite pour l'écran.
  return [
    ...consignesPapier,
    papier || bilanSeul ? '' : ex.introduction,
  ].filter(Boolean);
}

/**
 * Dossier de l'élève : à imprimer ou à déposer sur la plateforme de l'école. Avec `papier` (phase V2), l'énoncé est fait
 * pour être distribué sur papier : le code de l'exercice est imprimé en haut, et les consignes expliquent comment créer
 * le dossier sur le site « Débit ou Crédit ? » (« fourni » : le code remplit le bilan d'ouverture ; « saisi » : l'élève le recopie).
 */
export async function genererPdfDossier(ex: Exercice, planCours: Compte[], nomDocument: string, papierDemande?: VarianteCode, evaluation = false): Promise<Blob> {
  const plan = planSelonForme(planCours, ex.formeJuridique);
  // Bilan seul : pas de journal, donc pas de code d'énoncé papier ; l'inventaire remplace le bilan d'ouverture.
  const bilanSeul = estBilanSeul(ex);
  // Fiche sans journal (Facturation, Budget ; demande de l'enseignant du 02.12.2026) : situation, consignes et données
  // de base sur papier, le travail se fait dans le logiciel.
  const sansJournal = !bilanSeul && estSansJournal(ex);
  const papier = bilanSeul || sansJournal ? undefined : papierDemande;
  const { doc, autoTable } = await outils();
  let y = MARGE + 4;
  if (papier) {
    const code = codeExercice(ex, papier, evaluation);
    doc.setFont('helvetica', 'bold').setFontSize(12);
    const l = doc.getTextWidth(code) + 8;
    const x = doc.internal.pageSize.getWidth() - MARGE - l;
    doc.setDrawColor(...TEINTE).setLineWidth(0.5).rect(x, y - 2, l, 9);
    doc.setTextColor(...TEINTE).text(code, x + 4, y + 4.2);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(90).text("Code de l'exercice", x, y + 11);
  }
  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(...TEINTE).text(ex.raisonSociale, MARGE, y + 4);
  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(60);
  doc.text(`${papier && evaluation ? 'Évaluation' : estDossier(ex) ? "Dossier d'exercices" : 'Exercice'} · ${etiquetteNiveau(ex)} · exercice du ${dt(ex.debut)} au ${dt(ex.fin)}`, MARGE, y + 11);
  // Les sujets passent à la ligne : une longue liste sortait de la page (24.12.2026).
  const sujets = ex.sujets?.length ? (doc.splitTextToSize(`Sujets traités : ${ex.sujets.join(' · ')}`, LARGEUR) as string[]) : [];
  sujets.forEach((l, i) => doc.text(l, MARGE, y + 17 + i * 5));
  y += 26 + Math.max(0, sujets.length - 1) * 5;

  y = titreSection(doc, 'Votre situation', y);
  for (const par of (ex.situation ?? '').split(/\n\s*\n/).filter(Boolean)) y = paragraphe(doc, par.trim(), y + 1);

  y = titreSection(doc, 'Consignes', y + 4);
  for (const c of consignesEnonce(ex, papier, evaluation, bilanSeul, sansJournal)) y = paragraphe(doc, `• ${c}`, y + 1);

  if (sansJournal) {
    const mod = ex.parametres.facturation?.module;
    if (mod) {
      const tables = [tableClients(mod.fichiers.clients), tableArticles(mod.fichiers.articles, prixTtcDuModule(mod)), tableConditions(mod.fichiers.conditions)];
      for (const t of tables) {
        if (!t.lignes.length) continue;
        y = titreSection(doc, `Données de base · ${t.titre}`, y + 4);
        autoTable(doc, {
          startY: y,
          margin: { left: MARGE, right: MARGE },
          head: [t.entetes],
          body: t.lignes,
          styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.2 },
          headStyles: { fillColor: TEINTE, textColor: 255 },
          columnStyles: Object.fromEntries(t.nombres.map((i) => [i, { halign: 'right' as const }])),
        });
        y = finY(doc, y) + 2;
      }
      if (mod.documents.length) {
        y = titreSection(doc, 'Documents à établir', y + 4);
        autoTable(doc, {
          startY: y,
          margin: { left: MARGE, right: MARGE },
          head: [['N°', 'Document', 'Consigne']],
          body: mod.documents.map((d) => [d.attendu.numero, d.attendu.type === 'note-credit' ? 'Note de crédit' : 'Facture', d.consigne]),
          styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.2 },
          headStyles: { fillColor: TEINTE, textColor: 255 },
          columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 28 } },
        });
      }
    }
    piedDePage(doc, nomDocument);
    return doc.output('blob');
  }

  if (bilanSeul) y = inventaireABilan(doc, autoTable, ex, plan, y);
  const o = texteBilanOuverture(ex, plan);
  if (!bilanSeul && (o.actif.length || o.passif.length)) {
    y = titreSection(doc, `Bilan d'ouverture au ${dt(ex.debut)}`, y + 4);
    const n = Math.max(o.actif.length, o.passif.length);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      head: [['Actif', 'CHF', 'Passif', 'CHF']],
      body: Array.from({ length: n }, (_, i) => [...(o.actif[i] ?? ['', '']), ...(o.passif[i] ?? ['', ''])]),
      foot: [['Total', o.total, 'Total', o.total]],
      showFoot: 'lastPage',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      footStyles: { fillColor: GRIS, textColor: 20, fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right', cellWidth: 28 }, 3: { halign: 'right', cellWidth: 28 } },
    });
    y = finY(doc, y) + 6;
  }

  // Comptes partiellement tenus (01.12.2026) : les écritures déjà passées font partie de l'énoncé.
  const deja = ex.ecrituresAutomatiques ?? [];
  if (deja.length) {
    const nom = new Map(plan.map((c) => [c.numero, c.intitule]));
    const compte = (n: string | null) => (n ? `${nom.get(n) ?? ''} (${n})` : '');
    y = titreSection(doc, 'Écritures déjà passées', y + 2);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      head: [['Pièce', 'Date', 'Libellé', 'Débit', 'Crédit', 'CHF']],
      body: deja.flatMap((e) => e.lignes.map((l, i) => [i === 0 ? e.piece : '', i === 0 ? dt(e.date) : '', i === 0 ? e.libelle : '', compte(l.debit), compte(l.credit), m(l.montant)])),
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.2 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 20 }, 5: { halign: 'right', cellWidth: 24 } },
    });
    y = finY(doc, y) + 6;
  }

  // Boîte de pièces à trier : toutes les pièces de la boîte, pas seulement celles qui se comptabilisent.
  const tri = ex.parametres.tri ?? [];
  const pages = tri.length ? piecesImprimees(tri, ex.operations) : ex.operations;
  const dossierPieces = tri.length > 0 || estDossier(ex);
  // La liste des pièces reste d'un seul tenant : lignes serrées si cela suffit à finir la page, sinon page suivante
  // (deux lignes seules sur une page presque vide, 24.12.2026). Une ligne : environ 6,6 mm, ou 5,2 mm serrée.
  const place = 279 - (y + 8);
  const serree = dossierPieces && (pages.length + 1) * 6.6 > place && (pages.length + 1) * 5.2 <= place;
  if (!bilanSeul && dossierPieces && !serree && (pages.length + 1) * 6.6 > place && (pages.length + 1) * 6.6 < 240) {
    doc.addPage();
    y = MARGE + 2;
  }
  if (!bilanSeul) y = titreSection(doc, tri.length ? (ex.parametres.genreTri === 'factures' ? 'Factures et documents' : 'Pièces de la boîte') : dossierPieces ? 'Liste des pièces' : 'Opérations (numéro = numéro de pièce)', y + 2);
  if (!bilanSeul) autoTable(doc, {
    startY: y,
    margin: { left: MARGE, right: MARGE },
    head: [[dossierPieces ? 'Pièce' : 'N°', 'Date', dossierPieces ? 'Document' : 'Opération']],
    body: pages.map((op) => [op.numero, dt(op.date), op.texte]),
    styles: { font: 'helvetica', fontSize: 9, cellPadding: serree ? 0.7 : 1.4 },
    headStyles: { fillColor: TEINTE, textColor: 255 },
    columnStyles: { 0: { cellWidth: 16 }, 1: { cellWidth: 24 } },
  });

  for (const op of pages) {
    if (!op.piece) continue;
    doc.addPage();
    doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...TEINTE).text(`Pièce ${op.numero}`, MARGE, MARGE + 4);
    dessinerPiece(doc, autoTable, op.piece, MARGE + 9);
  }
  piedDePage(doc, nomDocument);
  return doc.output('blob');
}

/** Applique le corrigé au dossier de l'exercice (pour calculer le bouclement et les états finaux). */
export function dossierCorrige(ex: Exercice, plan: Compte[]): Dossier {
  let d = creerDossier(ex, plan);
  (ex.corrige ?? []).forEach((c, i) => {
    const op = ex.operations.find((o) => o.numero === c.piece);
    const r = ajouterEcriture(d, { id: `E${i + 1}`, date: op?.date ?? ex.debut, piece: c.piece, libelle: 'Corrigé', lignes: c.lignes });
    if (r.ok) d = r.valeur;
  });
  return d;
}

/** Corrigé de l'enseignant. */
/** Tableau ajouté à la fin des écritures du corrigé (calculs attendus hors journal : réserves latentes, revenu…). */
export interface TableauComplement {
  titre: string;
  entetes: string[];
  lignes: string[][];
}

export async function genererPdfCorrige(
  ex: Exercice,
  planCours: Compte[],
  nomDocument: string,
  complements: TableauComplement[] = [],
): Promise<Blob> {
  const plan = planSelonForme(planCours, ex.formeJuridique);
  const { doc, autoTable } = await outils();
  const nom = new Map(plan.map((c) => [c.numero, c.intitule]));
  const compte = (n: string | null) => (n ? `${nom.get(n) ?? ''} (${n})` : '');
  const lignesCorrige = (lignes: LigneEcriture[]) => lignes.map((l) => [compte(l.debit), compte(l.credit), m(l.montant)]);

  let y = MARGE + 4;
  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(...TEINTE).text(`Corrigé — ${ex.raisonSociale}`, MARGE, y + 4);
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(60);
  const sousTitre = doc.splitTextToSize(`${ex.titre} · ${etiquetteNiveau(ex)} · document pour l'enseignant`, LARGEUR) as string[];
  sousTitre.forEach((l, i) => doc.text(l, MARGE, y + 11 + i * 5));
  y += 20 + (sousTitre.length - 1) * 5;

  if (ex.parametres.tri?.length) {
    y = titreSection(doc, ex.parametres.genreTri === 'factures' ? 'Contrôle des factures' : 'Tri des pièces', y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      head: [['Pièce', 'Document', 'Décision', 'Raison']],
      body: ex.parametres.tri.map((p) => [p.numero, `${p.piece.titre} · ${p.piece.emetteur.nom}`, libelleTri(ex.parametres.genreTri ?? 'boite', p.attendu), p.explication]),
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.2 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 46 }, 2: { cellWidth: 40 } },
    });
    y = finY(doc, y) + 6;
  }
  const corrige = new Map((ex.corrige ?? []).map((c) => [c.piece, c]));
  const corps: (string | { content: string; colSpan: number; styles: Record<string, unknown> })[][] = [];
  for (const e of ex.ecrituresAutomatiques ?? []) {
    corps.push([{ content: `Pièce ${e.piece} · ${dt(e.date)} · ${e.libelle} (déjà passée, donnée par l'énoncé)`, colSpan: 3, styles: { fillColor: GRIS, fontStyle: 'italic' } }]);
    corps.push(...lignesCorrige(e.lignes));
  }
  for (const op of ex.operations) {
    corps.push([{ content: `Pièce ${op.numero} · ${dt(op.date)} · ${op.texte}`, colSpan: 3, styles: { fillColor: GRIS, fontStyle: 'bold' } }]);
    const c = corrige.get(op.numero);
    if (c) corps.push(...lignesCorrige(c.lignes));
    else corps.push([{ content: 'Pas de corrigé saisi pour cette pièce.', colSpan: 3, styles: { fontStyle: 'italic' } }]);
  }
  const d = dossierCorrige(ex, plan);
  if (ex.parametres.corrigerBouclement) {
    const b = ecrituresDeBouclement(d);
    if (b.ok && b.valeur.length) {
      corps.push([{ content: 'Écritures de bouclement', colSpan: 3, styles: { fillColor: GRIS, fontStyle: 'bold' } }]);
      for (const e of b.valeur) corps.push(...lignesCorrige(e.lignes));
    }
  }
  // Bilan seul : pas d'écritures, seulement la fiche ci-dessous.
  if (corps.length) {
    y = titreSection(doc, 'Écritures', y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE, bottom: 18 },
      head: [['Débit', 'Crédit', 'Montant CHF']],
      body: corps,
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: { 2: { halign: 'right', cellWidth: 30 } },
    });
    y = finY(doc, y) + 8;
  }

  for (const t of complements) {
    y = titreSection(doc, t.titre, y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      head: [t.entetes],
      body: t.lignes,
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: Object.fromEntries(t.entetes.slice(1).map((_, i) => [i + 1, { halign: 'right' }])),
    });
    y = finY(doc, y) + 8;
  }

  const rep = ex.parametres.repartition ? repartir(ex.parametres.repartition) : null;
  if (rep?.ok) {
    y = titreSection(doc, 'Tableau de répartition du bénéfice', y);
    const t = rep.tableau;
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      body: [
        ['Bénéfice disponible', m(t.disponible)],
        ['Réserve légale issue du bénéfice', m(t.reserveLegale)],
        ['Dividendes (brut)', m(t.dividendes)],
        ['Tantièmes', m(t.tantiemes)],
        ['Réserves libres', m(t.reservesLibres)],
        ['Nouveau bénéfice reporté', m(t.nouveauReporte)],
        ['Impôt anticipé (35 %)', m(t.impotAnticipe)],
        ['Dividendes nets', m(t.dividendeNet)],
      ],
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      columnStyles: { 1: { halign: 'right', cellWidth: 34 } },
    });
    y = finY(doc, y) + 8;
  }

  if (ex.niveau === 'MP' && difficulteDe(ex) >= 5) {
    // Ratios (dossiers d'analyse financière et de synthèse MP) de la fiche « Analyse », calculés sur les comptes avant bouclement.
    const r = ratios(d);
    y = titreSection(doc, 'Ratios de la fiche « Analyse » (avant bouclement)', y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      head: [['Ratio', 'Formule', 'Résultat']],
      body: RATIOS.map((x) => [x.libelle, x.formule, r[x.cle] === null ? '—' : `${r[x.cle]!.toFixed(1)} %`]),
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.3 },
      headStyles: { fillColor: TEINTE, textColor: 255 },
      columnStyles: { 2: { halign: 'right', cellWidth: 24 } },
    });
    y = finY(doc, y) + 8;
  }

  if (ex.niveau === 'MP' && difficulteDe(ex) >= 5) {
    const g = degres(d);
    const fl = fluxTresorerie(d);
    const tableau = (titre: string, lignes: [string, string][]) => {
      y = titreSection(doc, titre, y);
      autoTable(doc, {
        startY: y,
        margin: { left: MARGE, right: MARGE },
        body: lignes,
        styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
        columnStyles: { 1: { halign: 'right', cellWidth: 34 } },
      });
      y = finY(doc, y) + 8;
    };
    tableau('Compte de résultat à plusieurs degrés (avant bouclement)', [
      ['Marge brute', m(g.margeBrute)],
      ['EBITDA', m(g.ebitda)],
      ["EBIT (résultat d'exploitation)", m(g.ebit)],
      ["Résultat net d'exploitation", m(g.resultatNetExploitation)],
      ['EBT (résultat avant impôts)', m(g.ebt)],
      ["Résultat de l'exercice", m(g.resultat)],
    ]);
    tableau('Tableau des flux de trésorerie (méthode indirecte)', [
      ['Bénéfice', m(fl.benefice)],
      ['+ Amortissements', m(fl.amortissements)],
      ['+/- Variation des provisions', m(fl.variationProvisions)],
      ['-/+ Variation des créances, stocks et actifs transitoires', m(-fl.variationActifsCirculants)],
      ["+/- Variation des dettes d'exploitation et passifs transitoires", m(fl.variationDettesExploitation)],
      ["= Cash-flow d'exploitation", m(fl.exploitation)],
      ["Flux d'investissement", m(fl.investissement)],
      ['Flux de financement', m(fl.financement)],
      ['Variation des liquidités', m(fl.variationLiquidites)],
    ]);
  }
  if (ex.parametres.seuil) {
    const x = ex.parametres.seuil;
    const r = seuil(x);
    y = titreSection(doc, `Seuil de rentabilité (${x.unite})`, y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      body: [
        ['Marge contributive par unité', m(r.margeContributiveUnitaire)],
        ['Taux de marge contributive', `${r.tauxMargeContributive.toFixed(1)} %`],
        ['Seuil en quantité', String(Math.round(r.seuilQuantite * 100) / 100)],
        ["Seuil en chiffre d'affaires", m(r.seuilChiffreAffaires)],
        [`Résultat pour ${x.quantite} unités`, m(r.resultatQuantite)],
      ],
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      columnStyles: { 1: { halign: 'right', cellWidth: 34 } },
    });
    y = finY(doc, y) + 8;
  }

  // Fiches du cours CFC (bilan d'ouverture, marge brute, échelle des prix), si l'exercice les propose.
  const tableauFiche = (titre: string, lignes: [string, string][], largeur = 44) => {
    y = titreSection(doc, titre, y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE },
      body: lignes,
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.4 },
      columnStyles: { 1: { halign: 'right', cellWidth: largeur } },
    });
    y = finY(doc, y) + 8;
  };
  if (ex.parametres.ficheBilanOuverture) {
    const b = bilanOuverture(ex.ouvertureActif, ex.ouverturePassif);
    const titreMasse = new Map(MASSES.map((x) => [x.cle, x.titre]));
    // Avec des inventaires, le corrigé donne aussi le montant tiré des documents.
    const avecMontant = !!ex.parametres.inventaires?.length;
    tableauFiche(
      avecMontant ? "Fiche « Bilan d'ouverture » : montants et classement des comptes" : "Fiche « Bilan d'ouverture » : classement des comptes",
      b.postes.map((x): [string, string] => [`${nom.get(x.numero) ?? x.numero} (${x.numero})${avecMontant ? ` · ${m(x.montant)}` : ''}`, titreMasse.get(x.masse) ?? '']),
      70,
    );
    tableauFiche("Fiche « Bilan d'ouverture » : totaux", [
      ...MASSES.filter((x) => x.cle !== 'capitauxPropres').map((x): [string, string] => [x.titre, m(b.totaux[x.cle])]),
      ['Total des actifs', m(b.totalActifs)],
      ['Total des capitaux étrangers', m(b.capitauxEtrangers)],
      [b.fortuneNette >= 0 ? 'Capitaux propres (fortune nette)' : 'Découvert', m(Math.abs(b.fortuneNette))],
    ]);
  }
  if (ex.parametres.ficheMargeBrute) {
    const r = margeBrute(d);
    tableauFiche('Fiche « Marge brute »', [
      ["CAB, chiffre d'affaires brut", m(r.cab)],
      ["CAN, chiffre d'affaires net", m(r.can)],
      ['PRAMA', m(r.prama)],
      ['PRAMV', m(r.prmv)],
      ['Marge brute', m(r.margeBrute)],
      ['Taux de marge brute', Number.isFinite(r.tauxMargeBrute) ? `${r.tauxMargeBrute.toFixed(1)} %` : '—'],
    ]);
  }
  if (ex.parametres.echellePrix) {
    const e = echelle(ex.parametres.echellePrix);
    const cle = (n: number) => n.toFixed(4).replace('.', ',');
    tableauFiche(`Fiche « Échelle des prix »${ex.parametres.echellePrix.article ? ` (${ex.parametres.echellePrix.article})` : ''}`, [
      ['PAB', m(ex.parametres.echellePrix.pab)],
      ['PAC', m(e.pac)],
      ['PAN', m(e.pan)],
      ['PRA', m(e.pra)],
      ['PR', m(e.pr)],
      ['PVN', m(e.pvn)],
      ['Bénéfice brut', m(e.beneficeBrut)],
      ['PVC', m(e.pvc)],
      ['PVB', m(e.pvb)],
      ['Nombre clé PAN → PVN', cle(e.nombreClePanPvn)],
      ['Nombre clé PAB → PVB', cle(e.nombreClePabPvb)],
    ]);
  }

  const bi = bilan(d);
  const cr = compteDeResultat(d);
  const etats = [
    [estBilanSeul(ex) ? "Bilan d'ouverture ordonné" : 'Bilan après les opérations (avant bouclement)', lignesEtat(bi.actif, nom), lignesEtat(bi.passif, nom), m(bi.totalActif), m(bi.totalPassif)],
    [
      'Compte de résultat',
      [...lignesEtat(cr.charges, nom), ...(cr.resultat > 0 ? [["Bénéfice de l'exercice", '', m(cr.resultat)]] : [])],
      [...lignesEtat(cr.produits, nom), ...(cr.resultat < 0 ? [["Perte de l'exercice", '', m(-cr.resultat)]] : [])],
      m(cr.totalEquilibre),
      m(cr.totalEquilibre),
    ],
  ] as const;
  // Bilan seul : pas de compte de résultat.
  for (const [titre, g, dr, tg, td] of estBilanSeul(ex) ? etats.slice(0, 1) : etats) {
    // Un état financier tient sur une seule page quand c'est possible (environ 6 mm par ligne).
    if (y > MARGE + 4 && y + 14 + Math.max(g.length, dr.length) * 6 > 279) {
      doc.addPage();
      y = MARGE + 4;
    }
    y = titreSection(doc, titre, y);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGE, right: MARGE, bottom: 18 },
      body: cote(g as string[][], dr as string[][]),
      foot: [['Total', '', tg, 'Total', '', td]],
      showFoot: 'lastPage',
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.2 },
      footStyles: { fillColor: GRIS, textColor: 20, fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right', cellWidth: 20 }, 2: { halign: 'right', cellWidth: 22 }, 4: { halign: 'right', cellWidth: 20 }, 5: { halign: 'right', cellWidth: 22 } },
    });
    y = finY(doc, y) + 8;
  }
  piedDePage(doc, nomDocument);
  return doc.output('blob');
}
