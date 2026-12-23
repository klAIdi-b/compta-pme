<!--
  Choix de l'apparence : clair (par défaut depuis le 11.12.2026), comme l'appareil ou sombre.
  Enregistré dans les préférences de l'élève (etat.prefs.theme, champ facultatif). Réglage discret : pied de l'accueil
  et bas de la barre latérale d'un dossier. Trois boutons plutôt qu'une liste : rien ne se mêle aux listes de comptes.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';

  let { surEncre = false }: { surEncre?: boolean } = $props();
  const uid = $props.id();
  const CHOIX = [
    { id: 'clair', libelle: 'Clair' },
    { id: 'auto', libelle: "Comme l'appareil" },
    { id: 'sombre', libelle: 'Sombre' },
  ] as const;
  // Sans choix, ou valeur inconnue (préférence ancienne ou abîmée) : « Clair », le défaut depuis le 11.12.2026.
  const actuel = $derived(CHOIX.some((c) => c.id === etat.prefs.theme) ? etat.prefs.theme : 'clair');
</script>

<div class="choix-theme" class:sur-encre={surEncre}>
  <span class="titre" id={`theme-${uid}`}>Apparence</span>
  <div class="boutons" role="group" aria-labelledby={`theme-${uid}`}>
    {#each CHOIX as c (c.id)}
      <button type="button" aria-pressed={actuel === c.id} onclick={() => (etat.prefs.theme = c.id)}>{c.libelle}</button>
    {/each}
  </div>
</div>

<style>
  /* La classe globale .titre (titre de vue) ajoute une marge : le libellé reste aligné sur les boutons. */
  .choix-theme .titre { margin: 0; }
  .choix-theme { display: flex; flex-wrap: wrap; align-items: center; gap: var(--e-1) var(--e-2); font-size: var(--t-13); color: var(--c-texte-2); }
  .boutons { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--c-bordure-2); border-radius: var(--r-1); background: var(--c-fond); }
  button {
    font: inherit; font-size: var(--t-13); border: 0; background: none; color: var(--c-texte-2); cursor: pointer;
    min-height: 28px; padding: 0 var(--e-2); border-radius: calc(var(--r-1) - 2px); white-space: nowrap;
  }
  button:hover { color: var(--c-texte); }
  button[aria-pressed='true'] { background: var(--c-action); color: var(--c-sur-action); font-weight: 600; }
  .sur-encre { color: var(--c-lateral-2); padding: var(--e-2) 10px 0; }
  .sur-encre .boutons { background: transparent; border-color: color-mix(in srgb, var(--c-lateral-texte) 30%, transparent); flex-wrap: wrap; width: 100%; }
  .sur-encre button { flex: 1 1 auto; padding: 0 6px; }
  .sur-encre button:not([aria-pressed='true']) { color: var(--c-lateral-lien); }
  .sur-encre button:hover { color: var(--c-lateral-texte); }
  .sur-encre button[aria-pressed='true'] { background: var(--c-lateral-texte); color: var(--c-lateral-fond); }
  @media (pointer: coarse) { button { min-height: 44px; } }
</style>
