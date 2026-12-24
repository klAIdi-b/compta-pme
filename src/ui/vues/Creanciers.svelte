<!--
  Module Facturation, étape 3 : créanciers (maquette facturation-module.html validée le 30.11.2026, écran 4).
  Pour chaque facture du fournisseur : contrôle avec la commande et la réception, montant dû (après correction et note
  de crédit), dernier jour de l'escompte selon la condition de la facture, puis l'ordre de paiement (escompte déduit ou
  non, montant). Enfin, la liste des factures ouvertes à la date du contrôle. Entraînement : « Vérifier » marque chaque
  champ ; évaluation : rien n'est affiché.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { controlerChamp, type ChampAttendu } from '../../engine/champs';
  import {
    calculCreancier, champsCreancier, champsOuvertes, LIBELLES_SITUATION_CREANCIER,
    type FactureFournisseur, type ModuleFacturation, type SituationCreancier,
  } from '../../engine/documents-vente';
  import { annee } from '../../engine/dates';
  import { dt, m } from '../format';

  const module: ModuleFacturation = etat.exercice.parametres.facturation!.module!;
  const c = module.creanciers!;
  const fiche = etat.session!.fiches.facturation!;
  for (const fa of c.factures) fiche.paiements[fa.numero] ??= {};
  fiche.paiements.ouvertes ??= {};
  const ouvertes = fiche.paiements.ouvertes;

  const entrainement = $derived(etat.retour);
  const ferme = $derived(etat.verrouille);
  const an = $derived(annee(etat.exercice.debut));
  const SITUATIONS = Object.keys(LIBELLES_SITUATION_CREANCIER) as SituationCreancier[];
  const fournisseur = (code: string) => c.fournisseurs.find((x) => x.code === code);
  const pc = (dixiemes: number) => `${String(dixiemes / 10).replace('.', ',')} %`;
  const DEPART = { facture: 'dès la date de la facture', livraison: 'dès la livraison', noteCredit: 'dès la note de crédit' };

  const verifie = $derived(ouvertes.verifie === '1');
  function etatDe(champs: ChampAttendu[], saisie: Record<string, string>, cle: string): 'juste' | 'faux' | null {
    if (!entrainement || !verifie) return null;
    const ch = champs.find((x) => x.cle === cle);
    if (!ch) return null;
    return controlerChamp(ch, saisie[cle], an) ? 'juste' : 'faux';
  }
  const mention = (e: 'juste' | 'faux' | null) => (e === 'faux' ? 'À revoir' : e === 'juste' ? 'Juste' : '');
  const champsOuv = $derived(champsOuvertes(c));
  const aRevoir = $derived.by(() => {
    if (!entrainement || !verifie) return [];
    const r: ChampAttendu[] = [];
    for (const fa of c.factures) r.push(...champsCreancier(fa).filter((x) => controlerChamp(x, fiche.paiements[fa.numero]![x.cle], an) !== true));
    r.push(...champsOuv.filter((x) => controlerChamp(x, ouvertes[x.cle], an) !== true));
    return r;
  });
  /** Total facturé, tel qu'il figure sur la facture du fournisseur (calcul du moteur). */
  const totalFacture = (fa: FactureFournisseur) => {
    const k = calculCreancier(fa);
    return { ht: k.htFacture, tva: k.tvaFacture, ttc: k.facture };
  };
</script>

<p class="consigne">
  Contrôlez chaque facture avec la commande et la réception, calculez le montant dû et le dernier jour de l'escompte,
  préparez les ordres de paiement demandés, puis établissez la liste des factures ouvertes au {dt(c.date)}.
</p>

