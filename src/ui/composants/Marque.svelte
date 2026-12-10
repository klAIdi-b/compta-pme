<script lang="ts">
  // Logo TaCompta (charte du 10.12.2026, maquettes docs/identite-geist/) : le mot « ta » en Geist 700 à l'encre, suivi du
  // mot « COMPTA » en blanc dans une étiquette vert pétrole arrondie, penchée de -3 degrés. En sombre, « ta » passe en
  // clair et l'étiquette reste verte. Le dessin est décoratif : le nom est lu « TaCompta » par les lecteurs d'écran.
  // `taille` règle la hauteur du logo (32 dans le bandeau : « ta » à 21 px, comme la maquette). `nom = false` : le
  // monogramme seul (étiquette verte penchée avec « ta »), aussi montré par l'en-tête du dossier sur téléphone.
  let { taille = 28, nom = true }: { taille?: number; nom?: boolean } = $props();
</script>

<span class="marque" style={`--taille-marque: ${(taille * 0.66).toFixed(1)}px`}>
  <span class="sr-only">TaCompta</span>
  {#if nom}
    <span class="nom-marque" aria-hidden="true"><span class="ta">ta</span><span class="compta">Compta</span></span>
  {/if}
  <span class="monogramme" class:seul={!nom} aria-hidden="true">ta</span>
</span>

<style>
  .marque { display: inline-flex; align-items: center; position: relative; font-size: var(--taille-marque); line-height: 1; }
  .nom-marque { display: inline-flex; align-items: center; gap: 0.24em; white-space: nowrap; }
  .ta { font-weight: 700; letter-spacing: -0.03em; color: var(--c-marque-ta); }
  .compta {
    display: inline-block; font-weight: 700; font-size: 0.95em; letter-spacing: 0.04em; text-transform: uppercase;
    background: var(--c-marque); color: var(--c-sur-marque); padding: 0.1em 0.5em 0.15em; border-radius: 0.3em;
    transform: rotate(-3deg);
  }
  .monogramme {
    display: none; font-weight: 700; letter-spacing: -0.03em; background: var(--c-marque); color: var(--c-sur-marque);
    padding: 0.12em 0.38em 0.2em; border-radius: 0.3em; transform: rotate(-3deg);
  }
  .monogramme.seul { display: inline-block; }
</style>
