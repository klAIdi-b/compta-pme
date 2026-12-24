<!--
  Module Facturation, étape 4 : articles et stock (maquette facturation-module.html validée le 30.11.2026, écran 5).
  Le fichier des articles (prix d'achat et de vente, taux de TVA, stock au début de la période, minimum), les
  mouvements de la période, puis l'état du stock que l'élève établit : stock final, valeur au prix d'achat, article à
  recommander, valeur totale. Entraînement : « Vérifier » marque chaque champ ; évaluation : rien n'est affiché.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { controlerChamp, type ChampAttendu } from '../../engine/champs';
  import { champsStock, type ModuleFacturation } from '../../engine/documents-vente';
  import { annee } from '../../engine/dates';
  import { dt, m } from '../format';

  const module: ModuleFacturation = etat.exercice.parametres.facturation!.module!;
  const s = module.stock!;
  const f = module.fichiers;
  const fiche = etat.session!.fiches.facturation!;
  fiche.stock ??= {};
  const saisie = fiche.stock;

  const entrainement = $derived(etat.retour);
  const ferme = $derived(etat.verrouille);
  const an = $derived(annee(etat.exercice.debut));
  const articles = f.articles.filter((a) => a.stock !== undefined);
  const designation = (code: string) => f.articles.find((a) => a.code === code)?.designation ?? code;
  const pc = (dixiemes: number) => `${String(dixiemes / 10).replace('.', ',')} %`;

  const champs = $derived(champsStock(f, s));
  const verifie = $derived(saisie.verifie === '1');
  function etatDe(cle: string): 'juste' | 'faux' | null {
    if (!entrainement || !verifie) return null;
    const ch = champs.find((x) => x.cle === cle);
    return ch ? (controlerChamp(ch, saisie[cle], an) ? 'juste' : 'faux') : null;
  }
  const mention = (e: 'juste' | 'faux' | null) => (e === 'faux' ? 'À revoir' : e === 'juste' ? 'Juste' : '');
  const aRevoir = $derived(entrainement && verifie ? champs.filter((x: ChampAttendu) => controlerChamp(x, saisie[x.cle], an) !== true) : []);
</script>

<p class="consigne">Établissez l'état du stock au {dt(s.date)} d'après le stock du début de la période et les mouvements enregistrés.</p>

<section class="carte">
  <h2>Articles</h2>
  <table class="empile">
    <thead><tr><th>Code</th><th>Désignation</th><th class="montant">Prix d'achat HT</th><th class="montant">Prix de vente HT</th><th>TVA</th><th class="montant">Stock au début</th><th class="montant">Minimum</th></tr></thead>
    <tbody>
      {#each articles as a, i (a.code)}
        <tr class:zebre={i % 2 === 1}>
          <td class="nowrap" data-etiquette="Code">{a.code}</td><td class="large">{a.designation}</td>
          <td class="montant num" data-etiquette="Achat HT">{m(a.prixAchat ?? 0)}</td><td class="montant num" data-etiquette="Vente HT">{m(a.prix)}</td><td data-etiquette="TVA">{pc(a.tauxTva)}</td>
          <td class="montant num" data-etiquette="Au début">{a.stock}</td><td class="montant num" data-etiquette="Minimum">{a.minimum ?? '—'}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>

<section class="carte">
  <h2>Mouvements de stock</h2>
  <table class="empile" style:--colonnes={2}>
    <thead><tr><th>Date</th><th>Article</th><th>Mouvement</th><th class="montant">Quantité</th></tr></thead>
    <tbody>
      {#each s.mouvements as mv, i}
        <tr class:zebre={i % 2 === 1}>
          <td class="nowrap" data-etiquette="Date">{dt(mv.date)}</td><td class="large">{designation(mv.article)}</td><td class="pleine">{mv.libelle}</td>
          <td class="montant num" data-etiquette="Quantité">{mv.quantite > 0 ? `+ ${mv.quantite}` : `− ${-mv.quantite}`}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>

<section class="carte">
  <h2>État du stock au {dt(s.date)}</h2>
  <table class="empile" style:--colonnes={2}>
    <thead><tr><th>Article</th><th class="montant">Stock final</th><th class="montant">Valeur au prix d'achat</th><th>À recommander ?</th></tr></thead>
    <tbody>
      {#each articles as a, i (a.code)}
        {@const es = etatDe(`st:${a.code}`)}
        {@const ev = etatDe(`va:${a.code}`)}
        {@const ec = etatDe(`cmd:${a.code}`)}
        <tr class:zebre={i % 2 === 1}>
          <td class="large">{a.designation}</td>
          <td class="montant" data-etiquette="Stock final" class:faux={es === 'faux'} class:juste={es === 'juste'}>
            <input class="champ num court" inputmode="numeric" aria-label={`Stock final : ${a.designation}`} aria-invalid={es === 'faux'} disabled={ferme} bind:value={saisie[`st:${a.code}`]} />
            <span class="mention">{mention(es)}</span>
          </td>
          <td class="montant" data-etiquette="Valeur au prix d'achat" class:faux={ev === 'faux'} class:juste={ev === 'juste'}>
            <input class="champ num montant-champ" inputmode="decimal" aria-label={`Valeur du stock : ${a.designation}`} aria-invalid={ev === 'faux'} disabled={ferme} bind:value={saisie[`va:${a.code}`]} />
            <span class="mention">{mention(ev)}</span>
          </td>
          <td class="pleine" data-etiquette="À recommander ?" class:faux={ec === 'faux'} class:juste={ec === 'juste'}>
            <select class="champ" aria-label={`À recommander : ${a.designation}`} aria-invalid={ec === 'faux'} disabled={ferme} bind:value={saisie[`cmd:${a.code}`]}>
              <option value="">Choisir…</option><option value="oui">Oui, sous le minimum</option><option value="non">Non</option>
            </select>
            <span class="mention">{mention(ec)}</span>
          </td>
        </tr>
      {/each}
      {#if true}
        {@const et = etatDe('total')}
        <tr class="total">
          <td class="large">Valeur totale du stock</td><td></td>
          <td class="montant" class:faux={et === 'faux'} class:juste={et === 'juste'}>
            <input class="champ num montant-champ" inputmode="decimal" aria-label="Valeur totale du stock" aria-invalid={et === 'faux'} disabled={ferme} bind:value={saisie.total} />
            <span class="mention">{mention(et)}</span>
          </td>
          <td></td>
        </tr>
      {/if}
    </tbody>
  </table>
</section>

<div class="actions">
  <button class="btn btn-principal" disabled={ferme} onclick={() => (saisie.verifie = '1')}>{verifie ? 'Vérifier à nouveau' : 'Vérifier'}</button>
  {#if entrainement && verifie}
    {#if aRevoir.length === 0}<p class="message succes" role="status">État du stock juste.</p>
    {:else}<p class="message erreur" role="status">{aRevoir.length} {aRevoir.length > 1 ? 'éléments à revoir' : 'élément à revoir'} : {aRevoir.map((x) => x.libelle).join(' ; ')}.</p>{/if}
  {:else if verifie}<p class="discret" role="status">État du stock enregistré. Vous pouvez encore le modifier.</p>{/if}
</div>

<style>
  .consigne { margin: 0 0 var(--e-3); }
  .carte { margin-bottom: var(--e-4); overflow-x: auto; }
  .carte h2 { font-size: var(--t-15); }
  .court { width: 80px; text-align: right; }
  .montant-champ { width: 120px; text-align: right; }
  tr.total td { font-weight: 650; }
  .mention { display: block; font-size: var(--t-12); font-weight: 600; }
  .faux .mention { color: var(--c-erreur); }
  .juste .mention { color: var(--c-succes); }
  .actions { display: flex; gap: var(--e-3); align-items: center; flex-wrap: wrap; }
  .actions .message { margin: 0; }
  .nowrap { white-space: nowrap; }
</style>
