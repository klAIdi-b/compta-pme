<!--
  Bilan d'ouverture : l'élève classe chaque compte dans sa masse, puis calcule les totaux et la fortune nette.
  Avec des documents d'inventaire (« Comme en entreprise », 01.12.2026) : les montants ne sont pas donnés, l'élève les
  tire des documents (comptage de caisse, relevés, factures ouvertes, stock…) avant de classer et de totaliser.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { vueEleve } from '../modes';
  import FinExercice from '../composants/FinExercice.svelte';
  import { attendusBilanOuverture, bilanOuverture, bilanOuvertureTermine, MASSES } from '../../engine/fiches-cfc';
  import { indexPlan } from '../../engine/dossier';
  import { formatMontant as m } from '../../engine/money';
  import FicheCalcul, { type SectionCalcul } from '../composants/FicheCalcul.svelte';

  const b = $derived(bilanOuverture(etat.exercice.ouvertureActif, etat.exercice.ouverturePassif));
  const plan = $derived(indexPlan(etat.dossier.plan));
  const entrainement = $derived(etat.retour);
  const inventaires = $derived(etat.exercice.parametres.inventaires ?? []);
  const avecInventaires = $derived(inventaires.length > 0);
  const session = etat.session!;
  if (!session.fiches.bilanOuverture) session.fiches.bilanOuverture = {};
  const saisies = session.fiches.bilanOuverture;
  const nom = (n: string) => plan.get(n)?.intitule ?? n;
  /** Colonne de nombres d'un document : toutes ses cellules sont des montants ou des quantités (alignée à droite). */
  const colonneNombre = (lignes: string[][], i: number) => lignes.every((l) => (l[i] ?? '').trim() === '' || /^[−-]?[\d'’]+(\.\d+)?$/.test((l[i] ?? '').trim())) && lignes.some((l) => (l[i] ?? '').trim() !== '');

  const attendus = $derived(attendusBilanOuverture(b, saisies, avecInventaires));

  const classes = $derived(b.postes.filter((p) => saisies[`masse:${p.numero}`]).length);
  /** Fiche faite : l'élève passe au journal, ou l'exercice est terminé s'il n'a pas de journal. */
  const termine = $derived(vueEleve(etat.genre) && bilanOuvertureTermine(b, saisies, avecInventaires, entrainement));
  const avecJournal = $derived(etat.exercice.operations.length > 0);
  const justes = $derived(b.postes.filter((p) => saisies[`masse:${p.numero}`] === p.masse).length);

  const sections = $derived<SectionCalcul[]>([
    ...(avecInventaires
      ? [{
          titre: "Montants d'après les inventaires",
          lignes: b.postes.map((p) => ({
            cle: `montant:${p.numero}`,
            libelle: nom(p.numero),
            formule: "d'après les documents d'inventaire ci-dessus",
            type: 'chf' as const,
            attendu: p.montant,
          })),
        }]
      : []),
    {
      titre: 'Totaux et fortune nette',
      lignes: [
        ...MASSES.filter((x) => x.cle !== 'capitauxPropres').map((x) => ({
          cle: `total:${x.cle}`,
          libelle: x.titre,
          formule: 'somme des comptes classés dans cette masse',
          type: 'chf' as const,
          attendu: attendus[`total:${x.cle}`]!,
        })),
        { cle: 'totalActifs', libelle: 'Total des actifs', formule: 'actifs circulants + actifs immobilisés', type: 'chf', attendu: attendus.totalActifs!, fort: true },
        { cle: 'capitauxEtrangers', libelle: 'Total des capitaux étrangers', formule: 'court terme + long terme', type: 'chf', attendu: attendus.capitauxEtrangers!, fort: true },
        {
          cle: 'fortuneNette',
          libelle: 'Capitaux propres (fortune nette)',
          formule: 'actifs − capitaux étrangers ; un découvert s\'écrit avec un signe moins',
          type: 'chf',
          attendu: attendus.fortuneNette!,
          fort: true,
        },
      ],
    },
  ]);
</script>

<div class="titre">
  <h1>Bilan d'ouverture</h1>
  <span class="sous">{avecInventaires ? "Tirer les montants des inventaires, classer les comptes, puis calculer la fortune nette" : 'Classer les comptes dans les cinq masses, puis calculer la fortune nette'}</span>
</div>

{#if avecInventaires}
  <h2 class="groupe">Documents d'inventaire</h2>
  <div class="documents">
    {#each inventaires as d, k (k)}
      <section class="carte document">
        <h3 id={`inventaire-${k}`}>{d.titre}{#if d.sousTitre}<span class="discret petit"> · {d.sousTitre}</span>{/if}</h3>
        <table aria-labelledby={`inventaire-${k}`}>
          <thead><tr>{#each d.entetes as e, i}<th class:montant={colonneNombre(d.lignes, i)}>{e}</th>{/each}</tr></thead>
          <tbody>
            {#each d.lignes as l, j}<tr class:zebre={j % 2 === 1}>{#each l as x, i}<td class:montant={colonneNombre(d.lignes, i)} class:num={colonneNombre(d.lignes, i)}>{x}</td>{/each}</tr>{/each}
          </tbody>
        </table>
        {#each d.pied ?? [] as p}<p class="pied petit">{p}</p>{/each}
      </section>
    {/each}
  </div>
{/if}

<section class="carte">
  <h2>Classer les comptes</h2>
  <table class="empile fiche">
    <thead>
      <tr>
        <th>Compte</th>
        {#if !avecInventaires}<th class="montant" style="width:140px">Montant</th>{/if}
        <th style="width:270px">Masse du bilan</th>
        {#if entrainement}<th style="width:100px">Contrôle</th>{/if}
      </tr>
    </thead>
    <tbody>
      {#each b.postes as p, i (p.numero)}
        {@const choix = saisies[`masse:${p.numero}`] ?? ''}
        <tr class:zebre={i % 2 === 1}>
          <td class="large">{nom(p.numero)}{#if etat.prefs.numerosComptes}<span class="discret petit numero">{p.numero}</span>{/if}</td>
          {#if !avecInventaires}<td class="montant cellule-montant">{m(p.montant)}</td>{/if}
          <td class="cellule-choix">
            <select class="champ" aria-label={`Masse du compte ${nom(p.numero)}`} bind:value={saisies[`masse:${p.numero}`]}>
              <option value="">Choisir…</option>
              {#each MASSES.filter((x) => x.cle !== 'capitauxPropres') as x (x.cle)}<option value={x.cle}>{x.titre}</option>{/each}
            </select>
          </td>
          {#if entrainement}
            <td class:juste={choix === p.masse} class:faux={choix !== '' && choix !== p.masse}>
              {choix === '' ? '' : choix === p.masse ? 'Juste' : 'À revoir'}
            </td>
          {/if}
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="discret petit pied">
    {classes} compte{classes > 1 ? 's' : ''} classé{classes > 1 ? 's' : ''} sur {b.postes.length}{#if entrainement && classes > 0}, dont {justes} juste{justes > 1 ? 's' : ''}{/if}.
    Le capital n'est pas donné : c'est la fortune nette à calculer ci-dessous.
  </p>
</section>

<FicheCalcul {sections} {saisies} {entrainement} />

{#if avecJournal && vueEleve(etat.genre)}
  <section class="carte suite">
    <p role="status">{#if termine}<b>Fiche terminée.</b> Passez maintenant les opérations au journal.{:else}Complétez la fiche, puis passez au journal.{/if}</p>
    <button class="btn" class:btn-principal={termine} onclick={() => etat.commencerSaisie()}>Passer au journal<span class="fleche" aria-hidden="true">→</span></button>
  </section>
{:else if termine}
  <FinExercice />
{/if}

<style>
  section { margin-bottom: 16px; }
  h2 { padding: 10px 14px; border-bottom: 1px solid var(--c-bordure-2); }
  h2.groupe { padding: 0; border: 0; font-size: var(--t-17); margin: 0 0 var(--e-2); }
  .documents { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(440px, 100%), 1fr)); align-items: start; gap: var(--e-3); margin-bottom: var(--e-4); }
  .document { margin: 0; overflow-x: auto; }
  .document h3 { font-size: var(--t-15); padding: var(--e-2) var(--e-3); border-bottom: 1px solid var(--c-bordure-2); margin: 0; }
  select { width: 100%; }
  .suite { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--e-3); padding: var(--e-4); }
  .suite p { margin: 0; }
  .pied { padding: 8px 14px; margin: 0; }
  @media (max-width: 700px) {
    .fiche tr { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
    .fiche .large { grid-column: 1; }
    .fiche .cellule-montant { grid-column: 2; order: -1; }
    .fiche .cellule-choix { grid-column: 1 / -1; }
    .suite .btn { width: 100%; }
  }
  .petit { font-size: var(--t-12); }
  .numero { margin-left: 6px; }
  .juste { color: var(--c-ok); font-weight: bold; }
  .faux { color: var(--c-erreur); font-weight: bold; }
</style>
