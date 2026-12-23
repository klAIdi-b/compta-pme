<!--
  Bandeau de l'accueil et du Cours. Navigation simplifiée (maquette public/maquettes/navigation-simple.html, validée le
  23.12.2026) : Accueil · Exercices · Cours · Évaluation, puis « Mes dossiers » et l'espace enseignant à droite. Seul le
  Cours a des rubriques (Apprendre, Théorie). Sur téléphone, les pages passent sur une seconde ligne, sans menu caché, et
  l'espace enseignant est dans le pied de page (PiedSite.svelte), comme le guide sur tous les écrans.
-->
<script lang="ts">
  import { espaceDe, etat, type Espace, type Rubrique } from '../etat.svelte';
  import { enseignant } from '../enseignant.svelte';
  import Marque from './Marque.svelte';

  let { actif, fermer }: { actif: Rubrique; fermer?: () => void } = $props();

  const ESPACES: { id: Espace; libelle: string; rubrique: Rubrique }[] = [
    { id: 'accueil', libelle: 'Accueil', rubrique: 'accueil' },
    { id: 'exercices', libelle: 'Exercices', rubrique: 'exercices' },
    { id: 'cours', libelle: 'Cours', rubrique: 'apprendre' },
    { id: 'evaluation', libelle: 'Évaluation', rubrique: 'evaluation' },
  ];
  const RUBRIQUES_COURS: { id: Rubrique; libelle: string }[] = [
    { id: 'apprendre', libelle: 'Apprendre' },
    { id: 'theorie', libelle: 'Théorie' },
  ];
  const espace = $derived(espaceDe(actif));

  function ouvrirEnseignant() {
    etat.apprendre = false;
    enseignant.ouvert = true;
  }
</script>

<header class="bandeau">
  <div class="ligne">
    <button class="logo" title="Retour à la page d'accueil" onclick={() => etat.ouvrirRubrique('accueil')}>
      <Marque taille={32} />
    </button>
    <nav class="espaces" aria-label="Espaces">
      {#each ESPACES as e (e.id)}
        <button class:actif={espace === e.id} aria-current={espace === e.id ? 'page' : undefined} onclick={() => etat.ouvrirRubrique(e.rubrique)}>{e.libelle}</button>
      {/each}
    </nav>
    <nav class="liens" aria-label="Liens utiles">
      <button class="lien dossiers" class:actif={espace === 'dossiers'} aria-current={espace === 'dossiers' ? 'page' : undefined} onclick={() => etat.ouvrirRubrique('dossiers')}>Mes dossiers</button>
      <button class="lien enseignant" onclick={ouvrirEnseignant}>Espace enseignant</button>
      {#if fermer}<button class="lien fermer" onclick={fermer}>Fermer</button>{/if}
    </nav>
  </div>
  {#if espace === 'cours'}
    <nav class="rubriques" aria-label="Rubriques">
      {#each RUBRIQUES_COURS as r (r.id)}
        <button class:actif={actif === r.id} aria-current={actif === r.id ? 'page' : undefined} onclick={() => etat.ouvrirRubrique(r.id)}>{r.libelle}</button>
      {/each}
    </nav>
  {/if}
</header>

<style>
  .bandeau { position: sticky; top: 0; z-index: 10; background: var(--c-fond); border-bottom: 1px solid var(--c-bordure-2); }
  .ligne { padding: 0 var(--e-5); min-height: 64px; display: flex; align-items: stretch; gap: var(--e-5); }
  .logo {
    font: inherit; border: 0; background: none; padding: 0; cursor: pointer; color: var(--c-encre); font-size: var(--t-17);
    display: flex; align-items: center; flex: none;
  }
  /* Espaces en pastilles (maquette du 10.12.2026) : l'espace ouvert plein à l'encre. */
  .espaces { display: flex; align-items: center; gap: var(--e-1); min-width: 0; }
  .espaces button, .rubriques button {
    font: inherit; font-weight: 600; border: 0; background: none; color: var(--c-encre); cursor: pointer;
    padding: 0 var(--e-4); min-height: var(--h-cible); border-radius: var(--r-pilule); white-space: nowrap; transition: color 0.12s, background-color 0.12s;
  }
  .espaces button:hover, .rubriques button:hover { background: var(--c-fond-2); }
  .espaces button.actif { background: var(--c-action); color: var(--c-sur-action); }
  /* Rubriques de l'espace : pastilles plus discrètes sous les espaces, la rubrique ouverte en vert pâle cerné. */
  .rubriques { display: flex; align-items: center; gap: var(--e-1); padding: var(--e-1) var(--e-5); border-top: 1px solid var(--c-bordure-3); background: var(--c-fond-tete); overflow-x: auto; scrollbar-width: none; }
  .rubriques button { min-height: 36px; font-size: var(--t-14); color: var(--c-texte-2); }
  .rubriques button.actif { color: var(--c-encre); background: var(--c-lateral-actif); box-shadow: inset 0 0 0 1.5px var(--c-lateral-marque); }
  .liens { margin-left: auto; display: flex; align-items: center; gap: var(--e-2); flex: none; }
  .lien {
    font: inherit; font-weight: 600; font-size: var(--t-14); border: 0; background: none; color: var(--c-structure); padding: 0 var(--e-3);
    min-height: var(--h-cible); border-radius: var(--r-pilule); cursor: pointer; white-space: nowrap;
  }
  .lien:hover { background: var(--c-fond-2); }
  /* Espace enseignant : pastille au trait encre (maquette). */
  .lien.enseignant { border: 1.5px solid var(--c-encre); padding: 0 var(--e-4); }
  .lien.dossiers { font-size: inherit; }
  .lien.dossiers.actif { background: var(--c-action); color: var(--c-sur-action); }
  .lien.fermer { text-decoration: underline; text-underline-offset: 3px; }
  /* Téléphone et petite tablette : les espaces sur une seconde ligne. */
  @media (max-width: 860px) {
    .ligne { flex-wrap: wrap; padding: 0 var(--e-3); gap: 0 var(--e-3); min-height: 0; }
    .logo { min-height: 52px; }
    .liens { min-height: 52px; }
    .lien.enseignant { display: none; }
    .espaces { order: 3; flex: 1 1 100%; margin: 0 calc(-1 * var(--e-3)); padding: var(--e-1) var(--e-2); border-top: 1px solid var(--c-bordure-3); }
    .espaces button { min-height: 44px; padding: 0 var(--e-3); flex: 1 0 auto; }
    .rubriques { padding: var(--e-1) var(--e-2); }
    .rubriques button { min-height: 44px; padding: 0 var(--e-3); flex: 1 0 auto; }
  }
  @media (max-width: 420px) {
    .rubriques button { padding: 0 var(--e-2); }
    /* Quatre pages : elles tiennent sur une ligne à 360 px. */
    .espaces { padding: var(--e-1) var(--e-2); gap: 2px; margin: 0 calc(-1 * var(--e-3)); }
    .espaces button { padding: 0 var(--e-2); font-size: var(--t-14); flex: 1 1 auto; }
  }
  @media (prefers-reduced-motion: reduce) { .espaces button, .rubriques button { transition: none; } }
</style>
