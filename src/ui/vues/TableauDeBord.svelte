<script lang="ts">
  import { dialogue } from '../dialogue.svelte';
  import { etat } from '../etat.svelte';
  import { couperTitre } from '../titre';
  import { LIBELLES_ANNEE, LIBELLES_MODE, LIBELLES_PARCOURS, operationsSaisies, parcoursDe } from '../../engine/exercice';
  import { balance } from '../../engine/ledger';
  import { dt } from '../format';
  import { corrigerCopie } from '../../engine/notation';
  import { vueEleve } from '../modes';
  import { LIBELLES_DIAGNOSTIC } from '../../engine/correction';
  import { PIECE_BOUCLEMENT } from '../../engine/correction-bouclement';
  import { formatMontant } from '../../engine/money';
  import { dateHeure } from '../format';
  import { triTermine } from '../../engine/tri';
  import { avecCorrection, exerciceFini, ficheOuvertureFaite } from '../avancement';
  import FinExercice from '../composants/FinExercice.svelte';
  import { sortiesSuivies } from '../sorties';

  const s = $derived(etat.session!);
  const saisies = $derived(operationsSaisies(s.dossier).size);
  const total = $derived(s.exercice.operations.length);
  /** Exercice sans journal (fiche seule, par exemple un budget) : le bouton principal ouvre la fiche. */
  const premiereFiche = $derived(
    s.exercice.parametres.budget ? [{ vue: 'budget' as const, libelle: 'Budget' }]
      : s.exercice.parametres.facturation ? [{ vue: 'facturation' as const, libelle: 'Facturation' }]
        : s.exercice.parametres.ficheBilanOuverture ? [{ vue: 'bilanOuverture' as const, libelle: "Bilan d'ouverture" }] : [],
  );
  /** Boîte de pièces (« Comme en entreprise ») : on trie d'abord, on comptabilise ensuite. */
  const triAFaire = $derived(vueEleve(etat.genre) && !!s.exercice.parametres.tri?.length && !triTermine(s.exercice.parametres.tri, s.fiches.tri, avecCorrection(s) && !etat.verrouille));
  /** Fiche « Bilan d'ouverture » demandée avant le journal : tant que rien n'est saisi, le bouton principal l'ouvre. */
  const ficheAvantJournal = $derived(total > 0 && !!s.exercice.parametres.ficheBilanOuverture && saisies === 0 && !ficheOuvertureFaite(s));
  /** Fin de l'exercice ; la formative a sa propre fin (« Terminer et voir la correction »), une copie rendue aussi. */
  const fini = $derived(s.exercice.mode !== 'formative' && !etat.verrouille && exerciceFini(s));
  const paragraphes = $derived(
    (s.exercice.situation ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
  );

  /** Évaluation formative : correction à la fin, note indicative (barème de l'exercice). */
  const formative = $derived(s.exercice.mode === 'formative' && vueEleve(etat.genre) && (s.exercice.corrige?.length ?? 0) > 0);
  const resultat = $derived(formative && s.formativeTerminee ? corrigerCopie(s.exercice, s.dossier, s.fiches) : null);
  const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  async function terminer() {
    if (!(await dialogue.demander({ titre: "Terminer l'évaluation formative ?", texte: ["La saisie sera fermée et la correction s'affichera.", 'Vous ne pourrez plus modifier vos écritures.'], confirmer: 'Voir la correction', annuler: 'Continuer la saisie' }))) return;
    s.formativeTerminee = true;
    s.absentDepuis = null;
  }

  async function recommencer() {
    if (await dialogue.demander({ titre: "Recommencer l'exercice ?", texte: ['Toutes vos écritures seront effacées.'], confirmer: 'Tout effacer et recommencer', danger: true })) etat.recommencer();
  }
  /** Évaluation : l'élève est prévenu du suivi des sorties de la page ; il peut passer en plein écran (02.12.2026). */
  const suivi = $derived(sortiesSuivies(s, etat.genre));
  let pleinEcranActif = $state(typeof document !== 'undefined' && !!document.fullscreenElement);
  $effect(() => {
    const maj = () => (pleinEcranActif = !!document.fullscreenElement);
    document.addEventListener('fullscreenchange', maj);
    return () => document.removeEventListener('fullscreenchange', maj);
  });
  const pleinEcranPossible = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;
  async function passerEnPleinEcran() {
    try {
      await document.documentElement.requestFullscreen();
      s.pleinEcran = true;
    } catch {
      // Refusé par le navigateur : l'évaluation continue sans plein écran.
    }
  }
  /** Le nom de l'entreprise est déjà le titre de la page : seul le sujet suit (30.12.2026). */
  const sujet = $derived(couperTitre(s.exercice.titre)[1] || (s.exercice.titre === s.dossier.raisonSociale ? '' : s.exercice.titre));

  // L'accueil s'ouvre par-dessus le travail en cours : rien n'est effacé tant qu'un autre exercice n'est pas commencé.
  function quitter() {
    etat.allerAccueil();
  }
</script>

<section class="mission">
  <h1><span class="surtitre etiquette etiquette-jaune">Votre mission</span>{s.dossier.raisonSociale}</h1>
  <p class="sous-titre">{s.exercice.papier ? `Énoncé sur papier${s.exercice.papier.code ? ` · code ${s.exercice.papier.code}` : ''} · ${LIBELLES_ANNEE[s.exercice.niveau]}${s.exercice.mode === 'evaluation' ? ' · Évaluation' : ''}` : `${sujet ? `${sujet} · ` : ''}${LIBELLES_PARCOURS[parcoursDe(s.exercice)]} · ${LIBELLES_MODE[s.exercice.mode]}`}</p>
  <!-- Exercice terminé : la suite d'abord ; la situation reste dans « Énoncé complet » du journal. -->
  {#if paragraphes.length && !fini}
    <p class="accroche">{paragraphes[0]}</p>
    {#if paragraphes.length > 1}
      <details class="suite">
        <summary>Lire toute la situation</summary>
        {#each paragraphes.slice(1) as p}<p>{p}</p>{/each}
      </details>
    {/if}
  {/if}
  {#if suivi}
    <div class="info suivi-sorties">
      <b>Restez sur cette page pendant l'évaluation.</b>
      Chaque fois que vous quittez la page (autre onglet, autre fenêtre, autre application{s.pleinEcran ? ', plein écran quitté' : ''}), l'heure et la durée sont notées dans votre copie, et votre enseignant les verra.
      La théorie, Apprendre et vos autres dossiers restent fermés jusqu'à la fin de l'évaluation.
      {#if pleinEcranPossible && !pleinEcranActif}
        <div class="actions-suivi">
          <button class="btn" type="button" onclick={passerEnPleinEcran}>{s.pleinEcran ? 'Revenir en plein écran' : 'Travailler en plein écran'}</button>
          {#if !s.pleinEcran}<span class="discret">Conseillé : en plein écran, rien ne vous distrait. Le quitter compte ensuite comme une sortie.</span>{/if}
        </div>
      {/if}
    </div>
  {:else if s.evaluationRendue && vueEleve(etat.genre)}
    <div class="info suivi-sorties" role="status">
      <b>Évaluation terminée.</b>
      Votre copie ne peut plus être modifiée. La théorie, Apprendre et vos autres dossiers sont de nouveau ouverts.
    </div>
  {/if}
</section>

{#if s.retour}
  {@const r = s.retour}
  {@const nomCompte = (n: string | null) => (n ? (s.dossier.plan.find((c) => c.numero === n)?.intitule ?? n) : '')}
  <!-- Copie corrigée rendue par l'enseignant (phase V3, écran V3.5 de la maquette validée le 27.11.2026). -->
  <section class="carte retour" aria-labelledby="titre-retour">
    <div class="corps-carte">
      <p class="surtitre-retour">Copie corrigée par votre enseignant{r.corrigeLe ? ` · ${dateHeure(r.corrigeLe)}` : ''}</p>
      <div class="ligne-retour">
        <h2 id="titre-retour">Note {fmt(r.note).replace('.', ',')}</h2>
        <span class="discret num">{fmt(r.points).replace('.', ',')} / {fmt(r.max).replace('.', ',')} points</span>
      </div>
      <p class="discret">
        {r.operations.filter((o) => o.diagnostic === 'juste').length} sur {r.operations.length} justes
        {#if r.operations.some((o) => o.commentaire)} · {r.operations.filter((o) => o.commentaire).length} commentaire{r.operations.filter((o) => o.commentaire).length > 1 ? 's' : ''} de votre enseignant{/if}
      </p>
    </div>
    <table class="empile tableau-retour">
      <thead><tr><th>Pièce</th><th>Opération</th><th>Statut</th><th class="montant">Points</th></tr></thead>
      <tbody>
        {#each r.operations as o (o.piece)}
          <tr>
            <td data-etiquette="Pièce" class="num">{o.piece === PIECE_BOUCLEMENT ? 'B' : o.piece}</td>
            <td data-etiquette="Opération">{o.piece === PIECE_BOUCLEMENT ? 'Écritures de bouclement' : o.texte}</td>
            <td data-etiquette="Statut" class:juste={o.diagnostic === 'juste'} class:faux={o.diagnostic !== 'juste'}>{o.diagnostic === 'juste' ? 'Juste' : o.points > 0 ? 'Points partiels' : LIBELLES_DIAGNOSTIC[o.diagnostic]}</td>
            <td data-etiquette="Points" class="montant num">{fmt(o.points).replace('.', ',')} / {fmt(o.max).replace('.', ',')}</td>
          </tr>
          {#if o.commentaire || o.solution}
            <tr class="note-retour">
              <td colspan="4" class="libre">
                {#if o.commentaire}<div><b>Commentaire :</b> {o.commentaire}</div>{/if}
                {#if o.solution}<div><b>Solution :</b> {o.solution.map((l) => [l.debit ? `${nomCompte(l.debit)} au débit` : '', l.credit ? `${nomCompte(l.credit)} au crédit` : '', formatMontant(l.montant)].filter(Boolean).join(' · ')).join(' ; ')}</div>{/if}
              </td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
    <div class="corps-carte"><button class="btn" onclick={() => etat.aller('journal')}>Revoir dans le journal</button></div>
  </section>
{/if}

{#if formative}
  <section class="carte formative">
    <h2>Évaluation formative</h2>
    <div class="corps-carte">
      {#if resultat}
        <p class="note">Note indicative : <b class="num">{resultat.note.toFixed(1)}</b> <span class="discret">({fmt(resultat.points)} / {fmt(resultat.max)} points)</span></p>
        <p>
          {resultat.operations.filter((o) => o.diagnostic === 'juste').length} opération{resultat.operations.filter((o) => o.diagnostic === 'juste').length > 1 ? 's' : ''}
          juste{resultat.operations.filter((o) => o.diagnostic === 'juste').length > 1 ? 's' : ''} sur {resultat.operations.length}.
          Cette note n'est pas transmise : elle vous aide à savoir où vous en êtes.
        </p>
        <div class="actions"><button class="btn btn-principal" onclick={() => etat.aller('journal')}>Voir la correction dans le journal<span class="fleche" aria-hidden="true">→</span></button></div>
      {:else}
        <p>Aucun retour n'est donné pendant la saisie. Quand vous avez terminé, cliquez sur « Terminer » : vous verrez ce qui est juste ou à revoir, les solutions et une note indicative.</p>
        <div class="actions"><button class="btn btn-principal" onclick={terminer}>Terminer et voir la correction<span class="fleche" aria-hidden="true">→</span></button></div>
      {/if}
    </div>
  </section>
{/if}

{#if fini}<FinExercice />{/if}

<section class="carte demarrer">
  <div class="demarrer-corps">
    <div class="demarrer-texte">
      <h2>{s.dossier.debut === s.exercice.debut ? 'Ce qui vous est demandé' : 'Exercice suivant'}</h2>
      {#if s.dossier.debut === s.exercice.debut}
        <p>{s.exercice.introduction}</p>
        {#if total > 0 && !triAFaire}
          <div class="progression" aria-label="Avancement du journal">
            <div class="jauge"><span style:width={`${Math.round((saisies / total) * 100)}%`}></span></div>
            <span><b class="num">{saisies}</b> opération{saisies > 1 ? 's' : ''} sur <span class="num">{total}</span> saisie{saisies > 1 ? 's' : ''} · balance {balance(s.dossier).equilibree ? 'équilibrée' : 'non équilibrée'}</span>
          </div>
        {/if}
      {:else}
        <p>
          L'exercice {dt(s.exercice.debut).slice(6)} est bouclé et archivé. Vous travaillez sur l'exercice suivant
          ({dt(s.dossier.debut)} – {dt(s.dossier.fin)}), ouvert avec le bilan de clôture. L'énoncé ne contient pas
          d'opération pour cet exercice.
        </p>
      {/if}
    </div>
    <div class="demarrer-action">
      {#if fini}
        <!-- La suite est proposée par « Exercice terminé », juste au-dessus. -->
      {:else if s.exercice.papier}
        {#if Object.keys(s.exercice.ouvertureActif).length === 0}
          <button class="btn btn-principal btn-grand" onclick={() => etat.aller('ouverture')}>Saisir le bilan d'ouverture<span class="fleche" aria-hidden="true">→</span></button>
        {:else}
          <button class="btn btn-principal btn-grand" onclick={() => etat.aller('journal')}>
            {s.dossier.ecritures.some((e) => !e.automatique) ? 'Continuer la saisie' : 'Commencer la saisie'}
          <span class="fleche" aria-hidden="true">→</span></button>
        {/if}
      {:else if triAFaire}
        <button class="btn btn-principal btn-grand" onclick={() => etat.aller('tri')}>{s.exercice.parametres.genreTri === 'factures' ? 'Contrôler les factures' : 'Trier les pièces'}<span class="fleche" aria-hidden="true">→</span></button>
      {:else if ficheAvantJournal}
        <button class="btn btn-principal btn-grand" onclick={() => etat.aller('bilanOuverture')}>Commencer par le bilan d'ouverture<span class="fleche" aria-hidden="true">→</span></button>
      {:else if total > 0}
        <button class="btn btn-principal btn-grand" onclick={() => etat.commencerSaisie()}>
          {s.dossier.ecritures.some((e) => !e.automatique) ? 'Continuer la saisie' : 'Commencer la saisie'}
        <span class="fleche" aria-hidden="true">→</span></button>
      {:else}
        {#each premiereFiche as v}
          <button class="btn btn-principal btn-grand" onclick={() => etat.aller(v.vue)}>Ouvrir : {v.libelle}<span class="fleche" aria-hidden="true">→</span></button>
        {/each}
      {/if}
    </div>
  </div>
  <div class="options">
    <button class="btn-lien" onclick={() => (etat.visiteOuverte = true)}>Revoir la visite guidée</button>
    {#if !(etat.verrouille && s.exercice.mode === 'evaluation')}<button class="btn-lien" onclick={recommencer}>Recommencer l'exercice</button>{/if}
    {#if etat.genre === 'travail'}<button class="btn-lien" onclick={quitter}>Changer d'exercice</button>{/if}
  </div>
</section>

<style>
  .suivi-sorties { margin-top: var(--e-4); font-size: var(--t-14); }
  .suivi-sorties b { display: block; margin-bottom: 2px; }
  .actions-suivi { margin-top: var(--e-3); display: flex; gap: var(--e-2) var(--e-4); flex-wrap: wrap; align-items: center; }
  .retour { border-left: 4px solid var(--c-succes); margin-bottom: var(--e-4); }
  .surtitre-retour { margin: 0; font-size: var(--t-12); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--c-succes); }
  .ligne-retour { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-3); flex-wrap: wrap; margin-top: 4px; }
  .tableau-retour { width: 100%; }
  .tableau-retour .juste { color: var(--c-succes); font-weight: 600; }
  .tableau-retour .faux { color: var(--c-erreur); font-weight: 600; }
  .note-retour td { background: var(--c-info-fond); font-size: var(--t-13); }
  .mission { margin-bottom: 24px; max-width: 78ch; }
  .mission h1 { font-size: clamp(26px, 3vw, 34px); letter-spacing: -0.025em; }
  /* Surtitre en étiquette jaune penchée (charte du 10.12.2026), sur sa propre ligne dans le titre. */
  .surtitre { display: table; margin-bottom: 12px; letter-spacing: 0.06em; }
  .sous-titre { margin: 6px 0 0; color: var(--c-texte-2); }
  .accroche { font-size: var(--t-17); line-height: 1.6; margin: 16px 0 0; }
  .suite { margin-top: 10px; }
  .suite summary { cursor: pointer; color: var(--c-structure); font-weight: 600; }
  .suite p { line-height: 1.6; margin: 10px 0 0; white-space: pre-line; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
  .formative { border-left: 4px solid var(--c-structure); margin-bottom: 16px; }
  .formative p { margin: 0 0 8px; }
  .note { font-size: var(--t-17); }
  .demarrer-corps { display: flex; gap: 28px; align-items: center; justify-content: space-between; padding: 22px 24px; flex-wrap: wrap; }
  .demarrer-texte { flex: 1 1 380px; min-width: 0; }
  .demarrer-texte h2 { font-size: var(--t-17); margin-bottom: 8px; }
  .demarrer-texte p { margin: 0; line-height: 1.6; max-width: 75ch; color: var(--c-texte); }
  .progression { display: flex; flex-direction: column; gap: 6px; margin-top: 14px; color: var(--c-texte-2); font-size: var(--t-14); }
  .jauge { height: 10px; border-radius: var(--r-pilule); background: var(--c-bordure-3); overflow: hidden; max-width: 420px; }
  .jauge span { display: block; height: 100%; background: var(--c-debit); border-radius: var(--r-pilule); }
  .options { display: flex; gap: 20px; flex-wrap: wrap; padding: 12px 24px; border-top: 1px solid var(--c-bordure-3); background: var(--c-zebra); font-size: var(--t-14); }
  @media (max-width: 640px) { .demarrer-action, .demarrer-action .btn { width: 100%; } }
</style>
