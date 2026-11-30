<!--
  Module Facturation, étape 5 : préparation d'un cas par l'enseignant, dans l'éditeur d'exercice (maquette
  facturation-module.html validée le 30.11.2026, question 4). Fichiers de base (entreprise, clients, articles,
  conditions), documents de vente à établir (positions commandées et livrées : la commande et le bulletin de livraison
  se déduisent), puis les parties avancées (pièces à traiter, débiteurs, créanciers, stock) en données structurées.
  Le corrigé se calcule seul à partir de ces données.
-->
<script lang="ts">
  import {
    calculDocument, type ArticleFacturation, type ClientFacturation, type ConditionsPaiement, type DocumentAEtablir,
    type ModuleFacturation,
  } from '../../engine/documents-vente';
  import { lireDate } from '../../engine/dates';
  import { formatMontant, lireMontant, type Centimes } from '../../engine/money';
  import { dt } from '../format';
  import { facturationAnimalerie } from '../../data/exercices-facturation-module';
  import { dialogue } from '../dialogue.svelte';

  let { module = $bindable(), raisonSociale, debut }: { module: ModuleFacturation | null; raisonSociale: string; debut: string } = $props();

  const fr = (c: Centimes | undefined) => (c === undefined ? '' : formatMontant(c));
  const centimes = (t: string): Centimes | undefined => {
    const c = lireMontant(t.replace(/['’\s]/g, ''));
    return c === null ? undefined : c;
  };
  const TAUX = [{ v: 81, l: '8,1 %' }, { v: 26, l: '2,6 %' }, { v: 38, l: '3,8 %' }, { v: 0, l: 'sans TVA' }];

  function creer(exemple: boolean) {
    const m: ModuleFacturation = exemple
      ? structuredClone($state.snapshot(facturationAnimalerie.parametres.facturation!.module!))
      : {
          calculsEleve: true,
          fichiers: {
            entreprise: { nom: raisonSociale, rue: '', numero: '', npa: '', localite: 'Genève', iban: 'CH52 0483 5012 3456 7100 0', numeroTva: 'CHE-000.000.000 TVA' },
            clients: [],
            articles: [],
            conditions: [
              { code: '30N', libelle: '30 jours net', delaiNet: 30 },
              { code: '30-2-10', libelle: '30 jours net, 2 % à 10 jours', delaiNet: 30, escompte: { taux: 20, jours: 10 } },
            ],
          },
          documents: [],
        };
    module = m;
    commandes = positionsDe(m);
    avance = avanceDe(m);
  }

  const prochain = (prefixe: string, codes: string[]) => {
    let i = codes.length + 1;
    while (codes.includes(`${prefixe}${String(i).padStart(3, '0')}`)) i++;
    return `${prefixe}${String(i).padStart(3, '0')}`;
  };
  function ajouterClient() {
    module!.fichiers.clients.push({ code: prochain('C-', module!.fichiers.clients.map((c) => c.code)), nom: '', rue: '', numero: '', npa: '', localite: 'Genève' });
  }
  function ajouterArticle() {
    module!.fichiers.articles.push({ code: prochain('A-', module!.fichiers.articles.map((a) => a.code)), designation: '', prix: 0, tauxTva: 81 });
  }
  function ajouterCondition() {
    module!.fichiers.conditions.push({ code: prochain('K-', module!.fichiers.conditions.map((c) => c.code)), libelle: '', delaiNet: 30 });
  }
  function ajouterDocument() {
    const numeros = module!.documents.map((d) => Number(d.attendu.numero)).filter((n) => !Number.isNaN(n));
    const numero = String(numeros.length ? Math.max(...numeros) + 1 : 4001);
    module!.documents.push({
      consigne: '',
      sources: [],
      attendu: { numero, date: debut, client: module!.fichiers.clients[0]?.code ?? '', conditions: module!.fichiers.conditions[0]?.code ?? '', lignes: [] },
    });
    commandes[module!.documents.length - 1] = [];
  }

  /** Positions commandées et livrées de chaque document : la commande et le bulletin de livraison s'en déduisent. */
  type Position = { article: string; commande: number; livre: number };
  const positionsDe = (m: ModuleFacturation | null): Position[][] =>
    (m?.documents ?? []).map((d) => {
      const cmd = d.sources.find((s) => s.type === 'commande');
      const liv = d.sources.find((s) => s.type === 'livraison');
      const codes = [...new Set([...(cmd?.lignes ?? []), ...(liv?.lignes ?? d.attendu.lignes)].map((l) => l.article))];
      return codes.map((a) => ({
        article: a,
        commande: cmd?.lignes.find((l) => l.article === a)?.quantite ?? d.attendu.lignes.find((l) => l.article === a)?.quantite ?? 0,
        livre: (liv?.lignes ?? d.attendu.lignes).find((l) => l.article === a)?.quantite ?? 0,
      }));
    });
  // svelte-ignore state_referenced_locally
  let commandes = $state<Position[][]>(positionsDe(module));
  /**
   * Met à jour le document attendu et les lignes de ses pièces sources d'après les positions saisies. Les pièces
   * existantes gardent leur numéro, leur date et leur remarque ; une note de crédit n'a pas de commande (retour).
   */
  function synchroniser(i: number) {
    const d: DocumentAEtablir = module!.documents[i]!;
    const p = commandes[i] ?? [];
    const nc = d.attendu.type === 'note-credit';
    d.attendu.lignes = p.filter((x) => x.article && x.livre > 0).map((x) => ({ article: x.article, quantite: x.livre }));
    const cmd = d.sources.find((s) => s.type === 'commande');
    const liv = d.sources.find((s) => s.type === 'livraison');
    const lignesCmd = p.filter((x) => x.article && x.commande > 0).map((x) => ({ article: x.article, quantite: x.commande }));
    d.sources = [
      ...(nc ? [] : [{ ...(cmd ?? { type: 'commande' as const, numero: `Commande du ${dt(d.attendu.date)}`, date: d.attendu.date }), lignes: lignesCmd }]),
      { ...(liv ?? { type: 'livraison' as const, numero: nc ? `Retour du ${dt(d.attendu.date)}` : `BL-${d.attendu.numero}`, date: d.attendu.date }), lignes: d.attendu.lignes },
    ];
  }
  function ajouterPosition(i: number) {
    (commandes[i] ??= []).push({ article: module!.fichiers.articles[0]?.code ?? '', commande: 1, livre: 1 });
    synchroniser(i);
  }

  // Parties avancées : données structurées (JSON), contrôlées à la saisie.
  const avanceDe = (m: ModuleFacturation | null) => (m ? JSON.stringify({ pieces: m.pieces, debiteurs: m.debiteurs, creanciers: m.creanciers, stock: m.stock }, null, 2) : '');
  // svelte-ignore state_referenced_locally
  let avance = $state(avanceDe(module));
  let erreurAvance = $state('');
  function appliquerAvance() {
    try {
      const o = avance.trim() ? JSON.parse(avance) : {};
      module!.pieces = o.pieces ?? undefined;
      module!.debiteurs = o.debiteurs ?? undefined;
      module!.creanciers = o.creanciers ?? undefined;
      module!.stock = o.stock ?? undefined;
      erreurAvance = '';
    } catch (e) {
      erreurAvance = `Données illisibles : ${(e as Error).message}. Vérifiez les guillemets, les virgules et les accolades.`;
    }
  }

  async function retirerModule() {
    const oui = await dialogue.demander({
      titre: 'Retirer le module Facturation ?',
      texte: ["Les fichiers et les documents préparés seront retirés de l'exercice quand vous l'enregistrerez."],
      confirmer: 'Retirer le module', annuler: 'Garder le module', danger: true,
    });
    if (oui) { module = null; commandes = []; avance = ''; }
  }

  const erreursDoc = (i: number) => {
    const r = calculDocument(module!.fichiers, module!.documents[i]!.attendu);
    return r.ok ? [] : r.erreurs;
  };
</script>

<section class="carte">
  <h2>Module Facturation (documents de vente, débiteurs, créanciers, stock)</h2>
  <div class="corps-carte">
    {#if !module}
      <p>Le module Facturation fait établir de vrais documents à l'élève (factures, rappels, ordres de paiement, état du stock). Les écritures restent à passer au journal.</p>
      <div class="actions">
        <button class="btn" onclick={() => creer(false)}>Ajouter le module (vide)</button>
        <button class="btn" onclick={() => creer(true)}>Partir de l'exemple « Animalerie du Rhône »</button>
      </div>
    {:else}
      <label class="case"><input type="checkbox" bind:checked={module.calculsEleve} /> L'élève calcule lui-même les montants (sinon le module les calcule et seul le contenu est corrigé)</label>

      <h3>Entreprise</h3>
      <div class="grille">
        <label>Raison sociale <input class="champ" bind:value={module.fichiers.entreprise.nom} /></label>
        <label>Titulaire <input class="champ" bind:value={module.fichiers.entreprise.titulaire} /></label>
        <label>Rue <input class="champ" bind:value={module.fichiers.entreprise.rue} /></label>
        <label>Numéro <input class="champ" bind:value={module.fichiers.entreprise.numero} /></label>
        <label>NPA <input class="champ" bind:value={module.fichiers.entreprise.npa} /></label>
        <label>Localité <input class="champ" bind:value={module.fichiers.entreprise.localite} /></label>
        <label>IBAN (fictif) <input class="champ" bind:value={module.fichiers.entreprise.iban} /></label>
        <label>Numéro TVA <input class="champ" bind:value={module.fichiers.entreprise.numeroTva} /></label>
      </div>

      <h3>Clients</h3>
      <div class="tableau">
        <table>
          <thead><tr><th>Code</th><th>Nom</th><th>Rue</th><th>N°</th><th>NPA</th><th>Localité</th><th>Pays</th><th><span class="sr">Retirer</span></th></tr></thead>
          <tbody>
            {#each module.fichiers.clients as c, i (i)}
              {@render ligneClient(c, i)}
            {/each}
          </tbody>
        </table>
      </div>
      <button class="btn btn-petit" onclick={ajouterClient}>+ Client</button>

      <h3>Articles</h3>
      <p class="petit discret">Prix de vente hors TVA, ou TVA comprise si les documents sont établis en prix TVA comprise (liste de prix).</p>
      <div class="tableau">
        <table>
          <thead><tr><th>Code</th><th>Désignation</th><th>Prix de vente</th><th>TVA</th><th>Unité</th><th>Prix d'achat</th><th>Stock</th><th>Minimum</th><th><span class="sr">Retirer</span></th></tr></thead>
          <tbody>
            {#each module.fichiers.articles as a, i (i)}
              {@render ligneArticle(a, i)}
            {/each}
          </tbody>
        </table>
      </div>
      <button class="btn btn-petit" onclick={ajouterArticle}>+ Article</button>

      <h3>Conditions de paiement</h3>
      <div class="tableau">
        <table>
          <thead><tr><th>Code</th><th>Libellé</th><th>Jours net</th><th>Escompte %</th><th>Jours d'escompte</th><th><span class="sr">Retirer</span></th></tr></thead>
          <tbody>
            {#each module.fichiers.conditions as k, i (i)}
              {@render ligneCondition(k, i)}
            {/each}
          </tbody>
        </table>
      </div>
      <button class="btn btn-petit" onclick={ajouterCondition}>+ Conditions</button>

      <h3>Documents à établir par l'élève</h3>
      {#each module.documents as d, i (i)}
        <div class="document">
          <div class="grille">
            <label>Type
              <select class="champ" value={d.attendu.type ?? 'facture'} onchange={(e) => { d.attendu.type = e.currentTarget.value === 'note-credit' ? 'note-credit' : undefined; synchroniser(i); }}>
                <option value="facture">Facture</option><option value="note-credit">Note de crédit</option>
              </select>
            </label>
            <label>Numéro <input class="champ" bind:value={d.attendu.numero} onchange={() => synchroniser(i)} /></label>
            <label>Date (JJ.MM.AAAA) <input class="champ" value={dt(d.attendu.date)} onchange={(e) => { d.attendu.date = lireDate(e.currentTarget.value) ?? d.attendu.date; synchroniser(i); }} /></label>
            <label>Client
              <select class="champ" bind:value={d.attendu.client}>{#each module.fichiers.clients as c}<option value={c.code}>{c.nom || c.code}</option>{/each}</select>
            </label>
            <label>Conditions
              <select class="champ" bind:value={d.attendu.conditions}>{#each module.fichiers.conditions as k}<option value={k.code}>{k.libelle || k.code}</option>{/each}</select>
            </label>
            <label>Rabais % <input class="champ num" inputmode="decimal" value={d.attendu.rabais ? String(d.attendu.rabais / 10) : ''} onchange={(e) => { const v = Math.round(Number(e.currentTarget.value.replace(',', '.')) * 10) || 0; d.attendu.rabais = v || undefined; }} /></label>
            <label>Frais de port <input class="champ num" inputmode="decimal" value={fr(d.attendu.fraisPort)} onchange={(e) => (d.attendu.fraisPort = centimes(e.currentTarget.value) || undefined)} /></label>
            <label class="case"><input type="checkbox" bind:checked={d.attendu.portTTC} /> Port donné TVA comprise</label>
          </div>
          <label class="bloc">Consigne pour l'élève <textarea class="champ" rows="2" bind:value={d.consigne}></textarea></label>
          <table>
            <thead><tr><th>Article</th><th>Commandé</th><th>Livré (facturé)</th><th><span class="sr">Retirer</span></th></tr></thead>
            <tbody>
              {#each commandes[i] ?? [] as p, j (j)}
                <tr>
                  <td><select class="champ" aria-label={`Article de la position ${j + 1}`} bind:value={p.article} onchange={() => synchroniser(i)}>{#each module.fichiers.articles as a}<option value={a.code}>{a.designation || a.code}</option>{/each}</select></td>
                  <td><input class="champ num court" inputmode="numeric" aria-label={`Quantité commandée, position ${j + 1}`} bind:value={p.commande} onchange={() => synchroniser(i)} /></td>
                  <td><input class="champ num court" inputmode="numeric" aria-label={`Quantité livrée, position ${j + 1}`} bind:value={p.livre} onchange={() => synchroniser(i)} /></td>
                  <td><button class="btn btn-petit" aria-label={`Retirer la position ${j + 1} du document ${d.attendu.numero}`} onclick={() => { commandes[i]!.splice(j, 1); synchroniser(i); }}>×</button></td>
                </tr>
              {/each}
            </tbody>
          </table>
          <div class="actions">
            <button class="btn btn-petit" onclick={() => ajouterPosition(i)}>+ Position</button>
            <button class="btn btn-petit btn-danger" onclick={() => { module!.documents.splice(i, 1); commandes.splice(i, 1); }}>Retirer le document</button>
          </div>
          {#each erreursDoc(i) as e}<p class="message erreur" role="status">{e}</p>{/each}
        </div>
      {/each}
      <button class="btn" onclick={ajouterDocument}>+ Document à établir</button>

      <h3>Parties avancées : pièces à traiter, débiteurs, créanciers, stock</h3>
      <p class="petit discret">Données structurées (format JSON), à partir d'un exercice fourni : copiez-les, adaptez noms, dates et montants, puis appliquez. Le corrigé se calcule seul.</p>
      <textarea class="champ code" rows="10" bind:value={avance} aria-label="Parties avancées du module, au format JSON"></textarea>
      <div class="actions"><button class="btn btn-petit" onclick={appliquerAvance}>Appliquer</button></div>
      {#if erreurAvance}<p class="message erreur" role="alert">{erreurAvance}</p>{/if}

      <div class="actions"><button class="btn btn-petit btn-danger" onclick={retirerModule}>Retirer le module de l'exercice</button></div>
    {/if}
  </div>
</section>

{#snippet ligneClient(c: ClientFacturation, i: number)}
  <tr>
    <td><input class="champ court" aria-label="Code du client" bind:value={c.code} /></td>
    <td><input class="champ" aria-label="Nom du client" bind:value={c.nom} /></td>
    <td><input class="champ" aria-label="Rue" bind:value={c.rue} /></td>
    <td><input class="champ court" aria-label="Numéro" bind:value={c.numero} /></td>
    <td><input class="champ court" aria-label="NPA" bind:value={c.npa} /></td>
    <td><input class="champ" aria-label="Localité" bind:value={c.localite} /></td>
    <td><input class="champ court" aria-label="Pays (CH, DE…)" bind:value={c.pays} placeholder="CH" /></td>
    <td><button class="btn btn-petit" aria-label="Retirer le client" onclick={() => module!.fichiers.clients.splice(i, 1)}>×</button></td>
  </tr>
{/snippet}

{#snippet ligneArticle(a: ArticleFacturation, i: number)}
  <tr>
    <td><input class="champ court" aria-label="Code de l'article" bind:value={a.code} /></td>
    <td><input class="champ" aria-label="Désignation" bind:value={a.designation} /></td>
    <td><input class="champ num moyen" aria-label="Prix de vente" value={fr(a.prix)} onchange={(e) => (a.prix = centimes(e.currentTarget.value) ?? 0)} /></td>
    <td><select class="champ" aria-label="Taux de TVA" bind:value={a.tauxTva}>{#each TAUX as t}<option value={t.v}>{t.l}</option>{/each}</select></td>
    <td><input class="champ court" aria-label="Unité" bind:value={a.unite} placeholder="pce" /></td>
    <td><input class="champ num moyen" aria-label="Prix d'achat hors TVA" value={fr(a.prixAchat)} onchange={(e) => (a.prixAchat = centimes(e.currentTarget.value))} /></td>
    <td><input class="champ num court" aria-label="Stock au début" inputmode="numeric" value={a.stock ?? ''} onchange={(e) => (a.stock = e.currentTarget.value.trim() === '' ? undefined : Number(e.currentTarget.value))} /></td>
    <td><input class="champ num court" aria-label="Stock minimum" inputmode="numeric" value={a.minimum ?? ''} onchange={(e) => (a.minimum = e.currentTarget.value.trim() === '' ? undefined : Number(e.currentTarget.value))} /></td>
    <td><button class="btn btn-petit" aria-label="Retirer l'article" onclick={() => module!.fichiers.articles.splice(i, 1)}>×</button></td>
  </tr>
{/snippet}

{#snippet ligneCondition(k: ConditionsPaiement, i: number)}
  <tr>
    <td><input class="champ court" aria-label="Code des conditions" bind:value={k.code} /></td>
    <td><input class="champ" aria-label="Libellé des conditions" bind:value={k.libelle} /></td>
    <td><input class="champ num court" aria-label="Jours net" inputmode="numeric" bind:value={k.delaiNet} /></td>
    <td><input class="champ num court" aria-label="Escompte en pour cent" inputmode="decimal" value={k.escompte ? String(k.escompte.taux / 10) : ''} onchange={(e) => { const t = Math.round(Number(e.currentTarget.value.replace(',', '.')) * 10) || 0; k.escompte = t ? { taux: t, jours: k.escompte?.jours ?? 10 } : undefined; }} /></td>
    <td><input class="champ num court" aria-label="Jours d'escompte" inputmode="numeric" value={k.escompte?.jours ?? ''} onchange={(e) => { if (k.escompte) k.escompte.jours = Number(e.currentTarget.value) || 0; }} /></td>
    <td><button class="btn btn-petit" aria-label="Retirer les conditions" onclick={() => module!.fichiers.conditions.splice(i, 1)}>×</button></td>
  </tr>
{/snippet}

<style>
  h3 { font-size: var(--t-14); margin: var(--e-4) 0 var(--e-2); color: var(--c-encre); }
  .grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--e-2) var(--e-3); }
  .grille label, .bloc { display: grid; gap: var(--e-1); font-size: var(--t-13); font-weight: 600; color: var(--c-texte-2); }
  .grille .champ, .bloc .champ { font-weight: normal; color: var(--c-texte); }
  .case { display: flex; gap: var(--e-2); align-items: center; font-size: var(--t-14); }
  .tableau { overflow-x: auto; margin-bottom: var(--e-2); }
  table { font-size: var(--t-13); }
  td .champ { width: 100%; min-width: 0; }
  .court { width: 70px !important; }
  .moyen { width: 100px !important; }
  .document { border: 1px solid var(--c-bordure-2); border-radius: var(--r-2); padding: var(--e-3); margin-bottom: var(--e-3); display: grid; gap: var(--e-2); }
  .actions { display: flex; gap: var(--e-2); flex-wrap: wrap; margin-top: var(--e-2); }
  .code { width: 100%; font-family: ui-monospace, Consolas, monospace; font-size: var(--t-12); }
  .petit { font-size: var(--t-12); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
