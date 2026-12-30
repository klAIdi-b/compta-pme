<!-- Visite guidée : cinq étapes au maximum, désactivable, sans animation. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { etat } from '../etat.svelte';

  // La première écriture d'abord, le menu en dernier (audit de l'écran d'exercice, 24.12.2026).
  const etapes = [
    {
      cible: 'operation',
      titre: "Lisez l'opération",
      texte: "Voici la première opération à comptabiliser. Demandez-vous quels comptes elle touche, et s'ils augmentent ou diminuent.",
    },
    {
      cible: 'grille',
      titre: "Passez l'écriture",
      texte:
        'La date et le numéro de pièce sont déjà remplis. Écrivez un libellé (facultatif en entraînement), choisissez le compte au débit et le compte au crédit dans les listes, puis tapez le montant. Tab passe au champ suivant.',
    },
    {
      cible: 'equilibre',
      titre: 'Validez',
      texte: "Le bouton s'active quand l'écriture est complète et que le débit est égal au crédit. S'il reste gris, la raison est écrite à côté.",
    },
    {
      cible: 'enonce',
      titre: 'Suivez vos opérations',
      texte: "Chaque tuile est une opération, avec son état. Cliquez sur une tuile pour y revenir ; « Énoncé complet » affiche le texte de toutes les opérations.",
    },
    {
      cible: 'navigation',
      titre: 'Puis, la suite',
      texte: "Le menu montre les étapes de l'exercice dans l'ordre. Quand le journal est terminé, le logiciel vous propose l'étape suivante.",
    },
  ];

  let i = $state(0);
  let nePlusAfficher = $state(true);
  let rect = $state<DOMRect | null>(null);
  let bulle: HTMLDivElement | undefined = $state();
  /** Hauteur réelle de la bulle : elle doit toujours tenir dans la fenêtre, même basse. */
  let hauteur = $state(260);

  async function mesurer() {
    if (etat.vue !== 'journal') etat.aller('journal');
    await tick();
    const trouver = () => document.querySelector<HTMLElement>(`[data-visite="${etapes[i]!.cible}"]`);
    let el = trouver();
    // Le journal est chargé à la demande : on l'attend un peu avant de le montrer.
    for (let essai = 0; !el && essai < 20; essai++) {
      await new Promise((r) => setTimeout(r, 50));
      el = trouver();
    }
    // Téléphone : le menu est fermé, on montre le bouton qui l'ouvre.
    if (el && getComputedStyle(el).visibility === 'hidden') el = document.querySelector<HTMLElement>('.bouton-menu');
    // Fenêtre étroite : la cible en haut, pour que la bulle tienne dessous sans la couvrir.
    el?.scrollIntoView({ block: window.innerWidth <= 900 ? 'start' : 'nearest' });
    rect = el ? el.getBoundingClientRect() : null;
    await tick();
    bulle?.querySelector<HTMLElement>('button.btn-principal')?.focus();
  }

  $effect(() => {
    void i;
    mesurer();
    const r = () => mesurer();
    window.addEventListener('resize', r);
    return () => window.removeEventListener('resize', r);
  });

  function fermer() {
    etat.prefs.visiteVue = nePlusAfficher;
    etat.visiteOuverte = false;
  }

  function touche(e: KeyboardEvent) {
    if (e.key === 'Escape') fermer();
  }

  const position = $derived.by(() => {
    if (!rect) return 'top:50%;left:50%;transform:translate(-50%,-50%)';
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const largeur = Math.min(372, vw - 24);
    const dedans = (y: number) => Math.max(12, Math.min(y, vh - hauteur - 12));
    // À droite de la cible si la place le permet, sinon dessous, sinon dessus, sinon au bas de la fenêtre.
    if (rect.right + largeur + 24 < vw) return `top:${dedans(rect.top)}px;left:${rect.right + 16}px`;
    const left = Math.max(12, Math.min(rect.left, vw - largeur - 12));
    if (rect.bottom + hauteur + 24 < vh) return `top:${rect.bottom + 12}px;left:${left}px`;
    if (rect.top - hauteur - 12 >= 12) return `top:${rect.top - hauteur - 12}px;left:${left}px`;
    return `top:${dedans(vh)}px;left:${left}px`;
  });
</script>

<svelte:window onkeydown={touche} />

<div class="voile" aria-hidden="true">
  {#if rect}
    <div class="cible" style={`top:${rect.top - 4}px;left:${rect.left - 4}px;width:${rect.width + 8}px;height:${rect.height + 8}px`}></div>
  {/if}
</div>

<div class="bulle" role="dialog" aria-modal="true" aria-labelledby="visite-titre" style={position} bind:this={bulle} bind:offsetHeight={hauteur}>
  <div class="etape etiquette etiquette-jaune">Étape <span class="num">{i + 1}</span> sur <span class="num">{etapes.length}</span></div>
  <h2 id="visite-titre">{etapes[i]!.titre}</h2>
  <p>{etapes[i]!.texte}</p>
  <label class="case"><input type="checkbox" bind:checked={nePlusAfficher} /> Ne plus afficher au démarrage</label>
  <div class="boutons">
    <button class="btn-lien" onclick={fermer}>Passer la visite</button>
    <span class="espace"></span>
    {#if i > 0}<button class="btn" onclick={() => i--}>Précédent</button>{/if}
    {#if i < etapes.length - 1}
      <button class="btn btn-principal" onclick={() => i++}>Suivant<span class="fleche" aria-hidden="true">→</span></button>
    {:else}
      <button class="btn btn-principal" onclick={fermer}>Terminer</button>
    {/if}
  </div>
</div>

<style>
  .voile { position: fixed; inset: 0; z-index: 100; pointer-events: auto; }
  .voile:not(:has(.cible)) { background: var(--c-voile); }
  .cible {
    position: fixed; border: 3px solid var(--c-accent); border-radius: var(--r-3);
    box-shadow: 0 0 0 9999px var(--c-voile);
  }
  .bulle {
    position: fixed; z-index: 101; width: min(372px, calc(100vw - 24px)); background: var(--c-fond); border-radius: var(--r-5);
    border: 1.5px solid var(--c-bordure-2); box-shadow: var(--ombre-haute); padding: 16px 18px;
  }
  .etape { margin-bottom: 6px; }
  h2 { font-size: var(--t-17); margin: 4px 0 8px; }
  p { margin: 0 0 12px; line-height: 1.45; }
  .case { font-size: var(--t-13); color: var(--c-texte-2); display: block; margin-bottom: 12px; }
  .boutons { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  .btn-lien { white-space: nowrap; }
  .boutons .btn { padding: 0 14px; }
  .espace { flex: 1; }
</style>
