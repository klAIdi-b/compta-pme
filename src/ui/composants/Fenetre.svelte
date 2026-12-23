<!--
  Fenêtre de l'accueil (départ d'un exercice, exercice reçu, démonstration ; maquette navigation-simple.html, validée le
  23.12.2026). Élément <dialog> natif : focus retenu, Échap ferme. Monter le composant ouvre la fenêtre, le démonter la
  ferme et rend le focus à l'élément qui l'a ouverte. `data-premier` désigne l'élément qui reçoit le focus.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';

  let { titre, fermer, large = false, children }: { titre: string; fermer: () => void; large?: boolean; children: Snippet } = $props();
  const uid = $props.id();
  let boite: HTMLDialogElement;

  onMount(() => {
    const avant = document.activeElement as HTMLElement | null;
    boite.showModal();
    boite.querySelector<HTMLElement>('[data-premier]')?.focus();
    return () => {
      if (avant?.isConnected) avant.focus({ preventScroll: true });
    };
  });
</script>

<dialog bind:this={boite} class:large aria-labelledby={`fenetre-${uid}`} oncancel={(e) => { e.preventDefault(); fermer(); }}>
  <h2 id={`fenetre-${uid}`}>{titre}</h2>
  {@render children()}
</dialog>

<style>
  dialog {
    width: min(560px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); overflow: auto; padding: var(--e-5);
    border: 2px solid var(--c-bord-manipulable); border-radius: var(--r-5); background: var(--c-fond); color: var(--c-texte); box-shadow: var(--ombre-haute);
  }
  dialog.large { width: min(720px, calc(100vw - 24px)); }
  dialog::backdrop { background: var(--c-voile, rgba(29, 27, 47, 0.45)); }
  h2 { margin: 0; font-size: var(--t-26); letter-spacing: var(--interlettrage-titre-petit); line-height: 1.2; }
  @media (max-width: 640px) { dialog { padding: var(--e-4); } h2 { font-size: var(--t-20); } }
</style>
