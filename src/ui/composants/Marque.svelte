<script lang="ts">
  // Identité TaCompta (maquette partie-double.html, validée le 08.12.2026) : logo compte en T équilibré (tuile encre,
  // côté gauche sarcelle, côté droit prune) et mot-symbole « Ta » en prune, « Compta » à l'encre. Le logo est décoratif :
  // le nom reste un texte, lu « TaCompta ». Couleurs par variables (theme.css), adoucies en mode sombre.
  let { taille = 28, nom = true }: { taille?: number; nom?: boolean } = $props();
</script>

<span class="marque">
  <svg class="logo-t" width={taille} height={taille} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect width="32" height="32" rx="8" class="tuile" />
    <rect x="5.5" y="6.5" width="21" height="5" rx="2.5" class="trait" />
    <rect x="13.5" y="6.5" width="5" height="19" rx="2.5" class="trait" />
    <rect x="5.5" y="14" width="6" height="9.5" rx="2" class="debit" />
    <rect x="20.5" y="14" width="6" height="9.5" rx="2" class="credit" />
  </svg>
  {#if nom}<span class="nom-marque"><span class="ta">Ta</span>Compta</span>{/if}
</span>

<style>
  .marque { display: inline-flex; align-items: center; gap: 10px; }
  .logo-t { flex: none; display: block; }
  .tuile { fill: var(--logo-tuile); }
  .trait { fill: var(--logo-trait); }
  .debit { fill: var(--logo-debit); }
  .credit { fill: var(--logo-credit); }
  .nom-marque { font-size: 1.25em; line-height: 1; }
</style>
