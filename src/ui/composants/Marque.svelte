<script lang="ts">
  // Logo « Débit ou Crédit ? » (nom choisi par l'enseignant le 29.12.2026) : les deux mots en blanc, à la même taille,
  // chacun dans une étiquette penchée de -3 degrés aux couleurs des côtés (débit vert pétrole, crédit prune), parce que
  // chaque écriture pèse autant des deux côtés. Le sous-titre « les deux, mon capital » suit dans le bandeau (32 et plus).
  // Le dessin est décoratif : les lecteurs d'écran lisent « Débit ou Crédit ? ». `nom = false` : le monogramme seul
  // (« D » vert, « C » prune), aussi montré par l'en-tête du dossier sur téléphone.
  let { taille = 28, nom = true }: { taille?: number; nom?: boolean } = $props();
</script>

<span class="marque" style={`--taille-marque: ${(taille * 0.6).toFixed(1)}px`}>
  <span class="sr-only">Débit ou Crédit ?</span>
  {#if nom}
    <span class="nom-marque" aria-hidden="true">
      <span class="mots"><span class="mot debit">Débit</span><span class="ou">ou</span><span class="mot credit">Crédit&nbsp;?</span></span>
      {#if taille >= 32}<span class="sous">les deux, mon capital</span>{/if}
    </span>
  {/if}
  <span class="monogramme" class:seul={!nom} aria-hidden="true"><span class="mot debit">D</span><span class="mot credit">C</span></span>
</span>

<style>
  .marque { display: inline-flex; align-items: center; position: relative; font-size: var(--taille-marque); line-height: 1; }
  .nom-marque { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 8px 0 7px; white-space: nowrap; }
  .mots { display: inline-flex; align-items: center; gap: 0.3em; }
  .ou { font-weight: 700; letter-spacing: -0.02em; color: var(--c-marque-ta); }
  .mot {
    display: inline-block; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;
    color: var(--c-sur-marque); padding: 0.12em 0.42em 0.17em; border-radius: 0.3em; transform: rotate(-3deg);
  }
  .debit { background: var(--c-marque); }
  .credit { background: var(--c-marque-credit); }
  .sous { font-size: 13px; font-weight: 600; color: var(--c-texte-2); }
  .monogramme { display: none; gap: 0.12em; font-size: 1.18em; }
  .monogramme.seul { display: inline-flex; }
</style>
