<!--
  Données de base de la facturation (demande de l'enseignant du 01.12.2026 : se rapprocher de la pratique, comme les
  logiciels de gestion) : fichiers des clients, des articles (liste de prix) et des conditions de paiement, consultables
  pendant tout l'exercice, téléchargeables pour Excel (CSV) ou en PDF.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import type { ModuleFacturation } from '../../engine/documents-vente';
  import { enCsv, prixTtcDuModule, tableArticles, tableClients, tableConditions, type TableDonnees } from '../../engine/donnees-base';
  import { nomFichier } from '../../io/fichiers';
  import { telechargerBlob } from '../fichiers-navigateur';

  const module: ModuleFacturation = etat.exercice.parametres.facturation!.module!;
  const f = module.fichiers;
  const tables: TableDonnees[] = [tableArticles(f.articles, prixTtcDuModule(module)), tableClients(f.clients), tableConditions(f.conditions)];
  let enCours = $state(false);
  let erreur = $state('');

  function csv(t: TableDonnees) {
    telechargerBlob(nomFichier([f.entreprise.nom, t.titre.split(' ')[0]!], '.csv'), new Blob([enCsv(t)], { type: 'text/csv;charset=utf-8' }));
  }
  async function pdf() {
    erreur = '';
    enCours = true;
    try {
      const { pdfDonneesBase } = await import('../../pdf/document-recu');
      telechargerBlob(nomFichier([f.entreprise.nom, 'donnees de base'], '.pdf'), await pdfDonneesBase(f.entreprise.nom, tables));
    } catch (e) {
      erreur = `Le PDF n'a pas pu être créé : ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      enCours = false;
    }
  }
</script>

<div class="titre">
  <h1>Données de base</h1>
  <span class="sous">Les fichiers de l'entreprise, comme dans un logiciel de gestion : prix des articles, adresses des clients, conditions</span>
</div>

<div class="actions">
  <button class="btn" disabled={enCours} onclick={pdf}>{enCours ? 'Création…' : 'Tout imprimer (PDF)'}</button>
  {#if erreur}<p class="message erreur" role="alert">{erreur}</p>{/if}
</div>

{#each tables as t (t.titre)}
  <section class="carte">
    <div class="tete">
      <h2>{t.titre}</h2>
      <button class="btn btn-petit" onclick={() => csv(t)}>Télécharger pour Excel (CSV)</button>
    </div>
    <table>
      <thead><tr>{#each t.entetes as e, i}<th class:montant={t.nombres.includes(i)}>{e}</th>{/each}</tr></thead>
      <tbody>
        {#each t.lignes as l, j}
          <tr class:zebre={j % 2 === 1}>{#each l as x, i}<td class:montant={t.nombres.includes(i)} class:num={t.nombres.includes(i)} class:nowrap={i === 0}>{x}</td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </section>
{/each}

<style>
  .actions { display: flex; gap: var(--e-3); align-items: center; flex-wrap: wrap; margin-bottom: var(--e-3); }
  .actions .message { margin: 0; }
  .carte { margin-bottom: var(--e-4); overflow-x: auto; }
  .tete { display: flex; justify-content: space-between; align-items: center; gap: var(--e-3); flex-wrap: wrap; padding: var(--e-2) var(--e-3); border-bottom: 1px solid var(--c-bordure-2); }
  .tete h2 { font-size: var(--t-15); margin: 0; }
  .nowrap { white-space: nowrap; }
</style>
