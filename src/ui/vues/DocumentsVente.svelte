<!--
  Module Facturation, étape 1 : documents de vente (maquette facturation-module.html validée le 30.11.2026, vue de
  l'élève). À gauche, les documents à établir et leurs pièces (commande, bulletin de livraison) ; au centre, la facture
  (client, positions, rabais, port, conditions et, si l'exercice le demande, les montants calculés par l'élève) ; à
  droite, l'aperçu du document et le PDF avec la section de paiement QR. L'élève passe lui-même les écritures au journal.
  Entraînement : après « Valider », chaque champ est marqué juste ou à revoir ; évaluation : rien n'est affiché.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { controlerChamp, type ChampAttendu } from '../../engine/champs';
  import {
    calculDocument, champsDocument, documentDeSaisie, estEtranger, lignesSaisies, MENTION_ETRANGER, TAUX_NORMAL,
    type ArticleFacturation, type ModuleFacturation, type PieceSource, type SaisieDocument,
  } from '../../engine/documents-vente';
  import { nomFichier } from '../../io/fichiers';
  import { lignesAdresse } from '../../engine/donnees-base';
  import { annee } from '../../engine/dates';
  import { lireMontant } from '../../engine/money';
  import { telechargerBlob } from '../fichiers-navigateur';
  import { dt, m } from '../format';

  /** Le module ne change pas pendant la session : lu une fois. */
  const module: ModuleFacturation = etat.exercice.parametres.facturation!.module!;

  /**
   * Nature d'une pièce reçue : le bon de commande et le retour (source d'une note de crédit) viennent du client ; le
   * bulletin de livraison vient de l'entreprise, signé par le client (01.12.2026).
   */
  const natureSource = (s: PieceSource) =>
    s.type === 'commande' ? 'Bon de commande' : docCourant.attendu.type === 'note-credit' ? 'Bulletin de retour' : 'Bulletin de livraison';
  const duClient = (s: PieceSource) => natureSource(s) !== 'Bulletin de livraison';
  const clientCourant = $derived(module.fichiers.clients.find((x) => x.code === docCourant.attendu.client));

  /** Pièce reçue en PDF, comme une pièce jointe d'e-mail. */
  let sourceEnCours = $state('');
  let erreurSource = $state('');
  async function ouvrirSource(s: PieceSource) {
    erreurSource = '';
    sourceEnCours = s.numero;
    try {
      const ent = lignesAdresse(module.fichiers.entreprise);
      const cli = clientCourant ? lignesAdresse(clientCourant) : [];
      const { pdfDocumentRecu } = await import('../../pdf/document-recu');
      const nature = natureSource(s);
      // Un « numéro » qui contient déjà sa date (« Commande du 12.06.2026 ») ne reçoit ni « N° » ni la date en double.
      const avecDate = /\d{2}\.\d{2}\.\d{4}/.test(s.numero);
      const blob = await pdfDocumentRecu({
        titre: nature.toUpperCase(),
        numero: avecDate ? '' : s.numero,
        dateTexte: avecDate ? s.numero : dt(s.date),
        emetteur: duClient(s) ? cli : ent,
        destinataire: duClient(s) ? ent : cli,
        lignes: s.lignes.map((l) => ({ code: l.article, designation: article(l.article)?.designation ?? l.article, quantite: String(l.quantite) })),
        remarque: s.remarque,
        signature: !duClient(s),
      });
      telechargerBlob(nomFichier([nature, avecDate ? dt(s.date) : s.numero], '.pdf'), blob);
    } catch (e) {
      erreurSource = `Le PDF n'a pas pu être créé : ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      sourceEnCours = '';
    }
  }

  const entrainement = $derived(etat.retour);
  /** Titre du document : facture ou note de crédit (même calcul, sans section de paiement). */
  const titreDe = (d: { type?: string }) => (d.type === 'note-credit' ? 'Note de crédit' : 'Facture');
  const ferme = $derived(etat.verrouille);
  const an = $derived(annee(etat.exercice.debut));
  const fichier = etat.session!.fiches.facturation!;
  for (const d of module.documents) fichier.factures[d.attendu.numero] ??= {};

  let numero = $state(module.documents[0]?.attendu.numero ?? '');
  const docCourant = $derived(module.documents.find((d) => d.attendu.numero === numero) ?? module.documents[0]!);
  const saisie = $derived(fichier.factures[docCourant.attendu.numero]!);
  const f = module.fichiers;
  // Articles rangés par code, libellés « code · désignation », comme dans un logiciel de gestion (01.12.2026).
  const articles = [...f.articles].sort((a, b) => a.code.localeCompare(b.code));
  const article = (code: string): ArticleFacturation | undefined => f.articles.find((a) => a.code === code);
  const pc = (dixiemes: number) => `${String(dixiemes / 10).replace('.', ',')} %`;

  const lignes = $derived(lignesSaisies(saisie));
  const client = $derived(f.clients.find((c) => c.code === saisie.client));
  const conditions = $derived(f.conditions.find((c) => c.code === saisie.conditions));
  const etranger = $derived(estEtranger(client));
  /** Taux présents parmi les articles choisis par l'élève : un champ de TVA par taux. */
  const tauxChoisis = $derived.by(() => {
    const t = new Set(lignes.map((l) => article(l.article)?.tauxTva).filter((x): x is number => x !== undefined));
    if (t.size > 1 && Number((saisie.port ?? '').replace(',', '.')) > 0) t.add(TAUX_NORMAL);
    return [...t].sort((a, b) => b - a);
  });
  const avecRabais = $derived(Number((saisie.rabais ?? '').replace(',', '.').replace('%', '')) > 0);

  const champs = $derived(champsDocument(f, docCourant.attendu, saisie, module.calculsEleve));
  const parCle = $derived(new Map(champs.map((c) => [c.cle, c])));
  const valide = $derived(saisie.valide === '1');

  function etatDe(cle: string): 'juste' | 'faux' | null {
    if (!entrainement || !valide) return null;
    const ch = parCle.get(cle);
    if (!ch) return null;
    return controlerChamp(ch, saisie[cle], an) ? 'juste' : 'faux';
  }
  const aRevoir = $derived(entrainement && valide ? champs.filter((c: ChampAttendu) => controlerChamp(c, saisie[c.cle], an) !== true) : []);
  const mention = (cle: string) => (etatDe(cle) === 'faux' ? 'À revoir' : etatDe(cle) === 'juste' ? 'Juste' : '');

  function ajouterLigne() {
    const i = Math.max(-1, ...Object.keys(saisie).filter((k) => /^a\d+$/.test(k)).map((k) => Number(k.slice(1)))) + 1;
    saisie[`a${i}`] = ' ';
  }
  function retirerLigne(i: number) {
    delete saisie[`a${i}`];
    delete saisie[`q${i}`];
    delete saisie[`l${i}`];
  }
  function choisirArticle(i: number, code: string) {
    saisie[`a${i}`] = code || ' ';
  }
  function valider() {
    saisie.valide = '1';
  }

  // ---------- Aperçu : montants de l'élève (calculs de l'élève) ou du module (calcul automatique) ----------
  const docSaisi = $derived(documentDeSaisie(docCourant.attendu.numero, docCourant.attendu.date, saisie, docCourant.attendu.prixTTC));
  const calcAuto = $derived(docSaisi ? calculDocument(f, docSaisi) : null);
  const montantEleve = (cle: string): number | null => {
    const v = lireMontant((saisie[cle] ?? '').replace(/['’\s]/g, ''));
    return v === null || (saisie[cle] ?? '').trim() === '' ? null : v;
  };
  const apercu = $derived.by(() => {
    const auto = calcAuto?.ok ? calcAuto.valeur : null;
    const eleve = module.calculsEleve;
    const montantLigne = (i: number, q: string, code: string) => (eleve ? montantEleve(`l${i}`) : (() => { const a = article(code); const n = Number(q.replace(',', '.')); return a && n > 0 ? Math.round(a.prix * n) : null; })());
    const lignesA = lignes.map((l) => ({ ...l, a: article(l.article), montant: montantLigne(l.index, l.quantite, l.article) })).filter((l) => l.a);
    const totaux: [string, number | null, boolean][] = [];
    if (eleve) {
      totaux.push(['Total des positions', montantEleve('positions'), false]);
      if (avecRabais) totaux.push([`Rabais ${(saisie.rabais ?? '').replace('%', '').trim()} %`, montantEleve('rabaisMontant') === null ? null : -montantEleve('rabaisMontant')!, false]);
      if ((saisie.port ?? '').trim()) totaux.push(['Frais de port', montantEleve('port'), false]);
      if (!etranger) {
        totaux.push(['Total hors TVA', montantEleve('ht'), false]);
        for (const t of tauxChoisis) totaux.push([`TVA ${pc(t)}`, montantEleve(`tva:${t}`), false]);
      }
      totaux.push(['Total à payer', montantEleve('ttc'), true]);
    } else if (auto) {
      totaux.push(['Total des positions', auto.positions, false]);
      if (auto.rabais) totaux.push(['Rabais', -auto.rabais, false]);
      if (auto.port) totaux.push(['Frais de port', auto.port, false]);
      if (!auto.sansTva) {
        totaux.push(['Total hors TVA', auto.ht, false]);
        for (const t of auto.parTaux) totaux.push([`TVA ${pc(t.taux)}`, t.tva, false]);
      }
      totaux.push(['Total à payer', auto.ttc, true]);
    }
    const ttc = eleve ? montantEleve('ttc') : (auto?.ttc ?? null);
    return { lignes: lignesA, totaux, ttc, echeance: auto?.echeance ?? null, escompte: auto?.escompteJusquau ?? null, avecEscompte: auto?.aPayerAvecEscompte ?? null };
  });

  const adresse = (a: { rue?: string; numero?: string; npa: string; localite: string; pays?: string }) =>
    [[a.rue, a.numero].filter(Boolean).join(' '), `${a.npa} ${a.localite}${a.pays && a.pays !== 'CH' ? ` (${a.pays})` : ''}`].filter((x) => x.trim());

  let pdfEnCours = $state(false);
  async function telechargerPdf() {
    pdfEnCours = true;
    try {
      const { pdfFacture } = await import('../../pdf/facture');
      const e = f.entreprise;
      const ap = apercu;
      const conditionsTexte = conditions && docCourant.attendu.type !== 'note-credit'
        ? [`Conditions : ${conditions.libelle}.`, ...(module.calculsEleve ? [] : ap.echeance ? [`Payable jusqu'au ${dt(ap.echeance)}.`] : [])]
        : [];
      const blob = await pdfFacture({
        titre: titreDe(docCourant.attendu),
        numero: docCourant.attendu.numero,
        dateTexte: `${e.localite}, le ${dt(docCourant.attendu.date)}`,
        emetteur: [e.nom, ...(e.titulaire ? [e.titulaire] : []), ...adresse(e)],
        numeroTva: e.numeroTva,
        destinataire: client ? [client.nom, ...adresse(client)] : [],
        references: [docCourant.attendu.reference ? `Livraison : ${docCourant.attendu.reference}` : ''].filter(Boolean),
        lignes: ap.lignes.map((l) => ({ designation: l.a!.designation, quantite: l.quantite, unite: l.a!.unite ?? '', prix: m(l.a!.prix), montant: l.montant === null ? '' : m(l.montant) })),
        totaux: ap.totaux.map(([lib, v, g]) => [lib, v === null ? '' : m(v), g]),
        conditions: [...conditionsTexte, ...(etranger ? [MENTION_ETRANGER] : [])],
        qr: client && docCourant.attendu.type !== 'note-credit' ? {
          iban: e.iban, monnaie: 'CHF',
          creancier: { nom: e.nom, rue: e.rue, numero: e.numero, npa: e.npa, localite: e.localite, pays: e.pays ?? 'CH' },
          debiteur: { nom: client.nom, rue: client.rue, numero: client.numero, npa: client.npa, localite: client.localite, pays: client.pays ?? 'CH' },
          message: `Facture ${docCourant.attendu.numero}`,
          ...(ap.ttc !== null && ap.ttc > 0 ? { montant: ap.ttc } : {}),
        } : null,
        montantQr: ap.ttc === null ? '' : m(ap.ttc),
      });
      telechargerBlob(`${titreDe(docCourant.attendu)} ${docCourant.attendu.numero}.pdf`, blob);
    } finally {
      pdfEnCours = false;
    }
  }

  const statutDoc = (n: string) => {
    const s = fichier.factures[n] ?? {};
    if (s.valide !== '1') return { texte: 'À faire', classe: 'a-faire' };
    if (!entrainement) return { texte: 'Validée', classe: 'validee' };
    const d = module.documents.find((x) => x.attendu.numero === n)!;
    const ch = champsDocument(f, d.attendu, s, module.calculsEleve);
    return ch.every((c) => controlerChamp(c, s[c.cle], an) === true) ? { texte: 'Juste', classe: 'juste' } : { texte: 'À revoir', classe: 'revoir' };
  };
</script>

<div class="titre">
  <h1>Documents de vente</h1>
  <span class="sous">Établissez chaque facture d'après sa commande et son bulletin de livraison · montants en CHF</span>
</div>

<div class="module">
  <aside class="taches carte" aria-label="Documents à établir">
    <h2>Vos documents</h2>
    <ul>
      {#each module.documents as d}
        {@const st = statutDoc(d.attendu.numero)}
        <li>
          <button class="doc" aria-pressed={numero === d.attendu.numero} onclick={() => (numero = d.attendu.numero)}>
            <span>{titreDe(d.attendu)} n° {d.attendu.numero}</span>
            <span class="statut {st.classe}">{st.texte}</span>
          </button>
        </li>
      {/each}
    </ul>
    <div class="consigne">
      <h3>Consigne</h3>
      <p>{docCourant.consigne}</p>
      <p class="discret petit">Les prix des articles et les adresses des clients sont dans l'onglet « Données de base ».</p>
    </div>
    {#each docCourant.sources as s}
      <div class="source">
        <h3>{natureSource(s)} <span class="discret">· {s.numero} · {dt(s.date)}</span></h3>
        {#if duClient(s) && clientCourant}<p class="petit">De : {clientCourant.nom}, {clientCourant.localite}</p>{/if}
        <button class="btn btn-petit" aria-label={`Télécharger le PDF : ${natureSource(s)} ${s.numero}`} disabled={sourceEnCours !== ''} onclick={() => ouvrirSource(s)}>{sourceEnCours === s.numero ? 'Création…' : 'Télécharger le PDF'}</button>
        <table>
          <thead><tr><th>Article</th><th class="montant">Quantité</th></tr></thead>
          <tbody>
            {#each s.lignes as l}<tr><td>{article(l.article)?.designation ?? l.article}</td><td class="montant num">{l.quantite}</td></tr>{/each}
          </tbody>
        </table>
        {#if s.remarque}<p class="remarque">{s.remarque}</p>{/if}
      </div>
    {/each}
    {#if erreurSource}<p class="message erreur" role="alert">{erreurSource}</p>{/if}
  </aside>

  <section class="edition">
    <div class="carte">
      <h2>{titreDe(docCourant.attendu)} n° {docCourant.attendu.numero} <span class="discret">du {dt(docCourant.attendu.date)}</span></h2>
      <div class="corps-carte grille">
        <label class="groupe" class:faux={etatDe('client') === 'faux'} class:juste={etatDe('client') === 'juste'}>
          <span>Client</span>
          <select class="champ" aria-invalid={etatDe('client') === 'faux'} disabled={ferme} bind:value={saisie.client}>
            <option value="">Choisir…</option>
            {#each f.clients as c}<option value={c.code}>{c.nom}, {c.localite}</option>{/each}
          </select>
          <span class="mention">{mention('client')}</span>
        </label>
        {#if docCourant.attendu.type !== 'note-credit'}
        <label class="groupe" class:faux={etatDe('conditions') === 'faux'} class:juste={etatDe('conditions') === 'juste'}>
          <span>Conditions de paiement</span>
          <select class="champ" aria-invalid={etatDe('conditions') === 'faux'} disabled={ferme} bind:value={saisie.conditions}>
            <option value="">Choisir…</option>
            {#each f.conditions as c}<option value={c.code}>{c.libelle}</option>{/each}
          </select>
          <span class="mention">{mention('conditions')}</span>
        </label>
        {/if}
      </div>
    </div>

    <div class="carte">
      <h2>Positions</h2>
      <table class="positions">
        <thead>
          <tr><th>Article</th><th class="montant">Quantité</th><th class="montant">Prix unitaire</th><th class="montant">Montant</th><th><span class="sr">Retirer</span></th></tr>
        </thead>
        <tbody>
          {#each lignes.length ? lignes : [] as l (l.index)}
            {@const a = article(l.article)}
            <tr>
              <td>
                <select class="champ article" aria-label={`Article de la position ${l.index + 1}`} disabled={ferme} value={l.article.trim()} onchange={(e) => choisirArticle(l.index, (e.currentTarget as HTMLSelectElement).value)} class:faux={etatDe(`a${l.index}`) === 'faux'}>
                  <option value="">Choisir un article…</option>
                  {#each articles as x}<option value={x.code}>{x.code} · {x.designation}</option>{/each}
                </select>
              </td>
              <td class="montant"><input class="champ num court" inputmode="decimal" aria-label={`Quantité de la position ${l.index + 1}`} aria-invalid={etatDe(`q${l.index}`) === 'faux'} disabled={ferme} bind:value={saisie[`q${l.index}`]} class:faux={etatDe(`q${l.index}`) === 'faux'} class:juste={etatDe(`q${l.index}`) === 'juste'} /></td>
              <td class="montant num">{a ? m(a.prix) : ''}{#if a?.unite}<span class="discret"> / {a.unite}</span>{/if}</td>
              <td class="montant">
                {#if module.calculsEleve}
                  <input class="champ num montant-champ" inputmode="decimal" placeholder="0.00" aria-label={`Montant de la position ${l.index + 1}`} aria-invalid={etatDe(`l${l.index}`) === 'faux'} disabled={ferme} bind:value={saisie[`l${l.index}`]} class:faux={etatDe(`l${l.index}`) === 'faux'} class:juste={etatDe(`l${l.index}`) === 'juste'} />
                {:else}
                  <span class="num">{a && Number(l.quantite.replace(',', '.')) > 0 ? m(Math.round(a.prix * Number(l.quantite.replace(',', '.')))) : ''}</span>
                {/if}
              </td>
              <td><button class="btn btn-petit" aria-label={`Retirer la position ${l.index + 1}`} disabled={ferme} onclick={() => retirerLigne(l.index)}>×</button></td>
            </tr>
            {#if etatDe(`a${l.index}`) === 'faux' || etatDe(`q${l.index}`) === 'faux' || etatDe(`l${l.index}`) === 'faux'}
              <tr class="ligne-revoir"><td colspan="5">À revoir : {etatDe(`a${l.index}`) === 'faux' ? 'cet article ne doit pas être facturé' : etatDe(`q${l.index}`) === 'faux' ? 'la quantité' : 'le montant'}.</td></tr>
            {/if}
          {/each}
          {#each Object.keys(saisie).filter((k) => /^a\d+$/.test(k) && saisie[k] === ' ') as k (k)}
            {@const i = Number(k.slice(1))}
            <tr>
              <td>
                <select class="champ article" aria-label={`Article de la position ${i + 1}`} disabled={ferme} value="" onchange={(e) => choisirArticle(i, (e.currentTarget as HTMLSelectElement).value)}>
                  <option value="">Choisir un article…</option>
                  {#each articles as x}<option value={x.code}>{x.code} · {x.designation}</option>{/each}
                </select>
              </td>
              <td></td><td></td><td></td>
              <td><button class="btn btn-petit" aria-label={`Retirer la position ${i + 1}`} disabled={ferme} onclick={() => retirerLigne(i)}>×</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <div class="corps-carte">
        <button class="btn" disabled={ferme} onclick={ajouterLigne}>+ Ajouter une position</button>
        <div class="grille bas">
          <label class="groupe" class:faux={etatDe('rabais') === 'faux'} class:juste={etatDe('rabais') === 'juste'}>
            <span>Rabais (%)</span>
            <input class="champ num" inputmode="decimal" placeholder="0" aria-invalid={etatDe('rabais') === 'faux'} disabled={ferme} bind:value={saisie.rabais} />
            <span class="mention">{mention('rabais')}</span>
          </label>
          <label class="groupe" class:faux={etatDe('port') === 'faux'} class:juste={etatDe('port') === 'juste'}>
            <span>{docCourant.attendu.prixTTC ? 'Frais de port TVA comprise' : 'Frais de port hors TVA'}</span>
            <input class="champ num" inputmode="decimal" placeholder="0.00" aria-invalid={etatDe('port') === 'faux'} disabled={ferme} bind:value={saisie.port} />
            <span class="mention">{mention('port')}</span>
          </label>
        </div>
      </div>
    </div>

    {#if module.calculsEleve}
      <div class="carte">
        <h2>Montants</h2>
        <div class="corps-carte totaux">
          {#snippet montant(cle: string, libelle: string)}
            <label class="ligne-total" class:faux={etatDe(cle) === 'faux'} class:juste={etatDe(cle) === 'juste'}>
              <span>{libelle}</span>
              <input class="champ num montant-champ" inputmode="decimal" placeholder={cle.includes('cheance') || cle === 'escompteJusquau' ? 'JJ.MM.AAAA' : '0.00'} aria-label={libelle} aria-invalid={etatDe(cle) === 'faux'} disabled={ferme} bind:value={saisie[cle]} />
              <span class="mention">{mention(cle)}</span>
            </label>
          {/snippet}
          {@render montant('positions', 'Total des positions')}
          {#if avecRabais}{@render montant('rabaisMontant', `Rabais ${(saisie.rabais ?? '').replace('%', '').trim()} %`)}{/if}
          {#if !etranger}
            {@render montant('ht', 'Total hors TVA')}
            {#each tauxChoisis as t (t)}{@render montant(`tva:${t}`, `TVA ${pc(t)}`)}{/each}
          {/if}
          {@render montant('ttc', 'Total à payer')}
          {#if docCourant.attendu.type !== 'note-credit'}{@render montant('echeance', 'Échéance')}{/if}
          {#if conditions?.escompte && docCourant.attendu.type !== 'note-credit'}
            {@render montant('escompteJusquau', "Escompte valable jusqu'au")}
            {@render montant('avecEscompte', 'Montant à payer avec escompte')}
          {/if}
          {#if etranger}<p class="discret">{MENTION_ETRANGER}</p>{/if}
        </div>
      </div>
    {/if}

    <div class="actions">
      <button class="btn btn-principal" disabled={ferme} onclick={valider}>{valide ? 'Valider à nouveau' : docCourant.attendu.type === 'note-credit' ? 'Valider la note de crédit' : 'Valider la facture'}</button>
      {#if entrainement && valide}
        {#if aRevoir.length === 0}
          <p class="message succes" role="status">{titreDe(docCourant.attendu)} juste.</p>
        {:else}
          <p class="message erreur" role="status">{aRevoir.length} {aRevoir.length > 1 ? 'éléments à revoir' : 'élément à revoir'} : {aRevoir.map((c) => c.libelle).join(' ; ')}.</p>
        {/if}
      {:else if valide}
        <p class="discret" role="status">Document validé. Vous pouvez encore le modifier.</p>
      {/if}
    </div>
  </section>

  <section class="apercu" aria-label="Aperçu de la facture">
    <div class="page theme-clair">
      <div class="haut">
        <div><b class="emetteur">{f.entreprise.nom}</b>{#if f.entreprise.titulaire}<br />{f.entreprise.titulaire}{/if}{#each adresse(f.entreprise) as l}<br />{l}{/each}<br />{f.entreprise.numeroTva}</div>
        <div class="droite">{f.entreprise.localite}, le {dt(docCourant.attendu.date)}</div>
      </div>
      <div class="dest">{#if client}{client.nom}{#each adresse(client) as l}<br />{l}{/each}{:else}<span class="discret">Client à choisir</span>{/if}</div>
      <h3>{titreDe(docCourant.attendu)} n° {docCourant.attendu.numero}</h3>
      <table>
        <thead><tr><th>Désignation</th><th class="montant">Qté</th><th class="montant">Prix</th><th class="montant">CHF</th></tr></thead>
        <tbody>
          {#each apercu.lignes as l}
            <tr><td>{l.a!.designation}</td><td class="montant">{l.quantite}</td><td class="montant">{m(l.a!.prix)}</td><td class="montant">{l.montant === null ? '' : m(l.montant)}</td></tr>
          {/each}
          {#each apercu.totaux as [lib, v, gras]}
            <tr class:gras><td colspan="3">{lib}</td><td class="montant">{v === null ? '' : m(v)}</td></tr>
          {/each}
        </tbody>
      </table>
      {#if conditions && docCourant.attendu.type !== 'note-credit'}<p class="petit">Conditions : {conditions.libelle}.</p>{/if}
      {#if etranger}<p class="petit">{MENTION_ETRANGER}</p>{/if}
      {#if docCourant.attendu.type !== 'note-credit'}<div class="qr-section" aria-hidden="true"><span>Récépissé</span><span>Section paiement</span></div>{/if}
    </div>
    <button class="btn" disabled={pdfEnCours || !client} onclick={telechargerPdf}>{pdfEnCours ? 'Préparation…' : 'Télécharger le PDF'}</button>
    <p class="discret petit">PDF A4 avec la section de paiement QR (IBAN fictif). Ensuite, passez l'écriture au journal si l'exercice le demande.</p>
  </section>
</div>

<style>
  .module { display: grid; grid-template-columns: 260px minmax(0, 1fr) minmax(0, 360px); gap: 16px; align-items: start; }
  @media (max-width: 1350px) { .module { grid-template-columns: 260px minmax(0, 1fr); } .apercu { grid-column: 1 / -1; } }
  @media (max-width: 900px) { .module { grid-template-columns: 1fr; } }
  .taches { padding: 14px 0; }
  .taches h2 { font-size: var(--t-15); padding: 0 16px 8px; }
  .taches ul { list-style: none; margin: 0; padding: 0; }
  .doc { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; border: none; background: none; font: inherit; padding: 10px 16px; cursor: pointer; text-align: left; min-height: 44px; }
  .doc[aria-pressed='true'] { background: var(--c-orange-doux); box-shadow: inset 3px 0 0 var(--c-accent); font-weight: 650; }
  .statut { font-size: var(--t-12); border-radius: 999px; padding: 1px 9px; border: 1px solid var(--c-bordure-2); white-space: nowrap; font-weight: 600; }
  .statut.juste { color: var(--c-succes); background: var(--c-succes-fond); border-color: #b9dcc4; }
  .statut.revoir { color: var(--c-erreur); background: var(--c-erreur-fond); border-color: #f2b8c0; }
  .statut.validee { color: var(--c-structure); background: var(--c-bleu-doux); }
  .consigne, .source { padding: 10px 16px; border-top: 1px solid var(--c-bordure-3); }
  .consigne h3, .source h3 { font-size: var(--t-13); margin: 0 0 6px; color: var(--c-encre); }
  .consigne p { margin: 0; font-size: var(--t-14); }
  .source table { font-size: var(--t-13); }
  .remarque { margin: 6px 0 0; font-size: var(--t-13); background: var(--c-zebra); border-left: 3px solid var(--c-structure); padding: 4px 8px; }
  .edition { display: grid; gap: 16px; }
  .carte h2 { font-size: var(--t-15); }
  .grille { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .grille.bas { margin-top: 12px; max-width: 420px; }
  .groupe { display: grid; gap: 4px; font-size: var(--t-13); font-weight: 600; color: var(--c-texte-2); }
  .groupe .champ { font-weight: normal; color: var(--c-texte); }
  .positions { table-layout: fixed; width: 100%; }
  .positions td { vertical-align: middle; }
  .positions th:nth-child(2), .positions th:nth-child(3) { width: 92px; }
  .positions th:nth-child(4) { width: 116px; }
  .positions th:nth-child(5) { width: 48px; }
  .positions .champ.article { width: 100%; min-width: 0; }
  .positions .montant-champ { width: 100%; }
  .positions .court { width: 100%; }
  .court { width: 80px; text-align: right; }
  .montant-champ { width: 130px; text-align: right; }
  .totaux { display: grid; gap: 6px; max-width: 420px; margin-left: auto; }
  .ligne-total { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: var(--t-14); }
  .faux :global(.champ), .champ.faux { border-color: var(--c-erreur); box-shadow: 0 0 0 1px var(--c-erreur); }
  .juste :global(.champ), .champ.juste { border-color: var(--c-succes); }
  .actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  .actions .message { margin: 0; }
  .apercu { display: grid; gap: 8px; background: var(--c-fond-2); border: 1px solid var(--c-bordure-2); padding: 14px; border-radius: var(--r-3); }
  /* La feuille garde l'aspect papier en mode sombre : palette claire (.theme-clair), texte à l'encre. */
  .page { background: var(--c-fond); color: var(--c-texte); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15); padding: 18px 20px 0; font-size: var(--t-12); line-height: 1.45; }
  .page .haut { display: flex; justify-content: space-between; gap: 12px; }
  .page .emetteur { color: var(--c-structure); font-size: var(--t-14); }
  .page .droite { text-align: right; }
  .page .dest { margin: 16px 0 12px auto; width: 50%; }
  .page h3 { font-size: var(--t-15); margin: 0 0 6px; }
  .page table { font-size: var(--t-12); }
  .page tr.gras td { font-weight: 650; }
  .page .petit { font-size: var(--t-12); margin: 8px 0; }
  .qr-section { margin: 10px -20px 0; border-top: 1px dashed #777; display: grid; grid-template-columns: 34% 66%; font-size: 10px; font-weight: 650; }
  .qr-section span { padding: 8px 10px 40px; }
  .qr-section span:first-child { border-right: 1px dashed #777; }
  .mention { font-size: var(--t-12); font-weight: 600; min-width: 56px; }
  .faux .mention, .ligne-revoir td { color: var(--c-erreur); }
  .juste .mention { color: var(--c-succes); }
  .ligne-revoir td { font-size: var(--t-13); padding-top: 0; }
  .ligne-total { flex-wrap: wrap; }
  @media (max-width: 700px) {
    .positions, .positions tbody, .positions tr, .positions td { display: block; width: 100%; }
    .positions thead { display: none; }
    .positions tr { display: grid; grid-template-columns: 64px minmax(0, 1fr) 104px 44px; align-items: center; gap: 6px 8px; padding: 8px 12px; border-bottom: 1px solid var(--c-bordure-3); }
    .positions td { min-width: 0; }
    .positions td { padding: 0; border: none; }
    .positions td:first-child { grid-column: 1 / -1; }
    .positions tr.ligne-revoir { display: block; }
    .grille { grid-template-columns: 1fr; }
  }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
