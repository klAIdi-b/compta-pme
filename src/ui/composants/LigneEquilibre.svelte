<!--
  Ligne d'équilibre (direction « Partie double », maquette partie-double.html validée le 08.12.2026) : une barre partagée,
  débit ou actif à gauche en vert pétrole, crédit ou passif à droite en prune, axe central ; la part qui manque d'un côté est
  dessinée en pointillé. Les deux totaux sont écrits ; le verdict du milieu est un texte (jamais la couleur seule).
  La barre est décorative pour les lecteurs d'écran : le texte des totaux et le verdict portent le sens.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '../format';

  let {
    gauche,
    droite,
    montantGauche,
    montantDroite,
    verdict,
    compact = false,
  }: {
    /** Libellé du côté gauche (débit, actif). */
    gauche: string;
    /** Libellé du côté droit (crédit, passif). */
    droite: string;
    /** Montants en centimes. */
    montantGauche: number;
    montantDroite: number;
    /** Texte du milieu (« Il manque… », « Totaux égaux »). */
    verdict?: Snippet;
    compact?: boolean;
  } = $props();

  const max = $derived(Math.max(Math.abs(montantGauche), Math.abs(montantDroite)));
  const part = (x: number) => (max > 0 ? Math.min(100, (Math.abs(x) / max) * 100) : 0);
  const pleinG = $derived(part(montantGauche));
  const pleinD = $derived(part(montantDroite));
  /** Part manquante, seulement quand les deux côtés ont commencé ou qu'un seul a un montant. */
  const manqueG = $derived(max > 0 ? 100 - pleinG : 0);
  const manqueD = $derived(max > 0 ? 100 - pleinD : 0);
</script>

<div class="ligne-equilibre" class:compact>
  <div class="totaux">
    <div class="cote-g"><small>{gauche}</small><strong class="num">{m(montantGauche)}</strong></div>
    <div class="milieu">{#if verdict}{@render verdict()}{/if}</div>
    <div class="cote-d"><small>{droite}</small><strong class="num">{m(montantDroite)}</strong></div>
  </div>
  <div class="barre" aria-hidden="true">
    <div class="moitie g">
      {#if manqueG > 0.05}<i class="manque" style:width={`${manqueG}%`}></i>{/if}
      <i class="plein" style:width={`${pleinG}%`}></i>
    </div>
    <div class="moitie d">
      <i class="plein" style:width={`${pleinD}%`}></i>
      {#if manqueD > 0.05}<i class="manque" style:width={`${manqueD}%`}></i>{/if}
    </div>
  </div>
</div>

<style>
  .ligne-equilibre { display: grid; gap: 6px; min-width: 0; }
  .totaux { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: end; gap: var(--e-3); }
  .totaux > div { display: grid; min-width: 0; }
  .cote-d { text-align: right; }
  .milieu { align-self: center; justify-items: center; text-align: center; }
  small { font-size: var(--t-12); font-weight: 650; text-transform: uppercase; letter-spacing: 0.05em; }
  .cote-g small { color: var(--c-debit-texte); }
  .cote-d small { color: var(--c-credit-texte); }
  strong { font-size: var(--t-20); font-weight: 700; color: var(--c-texte); }
  .compact strong { font-size: var(--t-17); }
  .barre { position: relative; display: grid; grid-template-columns: 1fr 1fr; height: 14px; }
  .compact .barre { height: 10px; }
  .moitie { display: flex; background: var(--c-zebra); border: 1px solid var(--c-bordure-2); overflow: hidden; }
  .moitie.g { justify-content: flex-end; border-radius: 999px 0 0 999px; border-right: 0; }
  .moitie.d { justify-content: flex-start; border-radius: 0 999px 999px 0; border-left: 0; }
  .moitie i { display: block; height: 100%; flex: none; transition: width 0.25s ease; }
  .moitie.g .plein { background: var(--c-debit); }
  .moitie.d .plein { background: var(--c-credit); }
  .moitie.g .manque { border: 2px dashed var(--c-debit); border-right: 0; border-radius: 999px 0 0 999px; }
  .moitie.d .manque { border: 2px dashed var(--c-credit); border-left: 0; border-radius: 0 999px 999px 0; }
  .barre::after {
    content: ''; position: absolute; left: 50%; top: -5px; bottom: -5px; width: 2px; margin-left: -1px;
    background: var(--c-trait-fort); border-radius: 2px;
  }
  @media (max-width: 560px) {
    .totaux { grid-template-columns: 1fr 1fr; }
    .milieu { grid-column: 1 / -1; grid-row: 2; }
  }
  @media (prefers-reduced-motion: reduce) { .moitie i { transition: none; } }
</style>
