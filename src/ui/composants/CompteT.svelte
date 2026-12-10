<script lang="ts">
  import type { CompteEnT } from '../../engine/ledger';
  import { m } from '../format';

  let {
    t,
    libelles,
    compact = false,
  }: { t: CompteEnT; libelles: { initial: string; final: string; initialLong: string; finalLong: string }; compact?: boolean } =
    $props();
</script>

<div class="compte-t" class:compact>
  <div class="entete-t"><span class="num">{t.numero}</span> {t.intitule}</div>
  <div class="cotes">
    <div class="sens sens-debit">Débit</div>
    <div class="sens sens-credit">Crédit</div>
    {#each ['D', 'C'] as const as cote}
      {@const lignes = cote === 'D' ? t.debit : t.credit}
      <div class="cote" class:gauche={cote === 'D'}>
        {#each lignes as l}
          <div class="ligne" class:ouverture={l.nature === 'ouverture'}>
            <span class="ref" title={l.nature === 'ouverture' ? libelles.initialLong : `Pièce ${l.piece} · ${l.libelle}`}>
              {l.nature === 'ouverture' ? libelles.initial : l.piece}
            </span>
            {#if !compact && l.nature === 'mouvement'}<span class="lib">{l.libelle}</span>{/if}
            <span class="montant">{m(l.montant)}</span>
          </div>
        {/each}
        {#if t.solde.cote === cote}
          <div class="ligne solde">
            <span class="ref" title={libelles.finalLong}>{libelles.final}</span>
            {#if !compact}<span class="lib"></span>{/if}
            <span class="montant">{m(t.solde.montant)}</span>
          </div>
        {/if}
      </div>
    {/each}
    <div class="total gauche"><span class="montant">{m(t.totalEquilibre)}</span></div>
    <div class="total"><span class="montant">{m(t.totalEquilibre)}</span></div>
  </div>
</div>

<style>
  .compte-t { background: var(--c-fond); border: 1px solid var(--c-bordure-2); border-radius: var(--r-2); padding: 10px 12px 12px; }
  .entete-t { text-align: center; font-weight: bold; color: var(--c-encre); padding-bottom: 6px; }
  .cotes { display: grid; grid-template-columns: 1fr 1fr; }
  .sens { text-align: center; font-size: var(--t-12); font-weight: 650; border-bottom: 2px solid var(--c-trait-fort); padding-bottom: 3px; }
  /* Code couleur des côtés : débit en vert pétrole, crédit en prune ; les mots restent écrits. */
  .sens-debit { color: var(--c-debit-texte); box-shadow: inset 0 -4px 0 var(--c-debit); }
  .sens-credit { color: var(--c-credit-texte); box-shadow: inset 0 -4px 0 var(--c-credit); }
  .cote { padding: 4px 8px 6px; display: flex; flex-direction: column; gap: 2px; }
  .gauche { border-right: 2px solid var(--c-trait-fort); }
  .ligne { display: grid; grid-template-columns: 36px 1fr auto; gap: 6px; align-items: baseline; }
  .compact .ligne { grid-template-columns: 30px 1fr; }
  .ref { color: var(--c-texte-2); font-size: var(--t-12); font-variant-numeric: tabular-nums; }
  .ouverture .ref, .solde .ref { font-weight: bold; color: var(--c-encre); }
  .lib { font-size: var(--t-12); color: var(--c-texte-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .solde .montant { font-style: italic; }
  .total { padding: 3px 8px 0; border-top: 1px solid var(--c-texte); text-align: right; font-weight: bold; }
  .total .montant { border-bottom: 3px double var(--c-texte); display: inline-block; }
</style>
