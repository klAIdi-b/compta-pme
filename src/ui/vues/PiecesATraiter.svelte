<!--
  Module Facturation : pièces à traiter (maquette facturation-module.html validée le 30.11.2026, écran B).
  Les pièces du jour (courrier, e-mails, avis bancaires) : l'élève choisit ce qu'il faut faire de chacune (corrigé) et
  leur ordre de priorité ; seules les urgences sont corrigées (décision de l'enseignant du 30.11.2026).
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { controlerChamp } from '../../engine/champs';
  import { champsPieces, LIBELLES_ACTION_PIECE, saisiePieces, type ActionPiece, type ModuleFacturation } from '../../engine/documents-vente';

  const module: ModuleFacturation = etat.exercice.parametres.facturation!.module!;
  const pieces = module.pieces!;
  const fiche = etat.session!.fiches.facturation!;
  fiche.pieces ??= {};
  const saisie = fiche.pieces;
  const entrainement = $derived(etat.retour);
  const ferme = $derived(etat.verrouille);
  const ACTIONS = Object.keys(LIBELLES_ACTION_PIECE) as ActionPiece[];
  const champs = $derived(champsPieces(pieces));
  const verifie = $derived(saisie.verifie === '1');
  const complete = $derived(saisiePieces(pieces, saisie));
  function etatDe(cle: string): 'juste' | 'faux' | null {
    if (!entrainement || !verifie) return null;
    const ch = champs.find((x) => x.cle === cle);
    return ch ? (controlerChamp(ch, complete[cle]) ? 'juste' : 'faux') : null;
  }
  const aRevoir = $derived(entrainement && verifie ? champs.filter((x) => controlerChamp(x, complete[x.cle]) !== true) : []);
  let ouverte = $state<string | null>(null);
  // Urgence jugée fausse alors que des pièces n'ont pas de priorité : dire quoi corriger (sans révéler les actions).
  const sansPriorite = $derived(
    aRevoir.some((x) => x.cle.startsWith('u:')) ? pieces.filter((p) => !(saisie[`p:${p.numero}`] ?? '').trim()).map((p) => p.numero) : [],
  );
</script>

<p class="consigne">Le courrier, les e-mails et les avis de la banque du jour : pour chaque pièce, que faut-il faire, et dans quel ordre ? Ouvrez une pièce pour la lire.</p>

<section class="carte">
  <table>
    <thead><tr><th>N°</th><th>Pièce</th><th>Ce qu'il faut faire</th><th>Priorité (1 = d'abord)</th></tr></thead>
    <tbody>
      {#each pieces as p, i (p.numero)}
        {@const e = etatDe(`a:${p.numero}`)}
        {@const eu = etatDe(`u:${p.numero}`)}
        <tr class:zebre={i % 2 === 1}>
          <td class="nowrap num">{p.numero}</td>
          <td>
            {p.libelle}
            {#if p.texte}
              <button class="btn-lien" aria-expanded={ouverte === p.numero} onclick={() => (ouverte = ouverte === p.numero ? null : p.numero)}>{ouverte === p.numero ? 'Fermer' : 'Lire'}</button>
              {#if ouverte === p.numero}<p class="texte-piece">{p.texte}</p>{/if}
            {/if}
          </td>
          <td class:faux={e === 'faux'} class:juste={e === 'juste'}>
            <select class="champ" aria-label={`Pièce ${p.numero} : ce qu'il faut faire`} aria-invalid={e === 'faux'} disabled={ferme} bind:value={saisie[`a:${p.numero}`]}>
              <option value="">Choisir…</option>
              {#each ACTIONS as a}<option value={a}>{LIBELLES_ACTION_PIECE[a]}</option>{/each}
            </select>
            <span class="mention">{e === 'faux' ? 'À revoir' : e === 'juste' ? 'Juste' : ''}</span>
          </td>
          <td class:faux={eu === 'faux'} class:juste={eu === 'juste'}>
            <input class="champ num court" inputmode="numeric" aria-label={`Priorité de la pièce ${p.numero}`} aria-invalid={eu === 'faux'} disabled={ferme} bind:value={saisie[`p:${p.numero}`]} />
            <span class="mention">{eu === 'faux' ? 'À revoir' : eu === 'juste' ? 'Juste' : ''}</span>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>

<div class="actions">
  <button class="btn btn-principal" disabled={ferme} onclick={() => (saisie.verifie = '1')}>{verifie ? 'Vérifier à nouveau' : 'Vérifier'}</button>
  {#if entrainement && verifie}
    {#if aRevoir.length === 0}<p class="message succes" role="status">Tri juste. Traitez maintenant chaque pièce dans les autres onglets.</p>
    {:else}<p class="message erreur" role="status">{aRevoir.length} {aRevoir.length > 1 ? 'pièces à revoir' : 'pièce à revoir'} : {aRevoir.map((x) => x.libelle).join(' ; ')}.{#if sansPriorite.length} Pièces sans priorité : {sansPriorite.join(', ')}. Une urgence se juge par rapport à toutes les autres pièces : numérotez-les aussi.{/if}</p>{/if}
  {/if}
</div>
<p class="discret note">Numérotez toutes les pièces à traiter (une pièce « Information, rien à faire » peut rester sans numéro). Seules les urgences sont corrigées : une pièce urgente doit passer avant toutes les pièces qui ne le sont pas. Pour le reste, l'ordre est libre ; justifiez-le si l'enseignant le demande.</p>

<style>
  .consigne { margin: 0 0 var(--e-3); }
  .carte { margin-bottom: var(--e-4); overflow-x: auto; }
  .texte-piece { margin: var(--e-2) 0 0; font-size: var(--t-13); background: var(--c-zebra); border-left: 3px solid var(--c-structure); padding: var(--e-2); white-space: pre-line; }
  .court { width: 70px; text-align: right; }
  .mention { display: block; font-size: var(--t-12); font-weight: 600; }
  .faux .mention { color: var(--c-erreur); }
  .juste .mention { color: var(--c-succes); }
  .actions { display: flex; gap: var(--e-3); align-items: center; flex-wrap: wrap; }
  .actions .message { margin: 0; }
  .nowrap { white-space: nowrap; }
  .note { margin-top: var(--e-2); }
</style>
