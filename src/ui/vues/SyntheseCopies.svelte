<!--
  Synthèse des copies : l'enseignant importe les copies d'un exercice ; chaque copie est corrigée
  automatiquement (barème, points partiels, note suisse). Les copies restent en mémoire, dans ce
  navigateur uniquement : elles ne sont pas enregistrées.
-->
<script lang="ts">
  import { enseignant } from '../enseignant.svelte';
  import { exercicesDemo } from '../../data/demos';
  import { DOSSIERS_EVALUATION } from '../../data/dossiers';
  import type { Exercice } from '../../engine/exercice';
  import { analyseClasse, comparaisonOperation, corrigerCopie, type CorrectionCopie } from '../../engine/notation';
  import { analyseParNotion } from '../../engine/notions';
  import type { FicheFacturation } from '../../engine/facturation';
  import type { FicheBudget } from '../../engine/budget';
  import { formatMontant } from '../../engine/money';
  import type { LigneEcriture } from '../../engine/dossier';
  import { LIBELLES_DIAGNOSTIC } from '../../engine/correction';
  import { bouclementCorrige, PIECE_BOUCLEMENT } from '../../engine/correction-bouclement';
  import { EXT_COPIE, ErreurFichier, importerCopie, nomFichier, type Copie } from '../../io/fichiers';
  import { alertesCopie, copiesIdentiques } from '../../engine/reprise';
  import { codeExercice, copiePapierPour, ecartsOuverture } from '../../engine/papier';
  import { ANCIENS_IDS } from '../lien';
  import { plan } from '../../data/plan';
  import { choisirFichiersBruts, telecharger, telechargerBlob } from '../fichiers-navigateur';
  import { appliquerAjustements, pointsAccordes, type Ajustements } from '../../engine/ajustements';
  import { ajouterCopies, cleCopie, cleEleve, exerciceDeCopie } from '../../io/classe';
  import { creerRetour, EXT_RETOUR, exporterRetour } from '../../io/retour';
  import { historiqueDePiece, resumeHistorique } from '../../engine/historique';
  import { dateHeure } from '../format';
  import { detailSorties, resumeSorties, suiviSorties, totalSecondes } from '../../engine/sorties';

  const disponibles = $derived<Exercice[]>(
    [...enseignant.exercices, ...exercicesDemo, ...DOSSIERS_EVALUATION].filter((e) => (e.corrige?.length ?? 0) > 0),
  );
  let exerciceId = $state('');
  const exercice = $derived(disponibles.find((e) => e.id === exerciceId));
  let copies = $state<Copie[]>([]);
  let messages = $state<string[]>([]);
  let detail = $state<string | null>(null);

  /** Ajustements des points (phase V3) : dans le fichier de classe s'il est ouvert, sinon en mémoire dans cette page. */
  let ajustementsLocaux = $state<Record<string, Ajustements>>({});
  const cleAjustement = (c: Copie) => cleCopie(c, exercice!.id);
  function ajustementsDe(c: Copie): Ajustements {
    return (enseignant.classe ? enseignant.classe.ajustements : ajustementsLocaux)[cleAjustement(c)] ?? {};
  }
  function ajuster(c: Copie, piece: string, changement: { points?: number | null; commentaire?: string }) {
    const k = cleAjustement(c);
    const actuel = { ...ajustementsDe(c) };
    const a = { ...(actuel[piece] ?? {}) };
    if (changement.points === null) delete a.points;
    else if (changement.points !== undefined) a.points = changement.points;
    if (changement.commentaire !== undefined) a.commentaire = changement.commentaire;
    actuel[piece] = a;
    if (enseignant.classe) {
      enseignant.classe.ajustements = { ...enseignant.classe.ajustements, [k]: actuel };
      enseignant.classeModifiee = true;
    } else ajustementsLocaux = { ...ajustementsLocaux, [k]: actuel };
  }

  type Ligne = { cle: string; copie: Copie; correction: CorrectionCopie };
  const lignes = $derived<Ligne[]>(
    exercice
      ? copies
          .map((c) => ({ cle: `${c.eleve.nom}|${c.eleve.prenom}|${c.exporteLe}`, copie: c, correction: appliquerAjustements(corrigerCopie(exercice, c.dossier, c.fiches as { facturation?: FicheFacturation; budget?: FicheBudget } | undefined), ajustementsDe(c)) }))
          .sort((a, b) => `${a.copie.eleve.nom} ${a.copie.eleve.prenom}`.localeCompare(`${b.copie.eleve.nom} ${b.copie.eleve.prenom}`, 'fr'))
      : [],
  );
  /**
   * Contrôles de chaque copie (second audit, 26.11.2026) : journal rejoué avec les contrôles du logiciel, mode comparé
   * à celui de l'exercice, copies aux écritures identiques signalées.
   */
  const alertes = $derived.by(() => {
    const r = new Map<string, string[]>();
    if (!exercice) return r;
    for (const l of lignes) {
      const p = l.copie.papier?.exercice;
      if (!p) {
        r.set(l.cle, alertesCopie(exercice, plan, l.copie));
        continue;
      }
      // Énoncé papier : le journal est rejoué sur le dossier créé par l'élève ; l'ouverture est comparée, sans points.
      const a = alertesCopie(p, plan, { dossier: l.copie.dossier });
      if (!p.papier?.code) a.push("Énoncé papier sans code d'exercice : vérifiez que la copie correspond bien à cet exercice.");
      const ecarts = ecartsOuverture(l.copie.dossier.ouverture, exercice);
      if (ecarts.length) {
        const nom = new Map(l.copie.dossier.plan.map((c) => [c.numero, c.intitule]));
        const sens = (x: number) => (x === 0 ? 'absent' : `${formatMontant(Math.abs(x))}${x < 0 ? ' au passif' : ''}`);
        a.push(`Bilan d'ouverture (non noté) : ${ecarts.map((e) => `${nom.get(e.compte) ?? e.compte} ${sens(e.saisi)} au lieu de ${sens(e.attendu)}`).join(' ; ')}.`);
      }
      r.set(l.cle, a);
    }
    for (const g of copiesIdentiques(lignes, (l) => l.copie.dossier.ecritures)) {
      const noms = g.map((l) => `${l.copie.eleve.prenom} ${l.copie.eleve.nom}`);
      for (const l of g) {
        const autres = noms.filter((n) => n !== `${l.copie.eleve.prenom} ${l.copie.eleve.nom}`);
        r.set(l.cle, [...(r.get(l.cle) ?? []), `Écritures identiques à celles de : ${autres.join(', ')}.`]);
      }
    }
    return r;
  });
  /** Bilan de la classe par opération ; « à reprendre d'abord » trie par taux de réussite croissant. */
  let ordre = $state<'enonce' | 'reprendre'>('reprendre');
  /** Bilan de la classe par notion du cours : réussite, élèves à reprendre, erreur typique la plus fréquente. */
  const parNotion = $derived(
    exercice ? analyseParNotion(exercice, lignes.map((l) => ({ nom: `${l.copie.eleve.nom} ${l.copie.eleve.prenom}`, dossier: l.copie.dossier }))) : [],
  );
  const analyse = $derived(
    exercice ? analyseClasse(exercice, lignes.map((l) => ({ nom: `${l.copie.eleve.nom} ${l.copie.eleve.prenom}`, dossier: l.copie.dossier }))) : [],
  );
  const taux = (a: { reussites: number; total: number }) => (a.total ? a.reussites / a.total : 1);
  const stats = $derived(ordre === 'enonce' ? analyse : [...analyse].sort((a, b) => taux(a) - taux(b)));
  /** Plan de la première copie : sert à afficher les noms des comptes de la faute commune. */
  const copieRef = $derived(lignes[0]?.copie);
  const moyenne = $derived(lignes.length ? lignes.reduce((s, l) => s + l.correction.note, 0) / lignes.length : 0);
  const texteOp = (piece: string) =>
    piece === PIECE_BOUCLEMENT ? 'Écritures de bouclement' : (exercice?.operations.find((o) => o.numero === piece)?.texte ?? piece);

  /** Changement d'exercice : les copies déjà rangées dans le fichier de classe ouvert sont reprises. */
  function changerExercice() {
    messages = [];
    detail = null;
    copies = enseignant.classe && exerciceId ? enseignant.classe.copies.filter((c) => exerciceDeCopie(c) === exerciceId) : [];
    if (copies.length) messages.push(`${copies.length} copie${copies.length > 1 ? 's' : ''} reprise${copies.length > 1 ? 's' : ''} du fichier de classe « ${enseignant.classe!.nom} ».`);
    signalerSansCopie();
  }

  /** Élèves de la liste de classe sans copie pour cet exercice. */
  function signalerSansCopie() {
    if (!enseignant.classe || !exercice) return;
    const rendus = new Set(copies.map((c) => cleEleve(c.eleve)));
    const absents = enseignant.classe.eleves.filter((e) => !rendus.has(cleEleve(e)));
    if (absents.length && copies.length) messages.push(`Pas de copie : ${absents.map((e) => `${e.nom} ${e.prenom}`).join(', ')}.`);
  }

  /** Rendre les copies (phase V3) : un fichier de retour par élève, dans une archive ZIP. */
  let avecSolutionsRetour = $state(false);
  let retourEnCours = $state(false);
  async function rendreCopies() {
    if (!exercice) return;
    retourEnCours = true;
    try {
      const { creerZip } = await import('../../io/zip');
      const e = new TextEncoder();
      const fichiers = lignes.map((l) => ({
        nom: nomFichier([l.copie.eleve.nom, l.copie.eleve.prenom, l.copie.eleve.classe, exercice!.titre, 'corrige'], EXT_RETOUR),
        donnees: e.encode(exporterRetour(creerRetour($state.snapshot(l.copie) as Copie, exercice!, l.correction as ReturnType<typeof appliquerAjustements>, avecSolutionsRetour))),
      }));
      telechargerBlob(nomFichier([exercice.titre, 'copies-rendues'], '.zip'), new Blob([creerZip(fichiers)], { type: 'application/zip' }));
    } finally {
      retourEnCours = false;
    }
  }

  /** Exercice auquel appartient une copie, d'après son identifiant ou son code papier ; undefined si aucun ne correspond. */
  function exerciceReconnu(texte: string): Exercice | undefined {
    try {
      const c = importerCopie(texte);
      if (c.papier) return disponibles.find((e) => copiePapierPour(e, c.papier!.exercice.papier ?? {}) === 'oui');
      return disponibles.find((e) => e.id === c.exerciceId) ?? disponibles.find((e) => e.id === ANCIENS_IDS[c.exerciceId.replace(/-evaluation$/, '')]);
    } catch {
      return undefined;
    }
  }

  async function importer() {
    messages = [];
    const bruts = await choisirFichiersBruts(`${EXT_COPIE},.json,.zip`, true);
    const fichiers: { nom: string; texte: string }[] = [];
    const dec = new TextDecoder();
    for (const b of bruts) {
      if (!b.nom.toLowerCase().endsWith('.zip')) {
        fichiers.push({ nom: b.nom, texte: dec.decode(b.octets) });
        continue;
      }
      // Archive téléchargée depuis le devoir Classroom : seules les copies sont lues, le reste est ignoré.
      try {
        const { lireZip } = await import('../../io/zip');
        const z = await lireZip(b.octets);
        const copiesZip = z.fichiers.filter((f) => f.nom.toLowerCase().endsWith('.json'));
        for (const f of copiesZip) fichiers.push({ nom: f.nom.split('/').pop()!, texte: dec.decode(f.donnees) });
        const autres = z.fichiers.length - copiesZip.length;
        if (autres) messages.push(`${b.nom} : ${autres} fichier${autres > 1 ? 's' : ''} sans copie ignoré${autres > 1 ? 's' : ''}.`);
        if (z.ecartes.length) messages.push(`${b.nom} : fichier${z.ecartes.length > 1 ? 's' : ''} illisible${z.ecartes.length > 1 ? 's' : ''} dans l'archive : ${z.ecartes.join(', ')}.`);
      } catch (e) {
        messages.push(`${b.nom} : ${e instanceof Error ? e.message : 'archive illisible.'}`);
      }
    }
    if (!fichiers.length) return;
    // Aucun exercice choisi : il est reconnu d'après la première copie lisible (maquette validée le 24.12.2026).
    if (!exercice) {
      const lus = messages;
      const trouve = fichiers.map((f) => exerciceReconnu(f.texte)).find(Boolean);
      if (trouve) {
        exerciceId = trouve.id;
        changerExercice();
      }
      messages = [...lus, ...messages, trouve ? `Exercice reconnu : ${trouve.titre}.` : "Aucun exercice avec corrigé ne correspond à ces fichiers. Importez d'abord la « Version enseignant » de l'exercice, ou choisissez l'exercice ci-dessus."];
    }
    const cible = exercice;
    if (!cible) return;
    const nouvelles: Copie[] = [];
    for (const f of fichiers) {
      try {
        const c = importerCopie(f.texte);
        const base = c.exerciceId.replace(/-evaluation$/, '');
        if (ANCIENS_IDS[base] && cible.id.replace(/-evaluation$/, '') === ANCIENS_IDS[base]) {
          messages.push(
            `${f.nom} : copie faite sur l'ancienne version de cet exercice (avant le changement des noms et des montants du 27.11.2026) : elle ne peut pas être corrigée avec le corrigé actuel.`,
          );
          continue;
        }
        if (c.papier) {
          const code = c.papier.exercice.papier?.code;
          if (copiePapierPour(cible, c.papier.exercice.papier ?? {}) === 'non') {
            messages.push(`${f.nom} : copie d'énoncé papier avec le code « ${code ?? ''} », qui n'est pas celui de cet exercice (${codeExercice(cible, 'fourni')} ou ${codeExercice(cible, 'saisi')}).`);
            continue;
          }
        } else if (c.exerciceId !== cible.id) {
          messages.push(`${f.nom} : cette copie concerne l'exercice « ${c.exerciceTitre} », pas celui-ci.`);
          continue;
        }
        nouvelles.push(c);
      } catch (e) {
        messages.push(`${f.nom} : ${e instanceof ErreurFichier ? e.message : 'fichier illisible.'}`);
      }
    }
    // Une même copie importée deux fois remplace la précédente (même élève, même classe).
    const cle = (c: Copie) => `${c.eleve.nom}|${c.eleve.prenom}|${c.eleve.classe}`.toLowerCase();
    const parEleve = new Map(copies.map((c) => [cle(c), c]));
    // Deux copies du même élève : on garde la plus récente, quel que soit l'ordre des fichiers.
    for (const c of nouvelles) {
      const ancienne = parEleve.get(cle(c));
      if (!ancienne || (c.exporteLe ?? '') >= (ancienne.exporteLe ?? '')) parEleve.set(cle(c), c);
    }
    copies = [...parEleve.values()];
    if (nouvelles.length) messages.push(`${nouvelles.length} copie${nouvelles.length > 1 ? 's' : ''} importée${nouvelles.length > 1 ? 's' : ''}.`);
    // Fichier de classe ouvert : les copies le rejoignent (décision de l'enseignant du 27.11.2026).
    if (enseignant.classe && nouvelles.length) {
      enseignant.classe = ajouterCopies(enseignant.classe, nouvelles, cible.id);
      enseignant.classeModifiee = true;
    }
    signalerSansCopie();
  }

  /** Évaluation (notée ou formative) : sorties de la page notées dans chaque copie (02.12.2026). */
  /** Énoncé papier en évaluation (code EVAL-, 02.12.2026) : la colonne apparaît aussi pour ces copies. */
  const avecSorties = $derived(!!exercice && (suiviSorties(exercice.mode) || lignes.some((l) => l.copie.papier && suiviSorties(l.copie.mode))));
  /** Copie papier faite comme un entraînement (code tapé sans EVAL-) : rien n'a été surveillé. */
  const nonSurveillee = (c: Copie) => !!c.papier && !suiviSorties(c.mode);

  function exporterCsv() {
    if (!exercice) return;
    const pieces = [...exercice.operations.map((o) => o.numero), ...(bouclementCorrige(exercice) ? [PIECE_BOUCLEMENT] : [])];
    const entete = ['Nom', 'Prénom', 'Classe', 'Points', 'Maximum', 'Note', ...(avecSorties ? ['Sorties de la page', 'Durée hors de la page (s)'] : []), ...pieces.map((p) => (p === PIECE_BOUCLEMENT ? p : `Op. ${p}`))];
    const rangs = lignes.map((l) => [
      l.copie.eleve.nom,
      l.copie.eleve.prenom,
      l.copie.eleve.classe,
      String(l.correction.points),
      String(l.correction.max),
      l.correction.note.toFixed(1),
      ...(avecSorties ? (nonSurveillee(l.copie) ? ['Non surveillée', ''] : l.copie.sorties ? [String(l.copie.sorties.length), String(totalSecondes(l.copie.sorties))] : ['Non enregistré', '']) : []),
      ...pieces.map((p) => String(l.correction.operations.find((x) => x.piece === p)?.points ?? '')),
    ]);
    const csv = [entete, ...rangs].map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(';')).join('\r\n');
    telecharger(nomFichier([exercice.titre, 'resultats'], '.csv'), '﻿' + csv, 'text/csv');
  }

  let pdfEnCours = $state(false);
  async function exporterPdf() {
    if (!exercice) return;
    pdfEnCours = true;
    try {
      const { genererPdfCopiesCorrigees } = await import('../../pdf/copies-corrigees');
      const nom = nomFichier([exercice.titre, 'copies-corrigees'], '.pdf');
      telechargerBlob(nom, await genererPdfCopiesCorrigees(exercice, lignes.map((l) => ({ copie: l.copie, correction: l.correction })), nom));
    } catch (e) {
      messages = [`Le PDF n'a pas pu être créé : ${e instanceof Error ? e.message : String(e)}`];
    } finally {
      pdfEnCours = false;
    }
  }

  /**
   * Un PDF par élève, réunis dans une archive à déposer dans Classroom (décision de l'enseignant du 26.11.2026) : note
   * et résultat de chaque opération, sans le corrigé tant que toutes les classes n'ont pas passé l'épreuve.
   */
  let avecCorrigeEleves = $state(false);
  let zipEnCours = $state(false);
  async function exporterPdfEleves() {
    if (!exercice) return;
    zipEnCours = true;
    try {
      const [{ genererPdfCopiesCorrigees }, { creerZip }] = await Promise.all([import('../../pdf/copies-corrigees'), import('../../io/zip')]);
      const fichiers = [];
      for (const l of lignes) {
        const nom = nomFichier([l.copie.eleve.nom, l.copie.eleve.prenom, l.copie.eleve.classe, exercice.titre], '.pdf');
        const blob = await genererPdfCopiesCorrigees(exercice, [{ copie: l.copie, correction: l.correction }], nom, { classe: false, corrige: avecCorrigeEleves });
        fichiers.push({ nom, donnees: new Uint8Array(await blob.arrayBuffer()) });
      }
      const zip = creerZip(fichiers);
      telechargerBlob(nomFichier([exercice.titre, 'copies-par-eleve'], '.zip'), new Blob([zip], { type: 'application/zip' }));
    } catch (e) {
      messages = [`Les PDF n'ont pas pu être créés : ${e instanceof Error ? e.message : String(e)}`];
    } finally {
      zipEnCours = false;
    }
  }

  const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  let voirJustes = $state(false);

  /** Lignes d'écriture lisibles : « Débit Banque (1020) · Crédit Ventes (3200) · 1'000.00 ». */
  /** Aides au bouclement consultées par l'élève (information, sans effet sur les points). */
  /** Entraînement : essais faux et solution vue pour une opération (audit du 24.11.2026). */
  function texteTentatives(copie: { suivi?: Record<string, { essais: number; solutionVue: boolean }> }, piece: string): string {
    const t = copie.suivi?.[piece];
    if (!t || (!t.essais && !t.solutionVue)) return '';
    const essais = t.essais ? `${t.essais} essai${t.essais > 1 ? 's' : ''} faux` : '';
    return [essais, t.solutionVue ? 'solution vue' : ''].filter(Boolean).join(' · ');
  }

  function texteAides(copie: Copie): string {
    const aides = copie.suivi?.[PIECE_BOUCLEMENT]?.aides ?? {};
    const parties = Object.entries(aides)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([piece, n]) => `${piece} ${n >= 2 ? 'règle et comptes' : 'règle'}`);
    return parties.length ? `Aide consultée : ${parties.join(', ')}` : '';
  }

  function lisibles(lignes: LigneEcriture[], copie: Copie): string[] {
    const nom = new Map(copie.dossier.plan.map((c) => [c.numero, c.intitule]));
    const cpt = (n: string) => `${nom.get(n) ?? n} (${n})`;
    return lignes.map((l) =>
      [l.debit ? `D ${cpt(l.debit)}` : '', l.credit ? `C ${cpt(l.credit)}` : '', formatMontant(l.montant)].filter(Boolean).join(' · '),
    );
  }
