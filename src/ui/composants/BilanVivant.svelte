<!--
  Bilan vivant (audit du 24.11.2026) : le bilan en blocs proportionnels, mis à jour
  à chaque écriture. L'élève voit l'actif et le passif varier ensemble, ou un bloc glisser d'un poste à l'autre, et
  l'effet de sa dernière écriture. Idée du concret vers l'abstrait : voir avant de formaliser en débit et crédit.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { bilan } from '../../engine/statements';
  import { bilanEnBlocs, effetEcriture, type BlocBilan } from '../../engine/bilan-vivant';
  import { ecrituresRetenues } from '../../engine/correction';
  import { m } from '../format';

  const d = $derived(etat.dossier);
  const b = $derived(bilan(d));
  /** Bilan avant la dernière écriture validée, pour montrer son effet. */
  const derniere = $derived(ecrituresRetenues(d.ecritures).filter((e) => !e.automatique).at(-1) ?? null);
  const avant = $derived(derniere ? bilan({ ...d, ecritures: d.ecritures.filter((e) => e.id !== derniere.id) }) : null);

  // Blocs, totaux et effet viennent du moteur (`engine/bilan-vivant.ts`) : rien n'est recalculé ici.
  const blocs = $derived(bilanEnBlocs(b, avant));
  const echelle = $derived(Math.max(blocs.totalActif, blocs.totalPassif, 1));
  const variation = (k: BlocBilan) => k.montant - k.avant;
  const signe = (x: number) => (x > 0 ? `+${m(x)}` : x < 0 ? `−${m(-x)}` : m(0));

  /** Résultat provisoire en mots : « une perte provisoire de 4'800.00 ». */
  const resultatEnMots = (x: number) => (x > 0 ? `un bénéfice provisoire de ${m(x)}` : x < 0 ? `une perte provisoire de ${m(-x)}` : 'un résultat nul');
  const depuis = (x: number) => (x > 0 ? `d'un bénéfice provisoire de ${m(x)}` : x < 0 ? `d'une perte provisoire de ${m(-x)}` : "d'un résultat nul");

  /**
   * Effet de la dernière écriture (remarque de l'enseignant du 25.11.2026) : d'abord chaque compte, dans les mots du
   * cours (actif, passif, charge, produit) ; puis l'effet sur le résultat provisoire, ou sur le bilan si l'écriture ne
   * touche que des comptes du bilan.
   */
  const effet = $derived.by(() => {
    if (!derniere || !avant) return null;
    const e = effetEcriture(derniere, d, b, avant);
    const comptes = e.mouvements.map((x) => `${x.intitule} (${x.type}) ${signe(x.variation)}`).join(' · ');
    let suite = '';
    if (e.resultat.genre === 'change') {
      const { avant: r0, apres: r1 } = e.resultat;
      suite = `Le résultat ${r1 < r0 ? 'diminue' : 'augmente'} de ${m(Math.abs(r1 - r0))} : il passe ${depuis(r0)} à ${resultatEnMots(r1)}.`;
      if (r1 < 0) suite += ' Tant que les charges passées dépassent les produits, le résultat provisoire est une perte ; il change à chaque charge ou produit.';
    } else if (e.resultat.genre === 'vire') {
      suite = `${e.resultat.montant > 0 ? 'Le bénéfice' : 'La perte'} de ${m(Math.abs(e.resultat.montant))} est viré${e.resultat.montant > 0 ? '' : 'e'} : ${e.resultat.montant > 0 ? 'il' : 'elle'} ne figure plus à part au bilan.`;
    } else if (e.bilan?.genre === 'permutation') {
      suite = 'Le total du bilan ne change pas : un poste augmente, un autre diminue du même montant (permutation).';
    } else if (e.bilan?.genre === 'ensemble') {
      suite = `L'actif et le passif ${e.bilan.sens === 'hausse' ? 'augmentent' : 'diminuent'} tous les deux de ${m(e.bilan.montant)} : le bilan reste équilibré.`;
    } else if (e.bilan?.genre === 'desequilibre') {
      suite = `Actif ${signe(e.bilan.actif)}, passif ${signe(e.bilan.passif)} : vérifiez votre écriture, le bilan n'est plus équilibré.`;
    }
    return { comptes, suite };
  });

  /**
   * Disposition (11.12.2026, maquette `exercice-disposition.html`, proposition A) : en colonne de droite quand la zone du
   * journal est assez large, toujours ouvert ; sinon replié sous la saisie, avec les deux totaux visibles. Ouvert d'emblée
   * en 1ère CFC, comme avant : sous la saisie, il ne la repousse plus.
   */
  let { colonne = false }: { colonne?: boolean } = $props();
  let ouvert = $state(etat.exercice.niveau === 'CFC1');
</script>

