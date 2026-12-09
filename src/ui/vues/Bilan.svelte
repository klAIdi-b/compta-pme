<script lang="ts">
  import { etat } from '../etat.svelte';
  import { bilan } from '../../engine/statements';
  import { estBoucle } from '../../engine/closing';
  import { dt, m } from '../format';
  import EtatEnCompte from '../composants/EtatEnCompte.svelte';
  import LigneEquilibre from '../composants/LigneEquilibre.svelte';

  const d = $derived(etat.dossier);
  let quel = $state<'actuel' | 'ouverture'>('actuel');
  const source = $derived(quel === 'ouverture' ? { ...d, ecritures: [] } : d);
  const b = $derived(bilan(source));
  const boucle = $derived(d.ecritures.length > 0 && estBoucle(d));
  const derniereDate = $derived(d.ecritures.reduce((x, e) => (e.date > x ? e.date : x), d.debut));
  const titre = $derived(
    quel === 'ouverture'
      ? `Bilan d'ouverture au ${dt(d.debut)}`
      : boucle
        ? `Bilan de clôture au ${dt(d.fin)}`
        : `Bilan au ${dt(derniereDate)}`,
  );
  /** Chiffres clés lus dans le bilan affiché (liquidités = comptes 1000 à 1059, comme le tableau des flux). */
  const postes = $derived(b.actif.flatMap((g) => g.postes));
  const liquidites = $derived(postes.filter((p) => p.numero >= '1000' && p.numero <= '1059').reduce((x, p) => x + p.montant, 0));
  const capitauxPropres = $derived(b.passif.find((g) => g.titre === 'Capitaux propres')?.total ?? 0);
</script>

<div class="titre">
  <h1>{titre}</h1>
  <div class="options">
    <div class="segments" role="group" aria-label="Bilan affiché">
      <button aria-pressed={quel === 'ouverture'} onclick={() => (quel = 'ouverture')}>Ouverture</button>
      <button aria-pressed={quel === 'actuel'} onclick={() => (quel = 'actuel')}>Actuel</button>
    </div>
    <label><input type="checkbox" bind:checked={etat.prefs.numerosComptes} /> Numéros de comptes</label>
    <span class="discret">Montants en CHF</span>
  </div>
</div>

{#if quel === 'actuel' && !boucle && d.ecritures.length > 0}
  <div class="info bandeau">
    <b>Bilan provisoire.</b> L'exercice n'est pas bouclé :
    {#if b.resultat > 0}le bénéfice de l'exercice figure dans les capitaux propres.
    {:else if b.resultat < 0}la perte de l'exercice figure à l'actif.
    {:else}le résultat de l'exercice est nul.{/if}
  </div>
{/if}

<div class="synthese" aria-label="Synthèse du bilan">
  <div><span>Total du bilan</span><b class="num">{m(b.totalActif)}</b></div>
  <div><span>Liquidités</span><b class="num">{m(liquidites)}</b></div>
  <div><span>Capitaux propres</span><b class="num">{m(capitauxPropres)}</b></div>
  <div>
    <span>{b.resultat < 0 ? "Perte de l'exercice" : "Bénéfice de l'exercice"}</span>
    <b class="num" class:negatif={b.resultat < 0}>{m(Math.abs(b.resultat))}</b>
  </div>
</div>

<EtatEnCompte
  gauche={{ titre: 'Actif', groupes: b.actif, total: b.totalActif, libelleTotal: "Total de l'actif" }}
  droite={{ titre: 'Passif', groupes: b.passif, total: b.totalPassif, libelleTotal: 'Total du passif' }}
  numeros={etat.prefs.numerosComptes}
  cotes
/>

<!-- Ligne d'équilibre (direction « Partie double ») : total de l'actif = total du passif. -->
<div class="egalite">
  <LigneEquilibre gauche="Total de l'actif" droite="Total du passif" montantGauche={b.totalActif} montantDroite={b.totalPassif} compact>
    {#snippet verdict()}
      {#if b.equilibre}<p class="ok verdict-eq">Total de l'actif = total du passif</p>{/if}
    {/snippet}
  </LigneEquilibre>
  {#if !b.equilibre}
    <p class="alerte">Le total de l'actif ne correspond pas au total du passif. Vérifiez le bilan d'ouverture.</p>
  {/if}
</div>

<style>
  .options { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }
  .bandeau { margin-bottom: 16px; }
  .synthese { display: flex; flex-wrap: wrap; background: var(--c-fond); border: 1px solid var(--c-bordure-2); border-radius: var(--rayon); margin-bottom: 18px; }
  .synthese div { flex: 1 1 160px; padding: 12px 18px; border-left: 1px solid var(--c-bordure-2); }
  .synthese div:first-child { border-left: 0; }
  .synthese span { display: block; font-size: var(--t-13); color: var(--c-texte-2); }
  .synthese b { font-size: var(--t-17); }
  .synthese b.negatif { color: var(--c-negatif); }
  .egalite { display: grid; margin-top: var(--e-4); padding: var(--e-3) var(--e-4); background: var(--c-fond); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); }
  .egalite p { margin: 0; }
  .egalite .alerte { margin-top: var(--e-3); }
  .verdict-eq { font-size: var(--t-14); }
</style>
