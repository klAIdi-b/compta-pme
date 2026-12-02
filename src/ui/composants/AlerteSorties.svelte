<!--
  Messages à l'élève sur les sorties de la page pendant une évaluation (02.12.2026, maquette
  `public/maquettes/sorties-evaluation.html`) : sortie notée, plein écran quitté, évaluation ouverte dans un autre
  onglet. Le suivi lui-même est dans `SuiviSorties.svelte`.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { dureeLisible, heureSortie } from '../../engine/sorties';

  const horsPleinEcran = $derived(etat.session?.absentDepuis?.cause === 'pleinEcran');
  const derniere = $derived(etat.derniereSortie);

  async function revenirPleinEcran() {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Navigateur sans plein écran : la sortie reste comptée jusqu'au retour.
    }
  }
</script>

{#if etat.autreOnglet}
  <div class="alerte sortie" role="alert">
    <b>Cette évaluation est ouverte dans un autre onglet.</b>
    Pour ne rien perdre, travaillez dans un seul onglet. Rechargez cette page pour reprendre ici le travail le plus récent.
    <div class="actions"><button class="btn btn-principal" type="button" onclick={() => location.reload()}>Recharger la page</button></div>
  </div>
{:else if horsPleinEcran}
  <div class="alerte sortie" role="alert">
    <b>Vous avez quitté le plein écran.</b> Le temps passé hors du plein écran est noté dans votre copie.
    <div class="actions"><button class="btn btn-principal" type="button" onclick={revenirPleinEcran}>Revenir en plein écran</button></div>
  </div>
{:else if derniere}
  <div class="alerte sortie" role="alert">
    <b>Vous avez quitté {derniere.cause === 'pleinEcran' ? 'le plein écran' : "la page de l'évaluation"} pendant {dureeLisible(derniere.secondes, true)} ({heureSortie(derniere.depart)}).</b>
    C'est noté dans votre copie : votre enseignant verra l'heure et la durée de chaque sortie.
    <div class="actions"><button class="btn" type="button" onclick={() => (etat.derniereSortie = null)}>J'ai compris</button></div>
  </div>
{/if}

<style>
  .sortie { margin-bottom: var(--e-4); color: var(--c-texte); }
  .sortie b { display: block; margin-bottom: 2px; color: var(--c-avert); }
  .actions { margin-top: var(--e-3); }
</style>