</script>

<section class="carte">
  <h2>Correction des copies</h2>
  <div class="corps-carte barre">
    <button class="btn btn-principal" onclick={importer}>Importer des copies…</button>
    <label>
      <span class="discret">Exercice (reconnu d'après les copies)</span>
      <select class="champ" bind:value={exerciceId} onchange={changerExercice}>
        <option value="">Choisissez un exercice…</option>
        {#each disponibles as e}<option value={e.id}>{e.titre}</option>{/each}
      </select>
    </label>
  </div>
  {#if lignes.length}
    <div class="corps-carte barre exports" role="group" aria-label="Résultats et retours">
      <button class="btn" onclick={exporterCsv}>Exporter les résultats (CSV)</button>
      <button class="btn" disabled={pdfEnCours} onclick={exporterPdf}>{pdfEnCours ? 'Création du PDF…' : 'Copies corrigées (PDF)'}</button>
      <button class="btn" disabled={zipEnCours} onclick={exporterPdfEleves}>{zipEnCours ? 'Création des PDF…' : 'Un PDF par élève (ZIP)'}</button>
      <label class="petit case"><input type="checkbox" bind:checked={avecCorrigeEleves} /> avec le corrigé</label>
      <button class="btn" disabled={retourEnCours} onclick={rendreCopies}>{retourEnCours ? 'Création…' : 'Rendre les copies (ZIP)'}</button>
      <label class="petit case"><input type="checkbox" bind:checked={avecSolutionsRetour} /> avec les solutions</label>
    </div>
  {/if}
  <p class="discret petit aide">
    Choisissez les fichiers reçus, ou l'archive ZIP du devoir Classroom : l'exercice est reconnu et les copies sont corrigées.
    Elles restent dans cette page, ni enregistrées ni envoyées en ligne.
  </p>
  {#if exercice}
    <p class="petit aide codes-papier">
      Énoncé sur papier : les élèves tapent <b class="num">{codeExercice(exercice, 'fourni')}</b> (bilan d'ouverture fourni
      par le logiciel) ou <b class="num">{codeExercice(exercice, 'saisi')}</b> (bilan d'ouverture à saisir). Leurs copies
      se corrigent ici, pièce par pièce ; l'ouverture saisie est comparée, sans points. En évaluation, les mêmes codes
      précédés de EVAL- (énoncé imprimé avec « Énoncé d'évaluation »).
    </p>
  {/if}
</section>

{#if messages.length}
  <div class="info messages"><ul>{#each messages as m}<li>{m}</li>{/each}</ul></div>
{/if}

{#if exercice && lignes.length === 0}
  <p class="vide carte">Aucune copie importée pour cet exercice.</p>
{/if}

{#if lignes.length}
  <section class="carte">
    <h2>Résultats · {lignes.length} copie{lignes.length > 1 ? 's' : ''} · moyenne {moyenne.toFixed(2)}</h2>
    <table>
      <thead>
        <tr>
          <th>Élève</th>
          <th style="width:90px">Classe</th>
          <th class="montant" style="width:110px">Points</th>
          <th class="montant" style="width:70px">Note</th>
          {#if avecSorties}<th style="width:260px">Sorties de la page</th>{/if}
          <th style="width:110px"><span class="sr-only">Détail</span></th>
        </tr>
      </thead>
      <tbody>
        {#each lignes as l, i (l.cle)}
          <tr class:zebre={i % 2 === 1}>
            <td>
              {l.copie.eleve.nom} {l.copie.eleve.prenom}
              {#each alertes.get(l.cle) ?? [] as a}<span class="alerte-copie">{a}</span>{/each}
            </td>
            <td>{l.copie.eleve.classe}</td>
            <td class="montant">{fmt(l.correction.points)} / {fmt(l.correction.max)}</td>
            <td class="montant"><b>{l.correction.note.toFixed(1)}</b></td>
            {#if avecSorties}
              <td>
                {#if nonSurveillee(l.copie)}
                <span class="sorties avec">Non surveillée</span>
                <span class="detail-sorties">Code tapé sans EVAL- : la copie a été faite comme un entraînement.</span>
                {:else}
                <span class="sorties" class:avec={!!l.copie.sorties?.length} class:inconnu={!l.copie.sorties}>{resumeSorties(l.copie.sorties)}</span>
                {#if l.copie.sorties?.length}<span class="detail-sorties">{detailSorties(l.copie.sorties)}</span>
                {:else if !l.copie.sorties}<span class="detail-sorties">Copie faite avec une version précédente du logiciel.</span>{/if}
                {#if l.copie.suiviPartiel}<span class="detail-sorties">Suivi partiel : copie reprise d'une version précédente du logiciel, le début du travail n'a pas été suivi.</span>{/if}
                {/if}
              </td>
            {/if}
            <td class="actions">
              <button class="btn-lien" onclick={() => (detail = detail === l.cle ? null : l.cle)}>
                {detail === l.cle ? 'Masquer' : 'Détail'}
              </button>
            </td>
          </tr>
          {#if detail === l.cle}
            <tr>
              <td colspan={avecSorties ? 6 : 5} class="detail">
                <table>
                  <tbody>
                    <tr>
                      <td colspan="4" class="options">
                        <label><input type="checkbox" bind:checked={voirJustes} /> Montrer aussi les écritures des opérations justes</label>
                      </td>
                    </tr>
                    {#if l.copie.annees?.length}
                      <tr>
                        <td colspan="4" class="hors-enonce">L'élève a aussi ouvert {l.copie.annees.length > 1 ? 'les exercices' : "l'exercice"} {l.copie.annees.map((a) => a.fin.slice(0, 4)).join(', ')} ({l.copie.annees.reduce((t, a) => t + a.ecritures.filter((e) => !e.automatique).length, 0)} écriture{l.copie.annees.reduce((t, a) => t + a.ecritures.filter((e) => !e.automatique).length, 0) > 1 ? 's' : ''}). La correction porte sur l'exercice de l'énoncé.</td>
                      </tr>
                    {/if}
                    {#if l.correction.piecesHorsEnonce.length}
                      <tr>
                        <td colspan="4" class="hors-enonce">
                          <b>{l.correction.piecesHorsEnonce.length > 1 ? 'Pièces hors énoncé' : 'Pièce hors énoncé'} : {l.correction.piecesHorsEnonce.join(', ')}.</b>
                          L'élève a saisi {l.correction.piecesHorsEnonce.length > 1 ? 'des écritures sous des numéros qui ne sont pas ceux' : "une écriture sous un numéro qui n'est pas celui"} d'une opération : elles comptent dans ses comptes, mais ne sont rattachées à aucune opération et ne sont pas corrigées.
                        </td>
                      </tr>
                    {/if}
                    {#each l.correction.operations as o}
                      <tr>
                        <td class="num" style="width:40px">{o.piece}</td>
                        <td>{texteOp(o.piece)}</td>
                        <td style="width:220px" class:faux={o.diagnostic !== 'juste'}>
                          {LIBELLES_DIAGNOSTIC[o.diagnostic]}
                          {#if o.piece === PIECE_BOUCLEMENT && texteAides(l.copie)}<div class="aides-vues">{texteAides(l.copie)}</div>{/if}
                          {#if texteTentatives(l.copie, o.piece)}<div class="aides-vues">{texteTentatives(l.copie, o.piece)}</div>{/if}
                          {#if historiqueDePiece(l.copie.historique, o.piece).length > 1}<div class="aides-vues">Historique : {resumeHistorique(historiqueDePiece(l.copie.historique, o.piece), (iso) => dateHeure(iso).slice(-5))}</div>{/if}
                        </td>
                        <td class="montant" style="width:80px">{fmt(o.points)} / {fmt(o.max)}</td>
                      </tr>
                      {@const aj = ajustementsDe(l.copie)[o.piece]}
                      <tr class="ajustement" class:ajuste={aj?.points !== undefined}>
                        <td></td>
                        <td colspan="3">
                          <div class="ligne-ajustement">
                            <label>
                              <span class="discret petit">Points accordés</span>
                              <input class="champ num points-accordes" inputmode="decimal" aria-label={`Points accordés, opération ${o.piece}`}
                                value={aj?.points !== undefined ? fmt(aj.points) : ''} placeholder={fmt((o as { calcules?: number }).calcules ?? o.points)}
                                onchange={(e) => {
                                  const t = (e.currentTarget as HTMLInputElement).value.trim().replace(',', '.');
                                  ajuster(l.copie, o.piece, { points: t === '' ? null : pointsAccordes(Number(t), o.max) });
                                }} />
                            </label>
                            <label class="commentaire">
                              <span class="discret petit">Commentaire pour l'élève</span>
                              <input class="champ" aria-label={`Commentaire, opération ${o.piece}`} value={aj?.commentaire ?? ''}
                                onchange={(e) => ajuster(l.copie, o.piece, { commentaire: (e.currentTarget as HTMLInputElement).value })} />
                            </label>
                            {#if aj?.points !== undefined}<button class="btn-lien" onclick={() => ajuster(l.copie, o.piece, { points: null })}>Revenir au calcul ({fmt((o as { calcules?: number }).calcules ?? o.points)})</button>{/if}
                          </div>
                        </td>
                      </tr>
                      {#if voirJustes || o.diagnostic !== 'juste'}
                        {@const cmp = comparaisonOperation(exercice!, l.copie.dossier, o.piece)}
                        <tr class="comparaison">
                          <td></td>
                          <td colspan="3">
                            <div class="cote-a-cote">
                              <div>
                                <div class="etiquette">Écritures de l'élève</div>
                                {#each lisibles(cmp.eleve, l.copie) as t}<div class="ligne-ecr">{t}</div>{:else}<div class="discret">Aucune écriture.</div>{/each}
                              </div>
                              <div>
                                <div class="etiquette">Corrigé</div>
                                {#each lisibles(cmp.corrige, l.copie) as t}<div class="ligne-ecr">{t}</div>{/each}
                              </div>
                            </div>
                          </td>
                        </tr>
                      {/if}
                    {/each}
                  </tbody>
                </table>
              </td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
  </section>

  <section class="carte">
    <h2>Bilan de la classe par notion</h2>
    <p class="discret petit aide-bilan">
      Chaque opération est rattachée à une notion du cours d'après les comptes du corrigé. « À reprendre » : élèves sous
      50 % de réussite sur la notion. L'erreur typique la plus fréquente dit ce que les élèves ont confondu.
    </p>
    <table>
      <thead>
        <tr>
          <th>Notion</th>
          <th style="width:170px">Réussite</th>
          <th style="width:260px">À reprendre</th>
          <th style="width:320px">Erreur typique la plus fréquente</th>
        </tr>
      </thead>
      <tbody>
        {#each parNotion as n, i (n.notion.id)}
          {@const pc = Math.round((n.reussites / n.total) * 100)}
          <tr class:zebre={i % 2 === 1}>
            <td><b>{n.notion.titre}</b><div class="discret petit">Opérations {n.pieces.join(', ')}</div></td>
            <td>
              <div class="reussite"><span class="num">{n.reussites} / {n.total}</span> <span class="discret">({pc} %)</span></div>
              <span class="jauge" aria-hidden="true"><i class:faible={pc < 50} style:width={`${pc}%`}></i></span>
            </td>
            <td>{#if n.aReprendre.length === 0}<span class="ok">Personne</span>{:else}{n.aReprendre.join(', ')}{/if}</td>
            <td>
              {#if n.erreurFrequente}
                <details class="erreur">
                  <summary>{n.erreurFrequente.explication} <span class="discret">({n.erreurFrequente.eleves.length})</span></summary>
                  <div class="eleves">{n.erreurFrequente.eleves.join(', ')}</div>
                </details>
              {:else}<span class="discret">Aucune</span>{/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>

  <section class="carte">
    <header class="tete-bilan">
      <h2>Bilan de la classe par opération</h2>
      <div class="segments" role="group" aria-label="Ordre des opérations">
        <button aria-pressed={ordre === 'reprendre'} onclick={() => (ordre = 'reprendre')}>À reprendre d'abord</button>
        <button aria-pressed={ordre === 'enonce'} onclick={() => (ordre = 'enonce')}>Ordre de l'énoncé</button>
      </div>
    </header>
    <p class="discret petit aide-bilan">
      Pour chaque erreur, ouvrez la liste des élèves concernés pour former des groupes de remédiation. La faute commune est
      l'écriture fausse saisie à l'identique par au moins deux élèves.
    </p>
    <table>
      <thead>
        <tr>
          <th style="width:50px">N°</th>
          <th>Opération</th>
          <th style="width:170px">Réussite</th>
          <th style="width:360px">Erreurs</th>
        </tr>
      </thead>
      <tbody>
        {#each stats as s, i (s.piece)}
          {@const pc = Math.round(taux(s) * 100)}
          <tr class:zebre={i % 2 === 1}>
            <td class="num">{s.piece}</td>
            <td>
              {texteOp(s.piece)}
              {#if s.fauteCommune && copieRef}
                <div class="faute-commune">
                  <b>Faute commune ({s.fauteCommune.eleves.length} élèves) :</b>
                  {#each lisibles(s.fauteCommune.lignes, copieRef) as t}<div class="ligne-ecr">{t}</div>{/each}
                </div>
              {/if}
            </td>
            <td>
              <div class="reussite"><span class="num">{s.reussites} / {s.total}</span> <span class="discret">({pc} %)</span></div>
              <span class="jauge" aria-hidden="true"><i class:faible={pc < 50} style:width={`${pc}%`}></i></span>
            </td>
            <td>
              {#if s.erreurs.length === 0}<span class="ok">Aucune erreur</span>{/if}
              {#each s.erreurs as e}
                <details class="erreur">
                  <summary>{LIBELLES_DIAGNOSTIC[e.diagnostic]} <span class="discret">({e.eleves.length})</span></summary>
                  <div class="eleves">{e.eleves.join(', ')}</div>
                </details>
              {/each}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
{/if}

<style>
  section { margin-bottom: 16px; }
  .barre { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
  .barre label { display: flex; flex-direction: column; gap: 4px; min-width: min(360px, 100%); }
  .barre label.case { flex-direction: row; align-items: center; min-width: 0; min-height: var(--h-cible); }
  .petit { font-size: var(--t-12); }
  .aide { padding: 0 14px 12px; margin: 0; }
  .ligne-ajustement { display: flex; gap: var(--e-3); align-items: flex-end; flex-wrap: wrap; }
  .ligne-ajustement label { display: flex; flex-direction: column; gap: 2px; }
  .ligne-ajustement .commentaire { flex: 1; min-width: 220px; }
  .points-accordes { width: 80px; }
  tr.ajustement.ajuste td { background: var(--c-orange-doux); }
  .messages { margin-bottom: 16px; }
  .messages ul { margin: 0; padding-left: 18px; }
  .actions { text-align: right; }
  .detail { background: var(--c-fond-2); padding: 6px 14px 10px; }
  .detail td { background: none; }
  .faux { color: var(--c-erreur); font-weight: bold; }
  .options { padding: 4px 0 8px; font-size: var(--t-12); }
  .comparaison td { padding-top: 0; padding-bottom: 10px; }
  .cote-a-cote { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: var(--t-12); }
  .etiquette { font-weight: bold; color: var(--c-structure); margin-bottom: 2px; }
  .ligne-ecr { font-variant-numeric: tabular-nums; }
  .hors-enonce { color: var(--c-alerte-texte); font-size: var(--t-13); padding: 6px 0; }
  .aides-vues { font-weight: normal; font-size: var(--t-12); color: var(--c-texte-2); }
  .tete-bilan { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
  .aide-bilan { margin: 0; padding: 10px 18px 0; }
  .faute-commune { margin-top: 6px; padding: 6px 10px; border-left: 3px solid var(--c-avert-trait); background: var(--c-alerte-fond); font-size: var(--t-12); border-radius: var(--r-1); }
  .reussite { margin-bottom: 4px; }
  .jauge { display: flex; height: 6px; border-radius: var(--r-1); background: var(--c-bordure-3); overflow: hidden; }
  .jauge i { display: block; height: 100%; background: var(--c-ok); }
  .jauge i.faible { background: var(--c-avert-trait); }
  .erreur summary { cursor: pointer; }
  .erreur + .erreur { margin-top: 3px; }
  .eleves { font-size: var(--t-12); color: var(--c-texte-2); padding: 2px 0 4px 14px; }
  .sorties { display: inline-block; font-size: var(--t-12); font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--c-succes-fond); color: var(--c-succes); }
  .sorties.avec { background: var(--c-avert-fond); color: var(--c-avert); }
  .sorties.inconnu { background: var(--c-bleu-doux); color: var(--c-structure); }
  .detail-sorties { display: block; margin-top: 4px; font-size: var(--t-12); color: var(--c-texte-2); }
  .alerte-copie { display: block; font-size: var(--t-12); color: var(--c-alerte-texte); }
</style>