{#each c.factures as fa (fa.numero)}
  {@const saisie = fiche.paiements[fa.numero]!}
  {@const champs = champsCreancier(fa)}
  {@const fo = fournisseur(fa.fournisseur)}
  {@const tot = totalFacture(fa)}
  <section class="carte">
    <h2>Facture {fa.numero} · {fo?.nom ?? fa.fournisseur} <span class="discret">du {dt(fa.date)}, livrée le {dt(fa.dateLivraison)}</span></h2>
    <div class="corps-carte">
      <p class="conditions">
        Conditions : {fa.delaiNet} jours net{#if fa.escompte}, <span class="num">{pc(fa.escompte.taux)}</span> d'escompte à {fa.escompte.jours} jours {DEPART[fa.escompte.depart]}{/if}.
      </p>
      <table class="controle empile" style:--colonnes={2}>
        <thead><tr><th>Article</th><th class="montant">Commandé</th><th class="montant">Reçu en bon état</th><th class="montant">Facturé</th><th class="montant">Prix HT</th></tr></thead>
        <tbody>
          {#each fa.lignes as l}
            <tr><td class="large">{l.designation}</td><td class="montant num" data-etiquette="Commandé">{l.commande}</td><td class="montant num" data-etiquette="Reçu en bon état">{l.livre}</td><td class="montant num" data-etiquette="Facturé">{l.facture}</td><td class="montant num" data-etiquette="Prix HT">{m(l.prix)}</td></tr>
          {/each}
          <tr class="total"><td colspan="4" class="pleine">Total facturé : {m(tot.ht)} + TVA {pc(fa.tauxTva)} {m(tot.tva)}</td><td class="montant num pleine">{m(tot.ttc)}</td></tr>
        </tbody>
      </table>
      {#if fa.remarque}<p class="remarque">{fa.remarque}</p>{/if}
      {#if fa.noteCredit}<p class="remarque">Note de crédit <span class="num">{fa.noteCredit.numero}</span> du {dt(fa.noteCredit.date)} : <span class="num">{m(fa.noteCredit.montant)}</span> TVA comprise.</p>{/if}

      <div class="grille">
        {@render champ(champs, saisie, 'du', 'Montant dû après contrôle (TVA comprise)', '0.00')}
        {#if fa.escompte}{@render champ(champs, saisie, 'escompteJusquau', "Escompte valable jusqu'au", 'JJ.MM.AAAA')}{/if}
      </div>

      {#if fa.paiement}
        {@const e = etatDe(champs, saisie, 'escompte')}
        <div class="ordre">
          <h3>Ordre de paiement · exécution le {dt(fa.paiement)}</h3>
          <p class="discret petit">Bénéficiaire : {fo?.nom} · IBAN {fo?.iban} · référence {fa.numero}</p>
          <div class="grille">
            <div class="groupe" class:faux={e === 'faux'} class:juste={e === 'juste'}>
              <span aria-hidden="true">Escompte déduit ?</span>
              <select class="champ" aria-label={`Facture ${fa.numero} : escompte déduit ?`} aria-invalid={e === 'faux'} disabled={ferme} bind:value={saisie.escompte}>
                <option value="">Choisir…</option>
                <option value="oui">Oui, payé dans le délai d'escompte</option>
                <option value="non">Non</option>
              </select>
              <span class="mention">{mention(e)}</span>
            </div>
            {@render champ(champs, saisie, 'montant', 'Montant à payer', '0.00')}
          </div>
        </div>
      {:else}
        <p class="discret">Aucun ordre de paiement à préparer pour cette facture.</p>
      {/if}
    </div>
  </section>
{/each}

{#snippet champ(champs: ChampAttendu[], saisie: Record<string, string>, cle: string, libelle: string, indication: string)}
  {@const e = etatDe(champs, saisie, cle)}
  <div class="groupe" class:faux={e === 'faux'} class:juste={e === 'juste'}>
    <span aria-hidden="true">{libelle}</span>
    <input class="champ num" inputmode={indication === 'JJ.MM.AAAA' ? 'text' : 'decimal'} placeholder={indication} aria-label={champs.find((x) => x.cle === cle)?.libelle ?? libelle} aria-invalid={e === 'faux'} disabled={ferme} bind:value={saisie[cle]} />
    <span class="mention">{mention(e)}</span>
  </div>
{/snippet}

<section class="carte">
  <h2>Factures des fournisseurs ouvertes au {dt(c.date)}</h2>
  <table class="empile" style:--colonnes={2}>
    <thead><tr><th>Facture</th><th>Fournisseur</th><th>Conditions</th><th>Situation</th><th class="montant">Reste à payer</th></tr></thead>
    <tbody>
      {#each c.factures as fa, i (fa.numero)}
        {@const es = etatDe(champsOuv, ouvertes, `s:${fa.numero}`)}
        {@const er = etatDe(champsOuv, ouvertes, `r:${fa.numero}`)}
        <tr class:zebre={i % 2 === 1}>
          <td class="nowrap num" data-etiquette="Facture">{fa.numero}</td>
          <td class="large">{fournisseur(fa.fournisseur)?.nom}</td>
          <td class="nowrap" data-etiquette="Conditions">{fa.delaiNet} jours net</td>
          <td class="pleine" data-etiquette="Situation" class:faux={es === 'faux'} class:juste={es === 'juste'}>
            <select class="champ" aria-label={`Situation de la facture ${fa.numero}`} aria-invalid={es === 'faux'} disabled={ferme} bind:value={ouvertes[`s:${fa.numero}`]}>
              <option value="">Choisir…</option>
              {#each SITUATIONS as s}<option value={s}>{LIBELLES_SITUATION_CREANCIER[s]}</option>{/each}
            </select>
            <span class="mention">{mention(es)}</span>
          </td>
          <td data-etiquette="Reste à payer" class:faux={er === 'faux'} class:juste={er === 'juste'}>
            <input class="champ num montant" inputmode="decimal" aria-label={`Reste à payer, facture ${fa.numero}`} aria-invalid={er === 'faux'} disabled={ferme} bind:value={ouvertes[`r:${fa.numero}`]} />
            <span class="mention">{mention(er)}</span>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>

<div class="actions">
  <button class="btn btn-principal" disabled={ferme} onclick={() => (ouvertes.verifie = '1')}>{verifie ? 'Vérifier à nouveau' : 'Vérifier'}</button>
  {#if entrainement && verifie}
    {#if aRevoir.length === 0}
      <p class="message succes" role="status">Tout est juste.</p>
    {:else}
      <p class="message erreur" role="status">{aRevoir.length} {aRevoir.length > 1 ? 'éléments à revoir' : 'élément à revoir'} : {aRevoir.map((x) => x.libelle).join(' ; ')}.</p>
    {/if}
  {:else if verifie}
    <p class="discret" role="status">Saisie enregistrée. Vous pouvez encore la modifier.</p>
  {/if}
</div>
<p class="discret note">Inscrivez 0 comme reste d'une facture payée. Ensuite, comptabilisez les factures et les paiements au journal si l'exercice le demande.</p>

<style>
  .consigne { margin: 0 0 var(--e-3); }
  .carte { margin-bottom: var(--e-4); overflow-x: auto; }
  .carte h2 { font-size: var(--t-15); }
  .conditions { margin: 0 0 var(--e-3); }
  .controle { max-width: 720px; margin-bottom: var(--e-2); }
  .controle tr.total td { font-weight: 650; }
  .remarque { margin: var(--e-2) 0 0; font-size: var(--t-13); background: var(--c-zebra); border-left: 3px solid var(--c-structure); padding: var(--e-1) var(--e-2); max-width: 720px; }
  .grille { display: grid; grid-template-columns: repeat(2, minmax(0, 260px)); gap: var(--e-3); margin-top: var(--e-3); }
  @media (max-width: 600px) { .grille { grid-template-columns: 1fr; } }
  .groupe { display: grid; gap: var(--e-1); font-size: var(--t-13); font-weight: 600; color: var(--c-texte-2); }
  .groupe .champ { font-weight: normal; color: var(--c-texte); }
  .ordre { margin-top: var(--e-4); border-top: 1px solid var(--c-bordure-3); padding-top: var(--e-3); }
  .ordre h3 { font-size: var(--t-14); margin: 0 0 var(--e-1); color: var(--c-encre); }
  td .champ { max-width: 280px; }
  td .champ.montant { width: 110px; text-align: right; }
  .mention { display: block; font-size: var(--t-12); font-weight: 600; }
  .faux .mention { color: var(--c-erreur); }
  .juste .mention { color: var(--c-succes); }
  .actions { display: flex; gap: var(--e-3); align-items: center; flex-wrap: wrap; }
  .actions .message { margin: 0; }
  .petit { font-size: var(--t-12); }
  .nowrap { white-space: nowrap; }
  .note { margin-top: var(--e-2); }
</style>
