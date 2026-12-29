// Énoncé en Word (.docx), modifiable par l'enseignant (demande du 02.12.2026) : même contenu que l'énoncé PDF
// (`genererPdfDossier`) — en-tête et code, situation, consignes, bilan d'ouverture, écritures déjà passées, liste des
// opérations ou des pièces, puis chaque pièce dans un cadre. Aucune dépendance : voir `word.ts`.

import type { Exercice } from '../engine/exercice';
import { estBilanSeul, estSansJournal, etiquetteNiveau, planSelonForme } from '../engine/exercice';
import type { Compte } from '../engine/plan';
import type { PieceComptable } from '../engine/pieces';
import { bilanOuverture } from '../engine/fiches-cfc';
import { formatMontant as m } from '../engine/money';
import { formatDate as dt } from '../engine/dates';
import { codeExercice, type VarianteCode } from '../engine/papier';
import { prixTtcDuModule, tableArticles, tableClients, tableConditions } from '../engine/donnees-base';
import { consignesEnonce, estDossier, lignesParMasse, texteBilanOuverture } from './dossier';
import { documentWord, type BlocWord } from './word';
import { piecesImprimees } from '../engine/tri';

/** Colonnes de nombres d'un tableau d'inventaire : alignées à droite, comme dans le PDF. */
function colonnesNombres(entetes: string[], lignes: string[][]): number[] {
  return entetes
    .map((_, i) => i)
    .filter((i) => lignes.every((l) => (l[i] ?? '').trim() === '' || /^[−-]?[\d'’]+(\.\d+)?$/.test((l[i] ?? '').trim())) && lignes.some((l) => (l[i] ?? '').trim() !== ''));
}

function piece(p: PieceComptable): BlocWord[] {
  const monnaie = p.monnaie ?? 'CHF';
  const b: BlocWord[] = [];
  // En-tête : émetteur à gauche, titre, numéro et date à droite.
  b.push({
    type: 'tableau',
    lignes: [[[p.emetteur.nom, ...(p.emetteur.adresse ?? [])].join('\n'), [p.titre, p.numero ? `N° ${p.numero}` : '', dt(p.date)].filter(Boolean).join('\n')]],
    droite: [1],
    sansBord: true,
  });
  if (p.destinataire) b.push({ type: 'p', texte: [p.destinataire.nom, ...(p.destinataire.adresse ?? [])].join('\n'), style: { aligne: 'droite' }, avant: 60, apres: 120 });
  for (const t of p.texte ?? []) b.push({ type: 'p', texte: t });
  if (p.lignes.length) {
    const avecQ = p.lignes.some((l) => l.quantite !== undefined);
    b.push({
      type: 'tableau',
      entetes: avecQ ? ['Désignation', 'Quantité', 'Prix unitaire', `Montant ${monnaie}`] : ['Désignation', `Montant ${monnaie}`],
      lignes: p.lignes.map((l) =>
        avecQ ? [l.designation, String(l.quantite ?? ''), l.prixUnitaire !== undefined ? m(l.prixUnitaire) : '', m(l.montant)] : [l.designation, m(l.montant)],
      ),
      droite: avecQ ? [1, 2, 3] : [1],
      largeurs: avecQ ? [5, 1.3, 1.6, 1.7] : [5, 1.8],
    });
  }
  for (const t of p.totaux) b.push({ type: 'p', texte: `${t.libelle}   ${monnaie} ${m(t.montant)}`, style: { gras: t.fort, aligne: 'droite' }, apres: 40 });
  for (const x of p.mentions ?? []) b.push({ type: 'p', texte: x, style: { taille: 8.5, couleur: '555555' }, apres: 20 });
  return b;
}

/** Énoncé de l'exercice en .docx (mêmes paramètres que `genererPdfDossier`). */
export function genererWordDossier(ex: Exercice, planCours: Compte[], nomDocument: string, papierDemande?: VarianteCode, evaluation = false): Uint8Array<ArrayBuffer> {
  const plan = planSelonForme(planCours, ex.formeJuridique);
  const bilanSeul = estBilanSeul(ex);
  const sansJournal = !bilanSeul && estSansJournal(ex);
  const papier = bilanSeul || sansJournal ? undefined : papierDemande;
  const nom = new Map(plan.map((c) => [c.numero, c.intitule]));
  const b: BlocWord[] = [];

  if (papier) b.push({ type: 'p', texte: `Code de l'exercice : ${codeExercice(ex, papier, evaluation)}`, style: { gras: true, couleur: '0F4C43', taille: 12, aligne: 'droite' } });
  b.push({ type: 'p', texte: ex.raisonSociale, style: { gras: true, couleur: '0F4C43', taille: 16 }, apres: 40 });
  b.push({
    type: 'p',
    texte: `${papier && evaluation ? 'Évaluation' : estDossier(ex) ? "Dossier d'exercices" : 'Exercice'} · ${etiquetteNiveau(ex)} · exercice du ${dt(ex.debut)} au ${dt(ex.fin)}`,
    style: { couleur: '444444', taille: 11 },
    apres: ex.sujets?.length ? 20 : 120,
  });
  if (ex.sujets?.length) b.push({ type: 'p', texte: `Sujets traités : ${ex.sujets.join(' · ')}`, style: { couleur: '444444' }, apres: 120 });

  b.push({ type: 'titre', texte: 'Votre situation' });
  for (const par of (ex.situation ?? '').split(/\n\s*\n/).filter(Boolean)) b.push({ type: 'p', texte: par.trim() });
  b.push({ type: 'titre', texte: 'Consignes' });
  b.push({ type: 'puces', items: consignesEnonce(ex, papier, evaluation, bilanSeul, sansJournal) });

  if (sansJournal) {
    const mod = ex.parametres.facturation?.module;
    if (mod) {
      for (const t of [tableClients(mod.fichiers.clients), tableArticles(mod.fichiers.articles, prixTtcDuModule(mod)), tableConditions(mod.fichiers.conditions)]) {
        if (!t.lignes.length) continue;
        b.push({ type: 'titre', texte: `Données de base · ${t.titre}` });
        b.push({ type: 'tableau', entetes: t.entetes, lignes: t.lignes, droite: t.nombres });
      }
      if (mod.documents.length) {
        b.push({ type: 'titre', texte: 'Documents à établir' });
        b.push({
          type: 'tableau',
          entetes: ['N°', 'Document', 'Consigne'],
          lignes: mod.documents.map((d) => [d.attendu.numero, d.attendu.type === 'note-credit' ? 'Note de crédit' : 'Facture', d.consigne]),
          largeurs: [1.2, 1.6, 7],
        });
      }
    }
    return documentWord(b, `${nomDocument} · Débit ou Crédit ?`);
  }

  if (bilanSeul) {
    const bo = bilanOuverture(ex.ouvertureActif, ex.ouverturePassif);
    const inventaires = ex.parametres.inventaires ?? [];
    if (inventaires.length) {
      b.push({ type: 'titre', texte: "Documents d'inventaire" });
      for (const d of inventaires) {
        b.push({ type: 'titre', niveau: 2, texte: `${d.titre}${d.sousTitre ? ` · ${d.sousTitre}` : ''}` });
        b.push({ type: 'tableau', entetes: d.entetes, lignes: d.lignes, droite: colonnesNombres(d.entetes, d.lignes) });
        for (const p of d.pied ?? []) b.push({ type: 'p', texte: p });
      }
    } else {
      const elements = bo.postes.map((p) => [nom.get(p.numero) ?? p.numero, m(p.montant)]).sort((a, c) => a[0]!.localeCompare(c[0]!, 'fr'));
      b.push({ type: 'titre', texte: `Éléments d'inventaire au ${dt(ex.debut)}` });
      b.push({ type: 'tableau', entetes: ['Élément', 'CHF'], lignes: elements, droite: [1], largeurs: [5, 1.5] });
    }
    const n = lignesParMasse(bo);
    const vides = (k: number) => Array.from({ length: k }, () => ['', '', '', '']);
    const corps = [
      ['Actifs circulants', '', 'Capitaux étrangers à court terme', ''], ...vides(n),
      ['Total des actifs circulants', '', 'Total des CE à court terme', ''],
      ['Actifs immobilisés', '', 'Capitaux étrangers à long terme', ''], ...vides(n),
      ['Total des actifs immobilisés', '', 'Total des CE à long terme', ''],
      ['', '', 'Capitaux propres', ''], ...vides(1),
    ];
    b.push({ type: 'titre', texte: `Bilan d'ouverture au ${dt(ex.debut)} (à compléter)` });
    b.push({ type: 'tableau', entetes: ['Actif', 'CHF', 'Passif', 'CHF'], lignes: corps, pied: ['Total', '', 'Total', ''], droite: [1, 3], largeurs: [3, 1.3, 3, 1.3] });
    return documentWord(b, `${nomDocument} · Débit ou Crédit ?`);
  }

  const o = texteBilanOuverture(ex, plan);
  if (o.actif.length || o.passif.length) {
    const n = Math.max(o.actif.length, o.passif.length);
    b.push({ type: 'titre', texte: `Bilan d'ouverture au ${dt(ex.debut)}` });
    b.push({
      type: 'tableau',
      entetes: ['Actif', 'CHF', 'Passif', 'CHF'],
      lignes: Array.from({ length: n }, (_, i) => [...(o.actif[i] ?? ['', '']), ...(o.passif[i] ?? ['', ''])]),
      pied: ['Total', o.total, 'Total', o.total],
      droite: [1, 3],
      largeurs: [3, 1.3, 3, 1.3],
    });
  }

  const deja = ex.ecrituresAutomatiques ?? [];
  if (deja.length) {
    const compte = (n: string | null) => (n ? `${nom.get(n) ?? ''} (${n})` : '');
    b.push({ type: 'titre', texte: 'Écritures déjà passées' });
    b.push({
      type: 'tableau',
      entetes: ['Pièce', 'Date', 'Libellé', 'Débit', 'Crédit', 'CHF'],
      lignes: deja.flatMap((e) => e.lignes.map((l, i) => [i === 0 ? e.piece : '', i === 0 ? dt(e.date) : '', i === 0 ? e.libelle : '', compte(l.debit), compte(l.credit), m(l.montant)])),
      droite: [5],
      largeurs: [0.8, 1.3, 3.2, 2.4, 2.4, 1.4],
    });
  }

  const tri = ex.parametres.tri ?? [];
  const pages = tri.length ? piecesImprimees(tri, ex.operations) : ex.operations;
  const dossierPieces = tri.length > 0 || estDossier(ex);
  b.push({ type: 'titre', texte: tri.length ? (ex.parametres.genreTri === 'factures' ? 'Factures et documents' : 'Pièces de la boîte') : dossierPieces ? 'Liste des pièces' : 'Opérations (numéro = numéro de pièce)' });
  b.push({
    type: 'tableau',
    entetes: [dossierPieces ? 'Pièce' : 'N°', 'Date', dossierPieces ? 'Document' : 'Opération'],
    lignes: pages.map((op) => [op.numero, dt(op.date), op.texte]),
    largeurs: [0.9, 1.4, 8],
  });
  for (const op of pages) {
    if (!op.piece) continue;
    b.push({ type: 'saut' });
    b.push({ type: 'p', texte: `Pièce ${op.numero}`, style: { gras: true, couleur: '0F4C43', taille: 13 } });
    b.push({ type: 'cadre', blocs: piece(op.piece) });
  }
  return documentWord(b, `${nomDocument} · Débit ou Crédit ?`);
}
