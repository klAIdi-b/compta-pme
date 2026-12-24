<!-- Espace enseignant, onglet « Dossiers » : dossiers de pièces comptables à distribuer (PDF et fichiers d'exercice). -->
<script lang="ts">
  import { COMPLEMENTS_CORRIGE, DOSSIERS, versionEvaluation } from '../../data/dossiers';
  import { plan } from '../../data/plan';
  import { classerExercices, etiquetteNiveau, LIBELLES_FILIERE, type Exercice } from '../../engine/exercice';
  import { EXT_EXERCICE, exporterExercice, nomFichier } from '../../io/fichiers';
  import { telecharger, telechargerBlob } from '../fichiers-navigateur';
  import { etat } from '../etat.svelte';
  import { enseignant } from '../enseignant.svelte';
  import BoutonLien from '../composants/BoutonLien.svelte';
  import ImprimerExercice from '../composants/ImprimerExercice.svelte';
  import { exercicesDemo } from '../../data/demos';

  /** Impression d'un exercice du logiciel (phase V2) : tous les exercices du catalogue, journal et dossiers de pièces. */
  const imprimables = classerExercices(exercicesDemo);
  let aImprimerId = $state('');
  const aImprimer = $derived(exercicesDemo.find((e) => e.id === aImprimerId));

  const groupes = classerExercices(DOSSIERS);
  let enCours = $state<string | null>(null);
  let erreur = $state('');

  async function pdf(ex: Exercice, quoi: 'dossier' | 'corrige') {
    erreur = '';
    enCours = `${ex.id}:${quoi}`;
    try {
      const m = await import('../../pdf/dossier');
      if (quoi === 'dossier') {
        const nom = nomFichier([ex.raisonSociale, 'dossier'], '.pdf');
        telechargerBlob(nom, await m.genererPdfDossier(ex, plan, nom));
      } else {
        const nom = nomFichier([ex.raisonSociale, 'corrige'], '.pdf');
        telechargerBlob(nom, await m.genererPdfCorrige(ex, plan, nom, COMPLEMENTS_CORRIGE[ex.id]));
      }
    } catch (e) {
      erreur = `Le PDF n'a pas pu être créé : ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      enCours = null;
    }
  }

  /** Paquet ZIP : « eleves » (dossier PDF + fichier d'entraînement) ou « enseignant » (tout, corrigé compris). */
  async function paquet(ex: Exercice, pour: 'eleves' | 'enseignant') {
    erreur = '';
    enCours = `${ex.id}:${pour}`;
    try {
      const [p, z] = await Promise.all([import('../../pdf/paquet'), import('../../io/zip')]);
      const fichiers = pour === 'eleves' ? await p.paquetEleves(ex, plan) : await p.paquetEnseignant(ex, plan, COMPLEMENTS_CORRIGE[ex.id]);
      const zip = z.creerZip(fichiers);
      telechargerBlob(nomFichier([ex.raisonSociale, pour], '.zip'), new Blob([zip], { type: 'application/zip' }));
    } catch (e) {
      erreur = `Le paquet n'a pas pu être créé : ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      enCours = null;
    }
  }

  function apercu(ex: Exercice) {
    etat.ouvrirApercu(ex);
    enseignant.ouvert = false;
  }

  function fichier(ex: Exercice, mode: 'entrainement' | 'evaluation') {
    const e = mode === 'evaluation' ? versionEvaluation(ex) : ex;
    telecharger(nomFichier([ex.raisonSociale, mode === 'evaluation' ? 'evaluation' : 'entrainement'], EXT_EXERCICE), exporterExercice(e));
  }
</script>

<div class="avis-public" role="note">
  <b>Entraînement ou évaluation ?</b> Les dossiers fournis avec le logiciel et leurs corrigés sont publics : tout élève
  peut les retrouver, et ouvrir la version d'entraînement dans un autre onglet pour voir la solution. Ils servent donc à
  l'entraînement et à l'évaluation formative, jamais à une note. La « Variante d'évaluation » change les montants
  (tous multipliés par un même nombre), pas les opérations ni les comptes : elle ne suffit pas non plus pour une note.
  Pour une évaluation notée, créez un exercice à vous (ou modifiez plusieurs opérations de la variante) et faites-la
  passer en classe, sous surveillance.
</div>

<p class="discret aide-haut">
  Un dossier par grand thème, chacun avec une entreprise fictive et 10 à 12 pièces comptables. Distribuez aux élèves le
  dossier PDF et le fichier d'exercice ; les pièces s'affichent aussi dans le journal. Les élèves les trouvent aussi
  dans « Exercices », en entraînement.
</p>
{#if erreur}<div class="alerte" role="alert">{erreur}</div>{/if}

<section class="carte imprimer-catalogue" aria-labelledby="titre-imprimer">
  <h2 id="titre-imprimer">Imprimer un exercice du logiciel</h2>
  <div class="corps-carte">
    <p class="discret petit">
      Pour distribuer l'énoncé sur papier : l'élève tape le code imprimé dans « Exercices › J'ai reçu un exercice › Une feuille
      avec un code », et sa copie se corrige dans l'onglet « Copies ».
    </p>
    <label class="choix-imprimer">
      <span>Exercice</span>
      <select class="champ" bind:value={aImprimerId}>
        <option value="">Choisissez un exercice…</option>
        {#each imprimables as g (`${g.filiere}-${g.difficulte}`)}
          <optgroup label={`${LIBELLES_FILIERE[g.filiere]} · niveau ${g.difficulte}${g.titre ? ` · ${g.titre}` : ''}`}>
            {#each g.exercices as e (e.id)}<option value={e.id}>{e.titre}</option>{/each}
          </optgroup>
        {/each}
      </select>
    </label>
    {#if aImprimer}
      {#key aImprimer.id}<ImprimerExercice ex={aImprimer} complements={COMPLEMENTS_CORRIGE[aImprimer.id]} />{/key}
    {/if}
  </div>
</section>

{#each groupes as g, i}
  {#if i === 0 || groupes[i - 1]!.filiere !== g.filiere}<h2 class="filiere">{LIBELLES_FILIERE[g.filiere]}</h2>{/if}
  <section class="carte">
    <h3>Niveau {g.difficulte}{g.titre ? ` · ${g.titre}` : ''}</h3>
    <table class="tableau empile">
      <thead>
        <tr><th>Dossier</th><th class="num">Pièces</th><th>Pour les élèves</th><th>Pour l'enseignant</th></tr>
      </thead>
      <tbody>
        {#each g.exercices as ex (ex.id)}
          <tr>
            <td class="dossier pleine">
              <strong>{ex.raisonSociale}</strong> <span class="badge niveau">{etiquetteNiveau(ex)}</span>
              <div class="liens-dossier"><button class="btn-lien" onclick={() => apercu(ex)}>Aperçu</button>
              <BoutonLien exerciceId={ex.id} />
              <button
                class="btn-lien"
                onclick={() => {
                  try {
                    erreur = enseignant.creerVariante($state.snapshot(ex) as Exercice).avertissements.join(' ');
                  } catch (e) {
                    erreur = e instanceof Error ? e.message : String(e);
                  }
                }}>Variante d'évaluation</button
              ></div>
              <span class="discret petit">{(ex.sujets ?? []).join(' · ')}</span>
            </td>
            <td class="num pleine" data-etiquette="Pièces">{ex.operations.length}</td>
            <td class="actions pleine" data-etiquette="Pour les élèves">
              <button class="btn btn-principal" disabled={enCours !== null} onclick={() => paquet(ex, 'eleves')}>
                {enCours === `${ex.id}:eleves` ? 'Création…' : 'Paquet élèves (ZIP)'}
              </button>
              <button class="btn" disabled={enCours !== null} onclick={() => pdf(ex, 'dossier')}>
                {enCours === `${ex.id}:dossier` ? 'Création…' : 'Dossier PDF'}
              </button>
              <button class="btn" onclick={() => fichier(ex, 'entrainement')}>Fichier entraînement</button>
              <button class="btn" onclick={() => fichier(ex, 'evaluation')}>Fichier évaluation formative</button>
            </td>
            <td class="actions pleine" data-etiquette="Pour l'enseignant">
              <button class="btn btn-principal" disabled={enCours !== null} onclick={() => paquet(ex, 'enseignant')}>
                {enCours === `${ex.id}:enseignant` ? 'Création…' : 'Paquet complet (ZIP)'}
              </button>
              <button class="btn" disabled={enCours !== null} onclick={() => pdf(ex, 'corrige')}>
                {enCours === `${ex.id}:corrige` ? 'Création…' : 'Corrigé PDF'}
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
{/each}

<p class="discret petit aide">
  Paquet élèves : dossier PDF et fichier d'entraînement, à déposer tel quel pour la classe. Paquet complet : en plus, le
  corrigé PDF, le fichier d'évaluation et sa version enseignant ; il contient les corrigés, à garder pour vous.
  Fichier entraînement : corrigé encodé, retour immédiat. Fichier évaluation formative : aucun retour pendant la
  saisie, correction affichée quand l'élève termine ; les copies se corrigent aussi dans l'onglet « Copies » (le corrigé
  y est déjà connu). Le corrigé PDF contient les
  écritures de chaque pièce, le bouclement s'il est demandé et les états financiers.
</p>

<style>
  .imprimer-catalogue .corps-carte { display: flex; flex-direction: column; gap: var(--e-3); }
  .imprimer-catalogue h2 { padding: 14px 18px; border-bottom: 1px solid var(--c-bordure-3); }
  .choix-imprimer { display: flex; flex-direction: column; gap: 4px; max-width: 560px; }
  .imprimer-catalogue p { margin: 0; }
  .avis-public { background: var(--c-alerte-fond); border-left: 4px solid var(--c-avert-trait); padding: 10px 14px; margin-bottom: 12px; max-width: 900px; }
  .aide-haut { margin: 0 0 12px; max-width: 900px; }
  h2.filiere { font-size: var(--t-17); color: var(--c-structure); margin: 18px 0 8px; }
  .carte { margin-bottom: 14px; }
  .carte h3 { margin: 0; padding: 10px 14px; font-size: var(--t-14); border-bottom: 1px solid var(--c-bordure-2); }
  .num { text-align: right; width: 70px; }
  /* Les boutons passent à la ligne dans leur colonne : aucun ne sort de la carte (24.12.2026). */
  .dossier { width: 34%; }
  .liens-dossier { display: flex; flex-wrap: wrap; gap: 2px 14px; margin: 4px 0; }
  .actions .btn { margin: 2px 4px 2px 0; }
  .aide { margin-top: 8px; max-width: 900px; }
  @media (max-width: 700px) { .num, .dossier { width: auto; text-align: left; } }
</style>
