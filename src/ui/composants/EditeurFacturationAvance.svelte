<!--
  Module Facturation : formulaires de l'éditeur pour les parties avancées (pièces à traiter, débiteurs, créanciers,
  stock), qui remplacent la saisie en JSON (demande de l'enseignant du 01.12.2026, sans maquette à sa demande).
  Les données gardent leur format : rien ne change pour les exercices déjà distribués. Le JSON reste accessible
  sous « Données brutes » pour copier une partie d'un exercice à l'autre.
-->
<script lang="ts">
  import {
    AUCUNE_FACTURE, LIBELLES_ACTION_PIECE, type ActionPiece, type FactureFournisseur, type ModuleFacturation,
  } from '../../engine/documents-vente';
  import { lireDate, type DateISO } from '../../engine/dates';
  import { formatMontant, lireMontant, type Centimes } from '../../engine/money';
  import { dt } from '../format';
  import BoutonRetirer from './BoutonRetirer.svelte';
  import { dialogue } from '../dialogue.svelte';

  let { module = $bindable(), debut }: { module: ModuleFacturation; debut: string } = $props();

  const fr = (c: Centimes | undefined) => (c === undefined ? '' : formatMontant(c));
  const centimes = (t: string): Centimes | undefined => {
    const c = lireMontant(t.replace(/['’\s]/g, ''));
    return c === null ? undefined : c;
  };
  const date = (t: string, avant: DateISO): DateISO => lireDate(t) ?? avant;
  /** Lit la date d'un champ ; illisible, l'ancienne valeur est gardée et réaffichée. */
  const dateDe = (el: HTMLInputElement, avant: DateISO): DateISO => {
    const d = date(el.value, avant);
    el.value = dt(d);
    return d;
  };
  const prochainNumero = (numeros: string[], depart: number) => {
    const n = numeros.map(Number).filter((x) => Number.isInteger(x));
    return String(n.length ? Math.max(...n) + 1 : depart);
  };
  const pourcent = (taux: number | undefined) => (taux ? String(taux / 10).replace('.', ',') : '');
  const lirePourcent = (t: string) => Math.round(Number(t.replace(',', '.')) * 10) || 0;
  const entier = (t: string) => Math.round(Number(t.replace(',', '.'))) || 0;
  const ACTIONS = Object.keys(LIBELLES_ACTION_PIECE) as ActionPiece[];
  const TAUX = [{ v: 81, l: '8,1 %' }, { v: 26, l: '2,6 %' }, { v: 38, l: '3,8 %' }, { v: 0, l: 'sans TVA' }];
  const DEPARTS = [{ v: 'facture', l: 'date de la facture' }, { v: 'livraison', l: 'date de livraison' }, { v: 'noteCredit', l: 'date de la note de crédit' }] as const;
  const jour = () => (debut as DateISO) || ('2026-01-01' as DateISO);

  /** Retrait d'une partie entière ou d'une facture fournisseur : bouton rouge nommé, confirmation. */
  async function retirer(titre: string, confirmer: string, action: () => void) {
    const oui = await dialogue.demander({ titre, texte: ["Ce qui a été saisi sera retiré de l'exercice quand vous l'enregistrerez."], confirmer, annuler: 'Annuler', danger: true });
    if (oui) action();
  }

  // ---------- Pièces à traiter ----------
  function ajouterPiece() {
    module.pieces ??= [];
    module.pieces.push({ numero: prochainNumero(module.pieces.map((p) => p.numero), 1), libelle: '', action: 'information' });
  }

  // ---------- Débiteurs ----------
  function activerDebiteurs() {
    module.debiteurs = { date: jour(), factures: [], credits: [], rappels: [], fraisRappel: 2000, delaiRappel: 10 };
  }
  function ajouterFactureDebiteur() {
    const d = module.debiteurs!;
    const n = d.factures.map((f) => Number(f.numero)).filter((x) => !Number.isNaN(x));
    d.factures.push({ numero: String(n.length ? Math.max(...n) + 1 : 4101), client: module.fichiers.clients[0]?.code ?? '', date: d.date, total: 0, conditions: module.fichiers.conditions[0]?.code ?? '' });
  }
  function ajouterCredit() {
    const d = module.debiteurs!;
    let i = d.credits.length + 1;
    while (d.credits.some((c) => c.id === `k${i}`)) i++;
    d.credits.push({ id: `k${i}`, date: d.date, donneur: '', montant: 0, facture: d.factures[0]?.numero ?? AUCUNE_FACTURE });
  }
  function basculerRappel(numero: string, oui: boolean) {
    const d = module.debiteurs!;
    d.rappels = oui ? [...new Set([...d.rappels, numero])] : d.rappels.filter((x) => x !== numero);
  }
  function retirerFactureDebiteur(i: number) {
    const d = module.debiteurs!;
    const numero = d.factures[i]!.numero;
    d.factures.splice(i, 1);
    d.rappels = d.rappels.filter((x) => x !== numero);
    for (const k of d.credits) if (k.facture === numero) k.facture = AUCUNE_FACTURE;
  }
  /** Nouveau numéro d'une facture ouverte : les rappels et les encaissements qui la citent suivent. */
  function renommerFactureDebiteur(i: number, nouveau: string) {
    const d = module.debiteurs!;
    const ancien = d.factures[i]!.numero;
    nouveau = nouveau.trim();
    if (nouveau === ancien) return;
    d.factures[i]!.numero = nouveau;
    d.rappels = d.rappels.map((x) => (x === ancien ? nouveau : x));
    for (const k of d.credits) if (k.facture === ancien) k.facture = nouveau;
  }

  // ---------- Créanciers ----------
  function activerCreanciers() {
    module.creanciers = { date: jour(), fournisseurs: [], factures: [] };
  }
  function ajouterFournisseur() {
    const c = module.creanciers!;
    let i = c.fournisseurs.length + 1;
    while (c.fournisseurs.some((f) => f.code === `F-${String(i).padStart(3, '0')}`)) i++;
    c.fournisseurs.push({ code: `F-${String(i).padStart(3, '0')}`, nom: '', rue: '', numero: '', npa: '', localite: 'Genève', iban: '' });
  }
  function ajouterFactureFournisseur() {
    const c = module.creanciers!;
    c.factures.push({ numero: prochainNumero(c.factures.map((f) => f.numero), 1), fournisseur: c.fournisseurs[0]?.code ?? '', date: c.date, dateLivraison: c.date, tauxTva: 81, lignes: [], delaiNet: 30 });
  }
  /** Nouveau code d'un fournisseur : ses factures suivent. */
  function renommerFournisseur(i: number, nouveau: string) {
    const c = module.creanciers!;
    const ancien = c.fournisseurs[i]!.code;
    nouveau = nouveau.trim();
    if (!nouveau || nouveau === ancien) return;
    c.fournisseurs[i]!.code = nouveau;
    for (const fa of c.factures) if (fa.fournisseur === ancien) fa.fournisseur = nouveau;
  }
  /** Un fournisseur cité par une facture ne se retire qu'après confirmation (la facture serait orpheline). */
  async function retirerFournisseur(i: number) {
    const c = module.creanciers!;
    const f = c.fournisseurs[i]!;
    const n = c.factures.filter((fa) => fa.fournisseur === f.code).length;
    if (n) {
      const oui = await dialogue.demander({
        titre: `Retirer le fournisseur ${f.nom || f.code} ?`,
        texte: [`${n} ${n > 1 ? 'factures reçues le citent' : 'facture reçue le cite'} : choisissez ensuite un autre fournisseur pour ${n > 1 ? 'elles' : 'elle'}.`],
        confirmer: 'Retirer le fournisseur', annuler: 'Annuler', danger: true,
      });
      if (!oui) return;
    }
    c.fournisseurs.splice(i, 1);
  }
  function changerEscompte(fa: FactureFournisseur, taux: number, jours?: number) {
    fa.escompte = taux ? { taux, jours: jours ?? fa.escompte?.jours ?? 10, depart: fa.escompte?.depart ?? 'facture' } : undefined;
  }
  function changerNoteCredit(fa: FactureFournisseur, champ: 'numero' | 'date' | 'montant', valeur: string) {
    const nc = fa.noteCredit ?? { numero: '', date: fa.date, montant: 0 };
    if (champ === 'numero') nc.numero = valeur.trim();
    if (champ === 'date') nc.date = date(valeur, nc.date);
    if (champ === 'montant') nc.montant = centimes(valeur) ?? 0;
    fa.noteCredit = nc.numero ? nc : undefined;
  }

  // ---------- Stock ----------
  function activerStock() {
    module.stock = { date: jour(), mouvements: [] };
  }
  function ajouterMouvement() {
    const s = module.stock!;
    s.mouvements.push({ date: s.date, article: module.fichiers.articles[0]?.code ?? '', quantite: -1, libelle: '' });
  }

  // ---------- Données brutes (copie d'un exercice à l'autre) ----------
  const brut = () => JSON.stringify({ pieces: module.pieces, debiteurs: module.debiteurs, creanciers: module.creanciers, stock: module.stock }, null, 2);
  let texteBrut = $state('');
  let erreurBrut = $state('');
  function appliquerBrut() {
    try {
      const o = texteBrut.trim() ? JSON.parse(texteBrut) : {};
      module.pieces = o.pieces ?? undefined;
      module.debiteurs = o.debiteurs ?? undefined;
      module.creanciers = o.creanciers ?? undefined;
      module.stock = o.stock ?? undefined;
      erreurBrut = '';
    } catch (e) {
      erreurBrut = `Données illisibles : ${(e as Error).message}. Vérifiez les guillemets, les virgules et les accolades.`;
    }
  }
</script>

<!-- Pièces à traiter -->
<h3>Pièces à traiter (situation complète)</h3>
<p class="petit discret">Le courrier du jour : l'élève choisit ce qu'il faut faire de chaque pièce et l'ordre. Seules les pièces urgentes sont corrigées pour l'ordre.</p>
{#if module.pieces?.length}
  <div class="tableau">
    <table>
      <thead><tr><th>N°</th><th>Pièce</th><th>Texte montré à l'élève</th><th>Ce qu'il faut faire (corrigé)</th><th>Urgente</th><th><span class="sr">Retirer</span></th></tr></thead>
      <tbody>
        {#each module.pieces as p, i (i)}
          <tr>
            <td><input class="champ court" aria-label={`Numéro de la pièce ${i + 1}`} bind:value={p.numero} /></td>
            <td><input class="champ" aria-label={`Libellé de la pièce ${i + 1}`} bind:value={p.libelle} /></td>
            <td><textarea class="champ" rows="2" aria-label={`Texte de la pièce ${i + 1}`} value={p.texte ?? ''} onchange={(e) => (p.texte = e.currentTarget.value.trim() || undefined)}></textarea></td>
            <td><select class="champ" aria-label={`Action attendue, pièce ${i + 1}`} bind:value={p.action}>{#each ACTIONS as a}<option value={a}>{LIBELLES_ACTION_PIECE[a]}</option>{/each}</select></td>
            <td class="centre"><input type="checkbox" aria-label={`Pièce ${i + 1} urgente`} checked={!!p.urgente} onchange={(e) => (p.urgente = e.currentTarget.checked || undefined)} /></td>
            <td><BoutonRetirer libelle={`Retirer la pièce ${i + 1}`} direct={!p.libelle.trim()} onretirer={() => { module.pieces!.splice(i, 1); if (!module.pieces!.length) module.pieces = undefined; }} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
<button class="btn btn-petit" onclick={ajouterPiece}>+ Pièce à traiter</button>

<!-- Débiteurs -->
<h3>Débiteurs : encaissements et rappels</h3>
{#if !module.debiteurs}
  <p class="petit discret">L'élève pointe les encaissements du relevé bancaire sur les factures ouvertes, juge chaque escompte et établit les rappels.</p>
  <button class="btn btn-petit" onclick={activerDebiteurs}>Ajouter le contrôle des débiteurs</button>
{:else}
  {@const d = module.debiteurs}
  <div class="grille">
    <label>Jour du contrôle (JJ.MM.AAAA) <input class="champ" value={dt(d.date)} onchange={(e) => (d.date = dateDe(e.currentTarget, d.date))} /></label>
    <label>Frais de rappel TVA comprise <input class="champ num" inputmode="decimal" value={fr(d.fraisRappel)} onchange={(e) => (d.fraisRappel = centimes(e.currentTarget.value) ?? 0)} /></label>
    <label>Nouveau délai du rappel (jours) <input class="champ num" inputmode="numeric" value={d.delaiRappel} onchange={(e) => (d.delaiRappel = entier(e.currentTarget.value))} /></label>
  </div>
  <h4>Factures ouvertes au début du contrôle</h4>
  <div class="tableau">
    <table>
      <thead><tr><th>N°</th><th>Client</th><th>Date</th><th>Total TTC</th><th>Conditions</th><th>Note de crédit n°</th><th>Montant de la note</th><th>Rappel attendu</th><th><span class="sr">Retirer</span></th></tr></thead>
      <tbody>
        {#each d.factures as f, i (i)}
          <tr>
            <td><input class="champ court" aria-label={`Numéro de la facture ouverte ${i + 1}`} value={f.numero} onchange={(e) => renommerFactureDebiteur(i, e.currentTarget.value)} /></td>
            <td><select class="champ" aria-label={`Client de la facture ${f.numero}`} bind:value={f.client}>{#each module.fichiers.clients as c}<option value={c.code}>{c.nom || c.code}</option>{/each}</select></td>
            <td><input class="champ moyen" aria-label={`Date de la facture ${f.numero}`} value={dt(f.date)} onchange={(e) => (f.date = dateDe(e.currentTarget, f.date))} /></td>
            <td><input class="champ num moyen" inputmode="decimal" aria-label={`Total de la facture ${f.numero}`} value={fr(f.total)} onchange={(e) => (f.total = centimes(e.currentTarget.value) ?? 0)} /></td>
            <td><select class="champ" aria-label={`Conditions de la facture ${f.numero}`} bind:value={f.conditions}>{#each module.fichiers.conditions as k}<option value={k.code}>{k.libelle || k.code}</option>{/each}</select></td>
            <td><input class="champ court" aria-label={`Note de crédit imputée sur la facture ${f.numero}`} value={f.noteCredit?.numero ?? ''} onchange={(e) => { const n = e.currentTarget.value.trim(); f.noteCredit = n ? { numero: n, montant: f.noteCredit?.montant ?? 0 } : undefined; }} /></td>
            <td><input class="champ num moyen" inputmode="decimal" aria-label={`Montant de la note de crédit, facture ${f.numero}`} disabled={!f.noteCredit} value={fr(f.noteCredit?.montant)} onchange={(e) => { if (f.noteCredit) f.noteCredit.montant = centimes(e.currentTarget.value) ?? 0; }} /></td>
            <td class="centre"><input type="checkbox" aria-label={`Rappel attendu pour la facture ${f.numero}`} checked={d.rappels.includes(f.numero)} onchange={(e) => basculerRappel(f.numero, e.currentTarget.checked)} /></td>
            <td><BoutonRetirer libelle={`Retirer la facture ${f.numero}`} direct={!f.total} onretirer={() => retirerFactureDebiteur(i)} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <button class="btn btn-petit" onclick={ajouterFactureDebiteur}>+ Facture ouverte</button>
  <h4>Encaissements (relevé bancaire ou caisse)</h4>
  <div class="tableau">
    <table>
      <thead><tr><th>Date</th><th>Donneur d'ordre</th><th>Montant</th><th>Provenance</th><th>Facture payée (corrigé)</th><th><span class="sr">Retirer</span></th></tr></thead>
      <tbody>
        {#each d.credits as k, i (k.id)}
          <tr>
            <td><input class="champ moyen" aria-label={`Date de l'encaissement ${i + 1}`} value={dt(k.date)} onchange={(e) => (k.date = dateDe(e.currentTarget, k.date))} /></td>
            <td><input class="champ" aria-label={`Donneur d'ordre de l'encaissement ${i + 1}`} bind:value={k.donneur} /></td>
            <td><input class="champ num moyen" inputmode="decimal" aria-label={`Montant de l'encaissement ${i + 1}`} value={fr(k.montant)} onchange={(e) => (k.montant = centimes(e.currentTarget.value) ?? 0)} /></td>
            <td><select class="champ" aria-label={`Provenance de l'encaissement ${i + 1}`} value={k.source ?? 'banque'} onchange={(e) => (k.source = e.currentTarget.value === 'caisse' ? 'caisse' : undefined)}><option value="banque">Relevé bancaire</option><option value="caisse">Caisse</option></select></td>
            <td><select class="champ" aria-label={`Facture payée par l'encaissement ${i + 1}`} bind:value={k.facture}>{#each d.factures as f}<option value={f.numero}>{f.numero}</option>{/each}<option value={AUCUNE_FACTURE}>Aucune (sans rapport)</option></select></td>
            <td><BoutonRetirer libelle={`Retirer l'encaissement ${i + 1}`} direct={!k.montant} onretirer={() => d.credits.splice(i, 1)} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class="actions">
    <button class="btn btn-petit" onclick={ajouterCredit}>+ Encaissement</button>
    <button class="btn btn-petit btn-danger" onclick={() => retirer('Retirer le contrôle des débiteurs ?', 'Retirer les débiteurs', () => (module.debiteurs = undefined))}>Retirer le contrôle des débiteurs</button>
  </div>
{/if}

<!-- Créanciers -->
<h3>Créanciers : contrôle des factures fournisseurs et paiements</h3>
{#if !module.creanciers}
  <p class="petit discret">L'élève contrôle les factures reçues d'après la commande et la livraison, calcule l'escompte et prépare les ordres de paiement.</p>
  <button class="btn btn-petit" onclick={activerCreanciers}>Ajouter le contrôle des créanciers</button>
{:else}
  {@const c = module.creanciers}
  <div class="grille">
    <label>Jour de la liste des factures ouvertes (JJ.MM.AAAA) <input class="champ" value={dt(c.date)} onchange={(e) => (c.date = dateDe(e.currentTarget, c.date))} /></label>
  </div>
  <h4>Fournisseurs</h4>
  <div class="tableau">
    <table>
      <thead><tr><th>Code</th><th>Nom</th><th>Rue</th><th>N°</th><th>NPA</th><th>Localité</th><th>Pays</th><th>IBAN (fictif)</th><th><span class="sr">Retirer</span></th></tr></thead>
      <tbody>
        {#each c.fournisseurs as f, i (i)}
          <tr>
            <td><input class="champ court" aria-label="Code du fournisseur" value={f.code} onchange={(e) => renommerFournisseur(i, e.currentTarget.value)} /></td>
            <td><input class="champ" aria-label="Nom du fournisseur" bind:value={f.nom} /></td>
            <td><input class="champ" aria-label="Rue du fournisseur" bind:value={f.rue} /></td>
            <td><input class="champ court" aria-label="Numéro de rue du fournisseur" bind:value={f.numero} /></td>
            <td><input class="champ court" aria-label="NPA du fournisseur" bind:value={f.npa} /></td>
            <td><input class="champ" aria-label="Localité du fournisseur" bind:value={f.localite} /></td>
            <td><input class="champ court" aria-label="Pays du fournisseur (CH, IT…)" value={f.pays ?? ''} onchange={(e) => (f.pays = e.currentTarget.value.trim().toUpperCase() || undefined)} placeholder="CH" /></td>
            <td><input class="champ" aria-label="IBAN du fournisseur" bind:value={f.iban} /></td>
            <td><BoutonRetirer libelle={`Retirer le fournisseur ${f.nom || f.code}`} direct={!f.nom.trim()} onretirer={() => retirerFournisseur(i)} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <button class="btn btn-petit" onclick={ajouterFournisseur}>+ Fournisseur</button>
  <h4>Factures reçues</h4>
  {#each c.factures as fa, i (i)}
    <div class="document">
      <div class="grille">
        <label>Numéro <input class="champ" bind:value={fa.numero} /></label>
        <label>Fournisseur <select class="champ" bind:value={fa.fournisseur}>{#each c.fournisseurs as f}<option value={f.code}>{f.nom || f.code}</option>{/each}</select></label>
        <label>Date de la facture <input class="champ" value={dt(fa.date)} onchange={(e) => (fa.date = dateDe(e.currentTarget, fa.date))} /></label>
        <label>Date de livraison <input class="champ" value={dt(fa.dateLivraison)} onchange={(e) => (fa.dateLivraison = dateDe(e.currentTarget, fa.dateLivraison))} /></label>
        <label>TVA <select class="champ" bind:value={fa.tauxTva}>{#each TAUX as t}<option value={t.v}>{t.l}</option>{/each}</select></label>
        <label>Jours net <input class="champ num" inputmode="numeric" value={fa.delaiNet} onchange={(e) => (fa.delaiNet = entier(e.currentTarget.value))} /></label>
        <label>Escompte % <input class="champ num" inputmode="decimal" value={pourcent(fa.escompte?.taux)} onchange={(e) => changerEscompte(fa, lirePourcent(e.currentTarget.value))} /></label>
        <label>Jours d'escompte <input class="champ num" inputmode="numeric" disabled={!fa.escompte} value={fa.escompte?.jours ?? ''} onchange={(e) => changerEscompte(fa, fa.escompte?.taux ?? 0, entier(e.currentTarget.value))} /></label>
        <label>Délai d'escompte dès la
          <select class="champ" disabled={!fa.escompte} value={fa.escompte?.depart ?? 'facture'} onchange={(e) => { if (fa.escompte) fa.escompte.depart = e.currentTarget.value as 'facture' | 'livraison' | 'noteCredit'; }}>{#each DEPARTS as dp}<option value={dp.v}>{dp.l}</option>{/each}</select>
        </label>
        <label>Note de crédit n° <input class="champ" value={fa.noteCredit?.numero ?? ''} onchange={(e) => changerNoteCredit(fa, 'numero', e.currentTarget.value)} /></label>
        <label>Date de la note <input class="champ" disabled={!fa.noteCredit} value={fa.noteCredit ? dt(fa.noteCredit.date) : ''} onchange={(e) => changerNoteCredit(fa, 'date', e.currentTarget.value)} /></label>
        <label>Montant de la note TTC <input class="champ num" inputmode="decimal" disabled={!fa.noteCredit} value={fr(fa.noteCredit?.montant)} onchange={(e) => changerNoteCredit(fa, 'montant', e.currentTarget.value)} /></label>
        <label>Ordre de paiement le (vide : pas encore) <input class="champ" value={fa.paiement ? dt(fa.paiement) : ''} onchange={(e) => { const el = e.currentTarget; const d = el.value.trim() ? lireDate(el.value) ?? fa.paiement : undefined; fa.paiement = d; el.value = d ? dt(d) : ''; }} /></label>
      </div>
      <label class="bloc">Remarque de la réception <input class="champ" value={fa.remarque ?? ''} onchange={(e) => (fa.remarque = e.currentTarget.value.trim() || undefined)} /></label>
      <table>
        <thead><tr><th>Désignation</th><th>Commandé</th><th>Reçu en bon état</th><th>Facturé</th><th>Prix unitaire HT</th><th><span class="sr">Retirer</span></th></tr></thead>
        <tbody>
          {#each fa.lignes as l, j (j)}
            <tr>
              <td><input class="champ" aria-label={`Désignation, ligne ${j + 1} de la facture ${fa.numero}`} bind:value={l.designation} /></td>
              <td><input class="champ num court" inputmode="numeric" aria-label={`Quantité commandée, ligne ${j + 1}`} value={l.commande} onchange={(e) => (l.commande = entier(e.currentTarget.value))} /></td>
              <td><input class="champ num court" inputmode="numeric" aria-label={`Quantité reçue, ligne ${j + 1}`} value={l.livre} onchange={(e) => (l.livre = entier(e.currentTarget.value))} /></td>
              <td><input class="champ num court" inputmode="numeric" aria-label={`Quantité facturée, ligne ${j + 1}`} value={l.facture} onchange={(e) => (l.facture = entier(e.currentTarget.value))} /></td>
              <td><input class="champ num moyen" inputmode="decimal" aria-label={`Prix unitaire, ligne ${j + 1}`} value={fr(l.prix)} onchange={(e) => (l.prix = centimes(e.currentTarget.value) ?? 0)} /></td>
              <td><BoutonRetirer libelle={`Retirer la ligne ${j + 1} de la facture ${fa.numero}`} direct={!l.designation.trim()} onretirer={() => fa.lignes.splice(j, 1)} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <div class="actions">
        <button class="btn btn-petit" onclick={() => fa.lignes.push({ designation: '', commande: 1, livre: 1, facture: 1, prix: 0 })}>+ Ligne</button>
        <button class="btn btn-petit btn-danger" onclick={() => retirer(`Retirer la facture ${fa.numero || i + 1} ?`, 'Retirer la facture', () => c.factures.splice(i, 1))}>Retirer la facture</button>
      </div>
    </div>
  {/each}
  <div class="actions">
    <button class="btn btn-petit" onclick={ajouterFactureFournisseur}>+ Facture fournisseur</button>
    <button class="btn btn-petit btn-danger" onclick={() => retirer('Retirer le contrôle des créanciers ?', 'Retirer les créanciers', () => (module.creanciers = undefined))}>Retirer le contrôle des créanciers</button>
  </div>
{/if}

<!-- Stock -->
<h3>Stock : mouvements et état du stock</h3>
{#if !module.stock}
  <p class="petit discret">L'élève tient l'état du stock d'après les mouvements. Le stock au début, le minimum et le prix d'achat se saisissent dans le tableau des articles.</p>
  <button class="btn btn-petit" onclick={activerStock}>Ajouter le contrôle du stock</button>
{:else}
  {@const s = module.stock}
  <div class="grille">
    <label>Jour de l'état du stock (JJ.MM.AAAA) <input class="champ" value={dt(s.date)} onchange={(e) => (s.date = dateDe(e.currentTarget, s.date))} /></label>
  </div>
  <p class="petit discret">Quantité positive pour une entrée (réception, retour d'un client), négative pour une sortie (livraison).</p>
  <div class="tableau">
    <table>
      <thead><tr><th>Date</th><th>Article</th><th>Quantité</th><th>Libellé</th><th><span class="sr">Retirer</span></th></tr></thead>
      <tbody>
        {#each s.mouvements as mv, i (i)}
          <tr>
            <td><input class="champ moyen" aria-label={`Date du mouvement ${i + 1}`} value={dt(mv.date)} onchange={(e) => (mv.date = dateDe(e.currentTarget, mv.date))} /></td>
            <td><select class="champ" aria-label={`Article du mouvement ${i + 1}`} bind:value={mv.article}>{#each module.fichiers.articles as a}<option value={a.code}>{a.designation || a.code}</option>{/each}</select></td>
            <td><input class="champ num court" inputmode="numeric" aria-label={`Quantité du mouvement ${i + 1}`} value={mv.quantite} onchange={(e) => (mv.quantite = entier(e.currentTarget.value))} /></td>
            <td><input class="champ" aria-label={`Libellé du mouvement ${i + 1}`} bind:value={mv.libelle} /></td>
            <td><BoutonRetirer libelle={`Retirer le mouvement ${i + 1}`} direct={!mv.libelle.trim()} onretirer={() => s.mouvements.splice(i, 1)} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class="actions">
    <button class="btn btn-petit" onclick={ajouterMouvement}>+ Mouvement</button>
    <button class="btn btn-petit btn-danger" onclick={() => retirer('Retirer le contrôle du stock ?', 'Retirer le stock', () => (module.stock = undefined))}>Retirer le contrôle du stock</button>
  </div>
{/if}

<details class="brut" ontoggle={(e) => { if (e.currentTarget.open) { texteBrut = brut(); erreurBrut = ''; } }}>
  <summary>Données brutes (pour copier ces parties d'un exercice à l'autre)</summary>
  <p class="petit discret">Format JSON. Collez ici les parties avancées d'un autre exercice, puis appliquez : elles remplacent celles ci-dessus.</p>
  <textarea class="champ code" rows="10" bind:value={texteBrut} aria-label="Parties avancées du module, au format JSON"></textarea>
  <div class="actions"><button class="btn btn-petit" onclick={appliquerBrut}>Appliquer</button></div>
  {#if erreurBrut}<p class="message erreur" role="alert">{erreurBrut}</p>{/if}
</details>

<style>
  h3 { font-size: var(--t-14); margin: var(--e-5) 0 var(--e-2); color: var(--c-encre); }
  h4 { font-size: var(--t-13); margin: var(--e-3) 0 var(--e-2); color: var(--c-texte-2); }
  .grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--e-2) var(--e-3); }
  .grille label, .bloc { display: grid; gap: var(--e-1); font-size: var(--t-13); font-weight: 600; color: var(--c-texte-2); }
  .grille .champ, .bloc .champ { font-weight: normal; color: var(--c-texte); }
  .tableau { overflow-x: auto; margin-bottom: var(--e-2); }
  table { font-size: var(--t-13); }
  td .champ { width: 100%; min-width: 0; }
  td textarea.champ { min-width: 180px; }
  .centre { text-align: center; }
  .court { width: 70px !important; }
  .moyen { width: 110px !important; }
  .document { border: 1px solid var(--c-bordure-2); border-radius: var(--r-2); padding: var(--e-3); margin-bottom: var(--e-3); display: grid; gap: var(--e-2); }
  .actions { display: flex; gap: var(--e-2); flex-wrap: wrap; align-items: center; margin-top: var(--e-2); }
  .brut { margin-top: var(--e-4); }
  .brut summary { cursor: pointer; font-size: var(--t-13); color: var(--c-structure); }
  .code { width: 100%; font-family: ui-monospace, Consolas, monospace; font-size: var(--t-12); }
  .petit { font-size: var(--t-12); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