{#snippet corps()}
  <div class="corps">
    <div class="colonnes" role="img" aria-label={`Actif ${m(blocs.totalActif)}, passif ${m(blocs.totalPassif)} ; hauteur des blocs indicative`}>
      {#each [{ nom: 'Actif', liste: blocs.actif, total: blocs.totalActif }, { nom: 'Passif', liste: blocs.passif, total: blocs.totalPassif }] as col (col.nom)}
        <div class="colonne" class:actif={col.nom === 'Actif'} class:passif={col.nom === 'Passif'}>
          <div class="tete"><b class="marqueur">{col.nom}</b><span class="num">{m(col.total)}</span></div>
          <div class="pile" style:height={colonne ? undefined : `${Math.max(60, (col.total / echelle) * 220)}px`}
            style:min-height={colonne ? `${Math.max(60, (col.total / echelle) * 320)}px` : undefined}>
            {#each col.liste as k (k.titre)}
              <div class={`bloc ${k.classe}`} class:change={variation(k) !== 0} style:flex-grow={Math.max(k.montant, col.total * 0.08)}>
                <span class="nom">{k.titre}</span>
                <span class="num">{m(k.montant)}{#if variation(k) !== 0}&nbsp;<em>({signe(variation(k))})</em>{/if}</span>
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
    <p class="effet" role="status">
      {#if effet}<b>Votre dernière écriture :</b> {effet.comptes}.{#if effet.suite}<br />{effet.suite}{/if}{:else}Passez une écriture : vous verrez ici son effet sur le bilan.{/if}
    </p>
  </div>
{/snippet}

{#if colonne}
  <section class="carte bilan-vivant en-colonne" aria-labelledby="titre-bilan-direct">
    <div class="tete-colonne"><h2 id="titre-bilan-direct">Bilan en direct</h2></div>
    {@render corps()}
  </section>
{:else}
  <details class="carte bilan-vivant" bind:open={ouvert}>
    <summary><h2>Bilan en direct</h2><span class="discret">Actif {m(blocs.totalActif)} · Passif {m(blocs.totalPassif)}</span></summary>
    {@render corps()}
  </details>
{/if}

<style>
  .bilan-vivant { margin-bottom: 16px; }
  summary { display: flex; align-items: baseline; gap: 14px; padding: 14px 20px; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: '›'; margin-left: auto; font-size: var(--t-20); color: var(--c-texte-2); transition: transform 0.15s; }
  details[open] > summary::after { transform: rotate(90deg); }
  .corps { padding: 4px 20px 18px; border-top: 1px solid var(--c-bordure-3); }
  .colonnes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: end; margin-top: 14px; }
  .tete { display: flex; justify-content: space-between; margin-bottom: 6px; padding-bottom: 6px; border-bottom: 2px solid var(--c-trait-fort); }
  .marqueur { display: inline-flex; align-items: center; gap: 6px; }
  .marqueur::before { content: ''; width: 10px; height: 10px; border-radius: 3px; background: var(--c-cote); }
  .actif { --c-cote: var(--c-debit); }
  .passif { --c-cote: var(--c-credit); }
  .colonnes .passif { border-left: 2px solid var(--c-trait-fort); padding-left: 8px; }
  .pile { display: flex; flex-direction: column; gap: 3px; transition: height 0.4s ease; }
  .bloc {
    flex-basis: 0; min-height: 34px; border-radius: 8px; padding: 6px 10px; display: flex; justify-content: space-between; align-items: center;
    gap: 8px; font-size: var(--t-13); transition: flex-grow 0.4s ease, box-shadow 0.3s; overflow: hidden;
  }
  .bloc .nom { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bloc .num { white-space: nowrap; }
  .bloc em { font-style: normal; font-weight: 700; }
  .bloc.change { box-shadow: 0 0 0 3px var(--c-avert-trait); }
  /* Masses : actif en vert pétrole, passif en prune. */
  .ac { background: var(--masse-s1); color: var(--sur-masse-s1); box-shadow: inset 0 0 0 1px var(--bord-masse-s); }
  .ai { background: var(--masse-s2); color: var(--sur-masse-s2); box-shadow: inset 0 0 0 1px var(--bord-masse-s); }
  .ct { background: var(--c-credit-pale); color: var(--c-credit-texte); box-shadow: inset 0 0 0 1px var(--c-credit); }
  .lt { background: var(--masse-p1); color: var(--sur-masse-p1); box-shadow: inset 0 0 0 1px var(--bord-masse-p); }
  .cp { background: var(--masse-p2); color: var(--sur-masse-p2); box-shadow: inset 0 0 0 1px var(--bord-masse-p); }
  /* Résultat provisoire : à part, contour en tirets, sans couleur de masse ; il change à chaque charge ou produit. */
  .perte, .benefice { background: transparent; color: var(--c-texte); border: 2px dashed var(--c-trait-fort); }
  .effet { margin: 14px 0 0; }
  /* Colonne de droite (300 px) : blocs empilés plus serrés, noms sur deux lignes au besoin. */
  .en-colonne { margin-bottom: 0; }
  .tete-colonne { padding: 14px 16px 0; }
  .tete-colonne h2 { margin: 0; font-size: var(--t-17); letter-spacing: var(--interlettrage-titre-petit); }
  .en-colonne .corps { padding: 0 16px 16px; border-top: 0; }
  .en-colonne .colonnes { gap: 8px; }
  .en-colonne .colonnes .passif { padding-left: 6px; }
  .en-colonne .tete { flex-wrap: wrap; gap: 0 6px; font-size: var(--t-13); }
  .en-colonne .bloc { flex-direction: column; align-items: flex-start; justify-content: space-between; gap: 2px; padding: 5px 8px; font-size: var(--t-12); flex-basis: auto; min-height: 0; overflow: visible; }
  .en-colonne .bloc .num { white-space: normal; }
  .en-colonne .bloc .nom { white-space: normal; overflow-wrap: anywhere; hyphens: auto; }
  .en-colonne .bloc em { display: block; }
  .en-colonne .effet { font-size: var(--t-13); line-height: 1.45; }
  @media (max-width: 600px) {
    .bloc { flex-direction: column; align-items: flex-start; gap: 0; }
    .bloc .nom, .bloc .num { white-space: normal; max-width: 100%; }
    /* Chiffres en Geist Mono, plus larges : la variation passe sous le montant. */
    .bloc em { display: block; }
    .colonnes { gap: 8px; }
    summary { flex-wrap: wrap; gap: 4px 14px; }
    .tete { flex-wrap: wrap; gap: 0 8px; }
  }
  @media (prefers-reduced-motion: reduce) { .pile, .bloc { transition: none; } }
</style>
