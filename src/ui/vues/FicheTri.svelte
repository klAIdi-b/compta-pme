<!--
  Tri des pièces (« Comme en entreprise », demande de l'enseignant du 01.12.2026) : la boîte de pièces arrive en vrac.
  Pour chacune, l'élève décide : à comptabiliser, doublon, dépense privée payée hors de l'entreprise, déjà comptabilisée
  l'année précédente, ou rien à comptabiliser (offre, bulletin de livraison). En entraînement, un choix faux reçoit un
  indice et « Voir la solution » ; un choix juste est expliqué ; le journal s'ouvre quand toutes les pièces sont bien
  triées, et le tri se fige alors.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { choixTri, etatTri, INDICES_TRI, LIBELLES_TRI, MOTIFS_TRI, triTermine } from '../../engine/tri';
  import { avecCorrection } from '../avancement';
  import { dt, m } from '../format';
  import PieceVue from '../composants/PieceVue.svelte';

  const pieces = $derived(etat.exercice.parametres.tri ?? []);
  const session = etat.session!;
  if (!session.fiches.tri) session.fiches.tri = {};
  const saisies = session.fiches.tri;
  const entrainement = $derived(etat.retour);
  const ferme = $derived(etat.verrouille);
  const e = $derived(etatTri(pieces, saisies));
  const termine = $derived(triTermine(pieces, saisies, avecCorrection(session) && !ferme));
  /** En entraînement, le tri juste se fige : le changer refermerait le journal. */
  const fige = $derived(ferme || (entrainement && termine));

  /** Montant principal d'une pièce, pour la reconnaître dans la liste. */
  const montantDe = (p: (typeof pieces)[number]) => {
    const t = p.piece.totaux.find((x) => x.fort) ?? p.piece.totaux[0];
    return t ? m(t.montant) : '';
  };
  const solutionVue = (n: string) => saisies[`solution:${n}`] === '1';
</script>

<div class="titre">
  <h1>Tri des pièces</h1>
  <span class="sous">La boîte de pièces du mois : décidez ce que devient chacune avant de comptabiliser</span>
</div>

<p class="consigne">
  Ouvrez chaque pièce et choisissez ce qu'elle devient. Seules les pièces « À comptabiliser » passeront au journal, avec
  leur numéro de la boîte comme numéro de pièce.
</p>

<ol class="liste">
  {#each pieces as p (p.numero)}
    {@const choix = choixTri(saisies, p.numero)}
    {@const juste = entrainement && choix !== '' && choix === p.attendu}
    {@const faux = entrainement && choix !== '' && choix !== p.attendu}
    <li class="carte piece" class:juste class:faux>
      <details>
        <summary>
          <span class="num">Pièce {p.numero}</span>
          <span class="titre-piece">{p.piece.titre} · {p.piece.emetteur.nom}</span>
          <span class="discret petit">{dt(p.date)}{montantDe(p) ? ` · ${montantDe(p)}` : ''}</span>
        </summary>
        <div class="apercu"><PieceVue piece={p.piece} /></div>
      </details>
      <div class="decision">
        <label for={`tri-${p.numero}`}>Cette pièce :</label>
        <select id={`tri-${p.numero}`} class="champ" aria-label={`Pièce ${p.numero} : décision`} disabled={fige} bind:value={saisies[`tri:${p.numero}`]}>
          <option value="">Choisir…</option>
          {#each MOTIFS_TRI as motif (motif)}<option value={motif}>{LIBELLES_TRI[motif]}</option>{/each}
        </select>
        {#if juste}<span class="statut juste-texte">{solutionVue(p.numero) ? 'Juste avec la solution' : 'Juste'}</span>{:else if faux}<span class="statut faux-texte">À revoir</span>{/if}
      </div>
      {#if juste}
        <p class="explication petit">{p.explication}</p>
      {:else if faux}
        <p class="indice petit">Indice : {INDICES_TRI[p.attendu]}</p>
        {#if solutionVue(p.numero)}
          <p class="explication petit"><strong>Solution : {LIBELLES_TRI[p.attendu]}.</strong> {p.explication}</p>
        {:else}
          <button class="btn btn-petit" onclick={() => (saisies[`solution:${p.numero}`] = '1')}>Voir la solution</button>
        {/if}
      {/if}
    </li>
  {/each}
</ol>

<div class="bilan">
  <p class="discret" role="status">
    {e.choisis} pièce{e.choisis > 1 ? 's' : ''} triée{e.choisis > 1 ? 's' : ''} sur {e.total}{#if entrainement && e.choisis > 0}, dont {e.justes} bien triée{e.justes > 1 ? 's' : ''}{/if}.
  </p>
  {#if termine}
    <p class="message succes" role="status">Le tri est terminé : comptabilisez maintenant les pièces retenues.</p>
    <button class="btn btn-principal" onclick={() => etat.commencerSaisie()}>Passer au journal</button>
  {/if}
</div>

<style>
  .consigne { margin: 0 0 var(--e-3); max-width: 78ch; }
  .liste { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--e-2); }
  .piece { padding: var(--e-2) var(--e-3); border-left: 4px solid var(--c-bordure-2); }
  .piece.juste { border-left-color: var(--c-succes); }
  .piece.faux { border-left-color: var(--c-erreur); }
  summary { cursor: pointer; min-height: var(--h-cible); padding-block: var(--e-1); }
  summary > span + span { margin-left: var(--e-2); }
  .num { font-weight: 650; color: var(--c-encre); }
  .apercu { margin: var(--e-2) 0; max-width: 640px; }
  .decision { display: flex; gap: var(--e-2); align-items: center; flex-wrap: wrap; margin-top: var(--e-2); }
  .decision select { min-width: min(100%, 360px); }
  .statut { font-weight: 600; font-size: var(--t-13); }
  .juste-texte { color: var(--c-succes); }
  .faux-texte { color: var(--c-erreur); }
  .explication, .indice { margin: var(--e-1) 0 0; color: var(--c-texte-2); }
  .indice + .btn { margin-top: var(--e-1); }
  .petit { font-size: var(--t-12); }
  .bilan { margin-top: var(--e-4); display: grid; gap: var(--e-2); justify-items: start; }
  .bilan .message { margin: 0; }
</style>
