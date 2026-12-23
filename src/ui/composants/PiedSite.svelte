<!--
  Pied des pages de l'accueil et du Cours (maquette navigation-simple.html, validée le 23.12.2026) : guide, apparence et ce
  que le logiciel garantit. Sur téléphone, l'accès à l'espace enseignant est ici, faute de place dans le bandeau.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { enseignant } from '../enseignant.svelte';
  import ChoixTheme from './ChoixTheme.svelte';

  function ouvrirEnseignant() {
    etat.apprendre = false;
    enseignant.ouvert = true;
  }
</script>

<footer class="pied-site">
  <button class="btn-lien enseignant" onclick={ouvrirEnseignant}>Espace enseignant</button>
  <button class="btn-lien" onclick={() => (etat.guide = 'eleve')}>Guide d'utilisation</button>
  <span>Plan comptable PME suisse. Rien n'est envoyé en ligne, tout fonctionne hors ligne.</span>
  <ChoixTheme />
</footer>

<style>
  .pied-site {
    display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--e-2) var(--e-5);
    padding: var(--e-5); border-top: 1px solid var(--c-bordure-2); font-size: var(--t-14); color: var(--c-texte-corps);
  }
  /* Même largeur que dans BandeauRubriques.svelte : l'accès est dans le bandeau ou ici, jamais aux deux endroits. */
  .enseignant { display: none; }
  @media (max-width: 860px) {
    .enseignant { display: inline-block; }
    .pied-site { padding: var(--e-4); }
    .pied-site span { text-align: center; }
  }
</style>
