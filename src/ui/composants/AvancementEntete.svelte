<!-- En-tête : avancement de l'élève ; un clic ouvre le récapitulatif des pièces avec un lien vers chacune. -->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { avancementSession, avecCorrection } from '../avancement';
  import type { StatutOperation } from '../../engine/correction';
  import BarreAvancement from './BarreAvancement.svelte';

  const s = $derived(etat.session!);
  const a = $derived(avancementSession(s));
  const correction = $derived(avecCorrection(s));
  let ouvert = $state(false);
  let declencheur = $state<HTMLButtonElement | null>(null);

  /** Échap ferme le récapitulatif et rend le focus au bouton qui l'a ouvert. */
  function touche(e: KeyboardEvent) {
    if (!ouvert || e.key !== 'Escape') return;
    ouvert = false;
    declencheur?.focus();
  }

  const LIBELLES: Record<StatutOperation, string> = {
    juste: 'Juste',
    revoir: 'À revoir',
    incomplete: 'Incomplète',
    saisie: 'Saisie',
    manquante: 'Pas encore saisie',
  };
  const texte = (numero: string) => s.exercice.operations.find((o) => o.numero === numero)?.texte ?? '';

  function ouvrir(numero: string) {
    ouvert = false;
    etat.ouvrirOperation(numero);
  }
</script>

<svelte:window onkeydown={touche} />

{#if a}
  <div class="avancement">
    <button class="declencheur" bind:this={declencheur} aria-expanded={ouvert} aria-controls="recap-avancement" onclick={() => (ouvert = !ouvert)}>
      <span>{a.saisies} / {a.total} pièces</span>
      <BarreAvancement {a} {correction} largeur={120} />
    </button>
    {#if ouvert}
      <div class="panneau" id="recap-avancement" role="dialog" aria-label="Récapitulatif des pièces">
        <div class="tete">
          <strong>Récapitulatif</strong>
          <span class="discret">
            {#if correction}{a.justes} justes{#if a.avecSolution} (dont {a.avecSolution} avec la solution){/if} · {a.aRevoir} à revoir · {a.incompletes} incomplètes · {a.nonSaisies} à faire
            {:else}{a.saisies} saisies · {a.nonSaisies} à faire (évaluation : pas de correction pendant le travail){/if}
          </span>
          <button class="fermer" aria-label="Fermer le récapitulatif" onclick={() => (ouvert = false)}>×</button>
        </div>
        <ul>
          {#each a.parOperation as o (o.numero)}
            <li>
              <button onclick={() => ouvrir(o.numero)}>
                <span class="num">{o.numero}</span>
                <span class="texte">{texte(o.numero)}</span>
                <span class={`statut ${o.statut}`} class:avec-solution={o.avecSolution}>{o.avecSolution ? 'Juste avec la solution' : LIBELLES[o.statut]}</span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
{/if}

<style>
  .avancement { position: relative; flex: none; }
  .declencheur {
    display: inline-flex; align-items: center; gap: 10px; font: inherit; font-size: var(--t-13); color: var(--c-texte); cursor: pointer;
    background: var(--c-fond); border: 1px solid var(--c-bordure); border-radius: var(--r-1); padding: 4px 10px; white-space: nowrap;
  }
  .declencheur:hover { background: var(--c-selection); }
  .panneau {
    position: absolute; right: 0; top: calc(100% + 6px); z-index: 30; width: min(560px, 92vw); max-height: 70vh; overflow: auto;
    background: var(--c-fond); color: var(--c-texte); border: 1px solid var(--c-bordure); border-radius: var(--r-2); box-shadow: var(--ombre-haute);
  }
  .tete { display: flex; align-items: baseline; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--c-bordure-2); position: sticky; top: 0; background: var(--c-fond); }
  .tete .discret { font-size: var(--t-12); flex: 1; }
  .fermer { border: 0; background: none; font-size: var(--t-17); cursor: pointer; color: var(--c-texte-2); }
  ul { list-style: none; margin: 0; padding: 0; }
  li button {
    width: 100%; display: grid; grid-template-columns: 32px 1fr auto; gap: 10px; align-items: baseline; text-align: left;
    font: inherit; font-size: var(--t-13); padding: 7px 12px; border: 0; border-top: 1px solid var(--c-bordure-2); background: var(--c-fond); color: var(--c-texte); cursor: pointer;
  }
  li:nth-child(even) button { background: var(--c-zebra); }
  li button:hover { background: var(--c-selection); }
  .num { font-weight: bold; color: var(--c-structure); }
  .texte { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .statut { font-size: var(--t-12); font-weight: bold; white-space: nowrap; }
  .statut.juste { color: var(--c-ok); }
  .statut.juste.avec-solution { color: var(--c-texte-2); }
  .statut.revoir { color: var(--c-erreur); }
  .statut.incomplete, .statut.saisie { color: var(--c-texte-2); }
  .statut.manquante { color: var(--c-texte-2); font-weight: normal; }
</style>
