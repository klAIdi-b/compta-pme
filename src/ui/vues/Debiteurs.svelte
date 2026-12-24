<!--
  Module Facturation, étape 2 : débiteurs (maquette facturation-module.html validée le 30.11.2026, écrans 3 et 3 bis).
  L'élève rattache chaque encaissement à la facture qu'il paie (ou à aucune), indique la situation et le reste à
  encaisser de chaque facture, puis établit les rappels nécessaires (nouveau délai, montant avec les frais de rappel,
  PDF). Entraînement : après « Vérifier », chaque champ est marqué « Juste » ou « À revoir » ; évaluation : rien.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { controlerChamp } from '../../engine/champs';
  import {
    AUCUNE_FACTURE, champsDebiteurs, LIBELLES_SITUATION_DEBITEUR, montantDu,
    type ModuleFacturation, type SituationDebiteur,
  } from '../../engine/documents-vente';
  import { annee } from '../../engine/dates';
  import { lireMontant } from '../../engine/money';
  import { telechargerBlob } from '../fichiers-navigateur';
  import { dt, m } from '../format';

  const module: ModuleFacturation = etat.exercice.parametres.facturation!.module!;
  const c = module.debiteurs!;
  const f = module.fichiers;
  const saisie = etat.session!.fiches.facturation!.controle;

  const entrainement = $derived(etat.retour);
  const ferme = $derived(etat.verrouille);
  const an = $derived(annee(etat.exercice.debut));
  const SITUATIONS = Object.keys(LIBELLES_SITUATION_DEBITEUR) as SituationDebiteur[];
  const nomClient = (code: string) => f.clients.find((x) => x.code === code)?.nom ?? code;
  const conditions = (code: string) => f.conditions.find((x) => x.code === code)?.libelle ?? code;

  const champs = $derived(champsDebiteurs(f, c, saisie));
  const parCle = $derived(new Map(champs.map((x) => [x.cle, x])));
  const verifie = $derived(saisie.verifie === '1');
  function etatDe(cle: string): 'juste' | 'faux' | null {
    if (!entrainement || !verifie) return null;
    const ch = parCle.get(cle);
    if (!ch) return null;
    return controlerChamp(ch, saisie[cle], an) ? 'juste' : 'faux';
  }
  const mention = (cle: string) => (etatDe(cle) === 'faux' ? 'À revoir' : etatDe(cle) === 'juste' ? 'Juste' : '');
  const aRevoir = $derived(entrainement && verifie ? champs.filter((x) => controlerChamp(x, saisie[x.cle], an) !== true) : []);

  const rappels = $derived(c.factures.filter((x) => saisie[`rp:${x.numero}`] === '1'));
  /** Encaissements rattachés par l'élève à une facture. */
  const recu = (numero: string) => c.credits.filter((x) => saisie[`c:${x.id}`] === numero).reduce((s, x) => s + x.montant, 0);
  function basculerRappel(numero: string) {
    if (saisie[`rp:${numero}`] === '1') {
      delete saisie[`rp:${numero}`];
      delete saisie[`rpj:${numero}`];
      delete saisie[`rpm:${numero}`];
    } else saisie[`rp:${numero}`] = '1';
  }

  let pdfEnCours = $state('');
  async function pdfRappel(numero: string) {
    const fa = c.factures.find((x) => x.numero === numero)!;
    const client = f.clients.find((x) => x.code === fa.client);
    const e = f.entreprise;
    const montant = lireMontant((saisie[`rpm:${numero}`] ?? '').replace(/['’\s]/g, ''));
    const adresse = (a: { rue?: string; numero?: string; npa: string; localite: string }) => [[a.rue, a.numero].filter(Boolean).join(' '), `${a.npa} ${a.localite}`].filter((x) => x.trim());
    pdfEnCours = numero;
    try {
      const { pdfFacture } = await import('../../pdf/facture');
      const blob = await pdfFacture({
        titre: '1er rappel, facture',
        numero,
        dateTexte: `${e.localite}, le ${dt(c.date)}`,
        emetteur: [e.nom, ...(e.titulaire ? [e.titulaire] : []), ...adresse(e)],
        numeroTva: e.numeroTva,
        destinataire: client ? [client.nom, ...adresse(client)] : [],
        references: [`Notre facture n° ${numero} du ${dt(fa.date)} n'est pas encore payée. Nous vous prions de régler le montant ci-dessous.`],
        lignes: [
          { designation: `Facture n° ${numero} du ${dt(fa.date)}`, quantite: '', unite: '', prix: '', montant: m(fa.total) },
          ...(fa.noteCredit ? [{ designation: `Note de crédit ${fa.noteCredit.numero}`, quantite: '', unite: '', prix: '', montant: m(-fa.noteCredit.montant) }] : []),
          ...(recu(numero) ? [{ designation: 'Paiements reçus', quantite: '', unite: '', prix: '', montant: m(-recu(numero)) }] : []),
          { designation: 'Frais de rappel (TVA 8,1 % comprise)', quantite: '', unite: '', prix: '', montant: m(c.fraisRappel) },
        ],
        totaux: [['Montant à payer', montant === null ? '' : m(montant), true]],
        conditions: [(saisie[`rpj:${numero}`] ?? '').trim() ? `À payer jusqu'au ${saisie[`rpj:${numero}`]}.` : ''].filter(Boolean),
        qr: client ? {
          iban: e.iban, monnaie: 'CHF', message: `Rappel facture ${numero}`,
          creancier: { nom: e.nom, rue: e.rue, numero: e.numero, npa: e.npa, localite: e.localite, pays: e.pays ?? 'CH' },
          debiteur: { nom: client.nom, rue: client.rue, numero: client.numero, npa: client.npa, localite: client.localite, pays: client.pays ?? 'CH' },
          ...(montant !== null && montant > 0 ? { montant } : {}),
        } : null,
        montantQr: montant === null ? '' : m(montant),
      });
      telechargerBlob(`Rappel facture ${numero}.pdf`, blob);
    } finally {
      pdfEnCours = '';
    }
  }
</script>

<p class="consigne">
  Nous sommes le {dt(c.date)}. Rattachez chaque encaissement à la facture qu'il paie, indiquez la situation de chaque
  facture et ce qu'il reste à encaisser, puis établissez les rappels nécessaires (frais de rappel <span class="num">{m(c.fraisRappel)}</span>
  TVA comprise, nouveau délai de {c.delaiRappel} jours). Inscrivez 0 comme reste d'une facture soldée.
</p>

<div class="deux">
  <section class="carte">
    <h2>Encaissements de la période</h2>
    <table class="empile" style:--colonnes={2}>
      <thead><tr><th>Date</th><th>Donneur d'ordre</th><th class="montant">Montant</th><th>Facture payée</th></tr></thead>
      <tbody>
        {#each c.credits as cr, i (cr.id)}
          <tr class:zebre={i % 2 === 1}>
            <td class="nowrap" data-etiquette="Date">{dt(cr.date)}</td>
            <td class="large">{cr.donneur}{#if cr.source === 'caisse'}<span class="discret petit"> · ticket de caisse</span>{/if}</td>
            <td class="montant num" data-etiquette="Montant">{m(cr.montant)}</td>
            <td class="pleine" data-etiquette="Facture payée" class:faux={etatDe(`c:${cr.id}`) === 'faux'} class:juste={etatDe(`c:${cr.id}`) === 'juste'}>
              <select class="champ" aria-label={`Facture payée par ${cr.donneur} le ${dt(cr.date)}`} aria-invalid={etatDe(`c:${cr.id}`) === 'faux'} disabled={ferme} bind:value={saisie[`c:${cr.id}`]}>
                <option value="">Choisir…</option>
                {#each c.factures as fa}<option value={fa.numero}>{fa.numero} · {nomClient(fa.client)}</option>{/each}
                <option value={AUCUNE_FACTURE}>Aucune facture (autre encaissement)</option>
              </select>
              <span class="mention">{mention(`c:${cr.id}`)}</span>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>

  <section class="carte">
    <h2>Factures à contrôler</h2>
    <table class="empile factures" style:--colonnes={2}>
      <thead><tr><th>N°</th><th>Client</th><th>Date</th><th>Conditions</th><th class="montant">Montant dû</th><th>Situation au {dt(c.date)}</th><th class="montant">Reste à encaisser</th><th>Rappel</th></tr></thead>
      <tbody>
        {#each c.factures as fa, i (fa.numero)}
          <tr class:zebre={i % 2 === 1}>
            <td class="nowrap num" data-etiquette="N°">{fa.numero}</td>
            <td class="large">{nomClient(fa.client)}</td>
            <td class="nowrap" data-etiquette="Date">{dt(fa.date)}</td>
            <td data-etiquette="Conditions">{conditions(fa.conditions)}</td>
            <td class="montant num" data-etiquette="Montant dû">{m(montantDu(fa))}{#if fa.noteCredit}<span class="discret petit"><br />{m(fa.total)} − {fa.noteCredit.numero}</span>{/if}</td>
            <td class="pleine" data-etiquette={`Situation au ${dt(c.date)}`} class:faux={etatDe(`s:${fa.numero}`) === 'faux'} class:juste={etatDe(`s:${fa.numero}`) === 'juste'}>
              <select class="champ" aria-label={`Situation de la facture ${fa.numero}`} aria-invalid={etatDe(`s:${fa.numero}`) === 'faux'} disabled={ferme} bind:value={saisie[`s:${fa.numero}`]}>
                <option value="">Choisir…</option>
                {#each SITUATIONS as s}<option value={s}>{LIBELLES_SITUATION_DEBITEUR[s]}</option>{/each}
              </select>
              <span class="mention">{mention(`s:${fa.numero}`)}</span>
            </td>
            <td data-etiquette="Reste à encaisser" class:faux={etatDe(`r:${fa.numero}`) === 'faux'} class:juste={etatDe(`r:${fa.numero}`) === 'juste'}>
              <input class="champ montant num" inputmode="decimal" aria-label={`Reste à encaisser, facture ${fa.numero}`} aria-invalid={etatDe(`r:${fa.numero}`) === 'faux'} disabled={ferme} bind:value={saisie[`r:${fa.numero}`]} />
              <span class="mention">{mention(`r:${fa.numero}`)}</span>
            </td>
            <td data-etiquette="Rappel">
              <button class="btn btn-petit" aria-label={`Rappel de la facture ${fa.numero}`} aria-pressed={saisie[`rp:${fa.numero}`] === '1'} disabled={ferme} onclick={() => basculerRappel(fa.numero)}>Rappel</button>
              <span class="mention" class:faux={etatDe(`rp:${fa.numero}`) === 'faux'} class:juste={etatDe(`rp:${fa.numero}`) === 'juste'}>{mention(`rp:${fa.numero}`)}</span>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
</div>

{#each rappels as fa (fa.numero)}
  <section class="carte rappel">
    <h2>1er rappel · facture {fa.numero} · {nomClient(fa.client)}</h2>
    <div class="corps-carte">
      <table class="lignes-rappel">
        <tbody>
          <tr><td>Facture n° {fa.numero} du {dt(fa.date)}</td><td class="montant num">{m(fa.total)}</td></tr>
          {#if fa.noteCredit}<tr><td>Note de crédit {fa.noteCredit.numero}</td><td class="montant num">− {m(fa.noteCredit.montant)}</td></tr>{/if}
          {#if recu(fa.numero)}<tr><td>Paiements reçus (vos rattachements)</td><td class="montant num">− {m(recu(fa.numero))}</td></tr>{/if}
          <tr><td>Frais de rappel (TVA 8,1 % comprise)</td><td class="montant num">{m(c.fraisRappel)}</td></tr>
        </tbody>
      </table>
      <div class="grille">
        <div class="groupe" class:faux={etatDe(`rpj:${fa.numero}`) === 'faux'} class:juste={etatDe(`rpj:${fa.numero}`) === 'juste'}>
          <span aria-hidden="true">Payable jusqu'au</span>
          <input class="champ num" placeholder="JJ.MM.AAAA" aria-label={`Rappel ${fa.numero} : payable jusqu'au`} aria-invalid={etatDe(`rpj:${fa.numero}`) === 'faux'} disabled={ferme} bind:value={saisie[`rpj:${fa.numero}`]} />
          <span class="mention">{mention(`rpj:${fa.numero}`)}</span>
        </div>
        <div class="groupe" class:faux={etatDe(`rpm:${fa.numero}`) === 'faux'} class:juste={etatDe(`rpm:${fa.numero}`) === 'juste'}>
          <span aria-hidden="true">Montant à payer</span>
          <input class="champ num" inputmode="decimal" aria-label={`Rappel ${fa.numero} : montant à payer`} aria-invalid={etatDe(`rpm:${fa.numero}`) === 'faux'} disabled={ferme} bind:value={saisie[`rpm:${fa.numero}`]} />
          <span class="mention">{mention(`rpm:${fa.numero}`)}</span>
        </div>
      </div>
      <button class="btn" disabled={pdfEnCours === fa.numero} onclick={() => pdfRappel(fa.numero)}>{pdfEnCours === fa.numero ? 'Préparation…' : 'Télécharger le rappel (PDF)'}</button>
    </div>
  </section>
{/each}

<section class="carte">
  <div class="corps-carte">
    <label class="mesure">
      Mesures proposées à la direction (non corrigées)
      <textarea rows="3" disabled={ferme} bind:value={saisie.mesure} placeholder="Par exemple : réclamer l'escompte déduit hors délai, relancer le solde d'un paiement partiel…"></textarea>
    </label>
  </div>
</section>

<div class="actions">
  <button class="btn btn-principal" disabled={ferme} onclick={() => (saisie.verifie = '1')}>{verifie ? 'Vérifier à nouveau' : 'Vérifier le contrôle'}</button>
  {#if entrainement && verifie}
    {#if aRevoir.length === 0}
      <p class="message succes" role="status">Contrôle juste.</p>
    {:else}
      <p class="message erreur" role="status">{aRevoir.length} {aRevoir.length > 1 ? 'éléments à revoir' : 'élément à revoir'} : {aRevoir.map((x) => x.libelle).join(' ; ')}.</p>
    {/if}
  {:else if verifie}
    <p class="discret" role="status">Contrôle enregistré. Vous pouvez encore le modifier.</p>
  {/if}
</div>
<p class="discret note">Ensuite, comptabilisez les encaissements au journal si l'exercice le demande.</p>

<style>
  .consigne { margin: 0 0 var(--e-3); }
  .deux { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.4fr); gap: var(--e-4); align-items: start; margin-bottom: var(--e-4); }
  /* Côte à côte seulement si les deux tableaux tiennent sans défiler ; sinon l'un sous l'autre (24.12.2026). */
  @media (max-width: 1799px) { .deux { grid-template-columns: minmax(0, 1fr); } }
  .carte { margin-bottom: var(--e-4); overflow-x: auto; }
  .carte h2 { font-size: var(--t-15); }
  td .champ { max-width: 260px; }
  td .champ.montant { width: 110px; text-align: right; }
  .mention { display: block; font-size: var(--t-12); font-weight: 600; }
  .faux .mention, .mention.faux { color: var(--c-erreur); }
  .juste .mention, .mention.juste { color: var(--c-succes); }
  .rappel .lignes-rappel { max-width: 520px; margin-bottom: var(--e-3); }
  .grille { display: grid; grid-template-columns: repeat(2, minmax(0, 220px)); gap: var(--e-3); margin-bottom: var(--e-3); }
  @media (max-width: 600px) { .grille { grid-template-columns: 1fr; } }
  .groupe { display: grid; gap: var(--e-1); font-size: var(--t-13); font-weight: 600; color: var(--c-texte-2); }
  .groupe .champ { font-weight: normal; color: var(--c-texte); }
  .mesure { display: flex; flex-direction: column; gap: var(--e-2); font-weight: bold; }
  .mesure textarea { font: inherit; font-weight: normal; padding: var(--e-2); border: 1px solid var(--c-bordure); border-radius: var(--r-2); }
  .actions { display: flex; gap: var(--e-3); align-items: center; flex-wrap: wrap; }
  .actions .message { margin: 0; }
  @media (min-width: 701px) and (max-width: 1250px) {
    .factures :is(td, th) { padding-inline: 5px; letter-spacing: normal; font-size: var(--t-13); }
    .factures th { white-space: normal; }
    .factures td .champ { max-width: 112px; padding-inline: 8px; }
    .factures td .champ.montant { width: 82px; }
    .factures :global(.btn-petit) { padding-inline: 8px; }
  }
  .petit { font-size: var(--t-12); }
  .nowrap { white-space: nowrap; }
  .note { margin-top: var(--e-2); }
</style>
