<!-- Espace enseignant, « Exercices prêts » : exercices du logiciel et dossiers de pièces, par année, à distribuer ou à copier
     (maquette enseignant-editeur-lecon.html, validée le 24.12.2026 ; réunit l'ancien onglet « Dossiers » et la liste d'exemples). -->
<script lang="ts">
  import { COMPLEMENTS_CORRIGE, DOSSIERS, versionEvaluation } from '../../data/dossiers';
  import { plan } from '../../data/plan';
  import { LIBELLES_PARCOURS, type Exercice, type Parcours } from '../../engine/exercice';
  import { EXT_EXERCICE, exporterExercice, nomFichier } from '../../io/fichiers';
  import { telecharger, telechargerBlob } from '../fichiers-navigateur';
  import { etat } from '../etat.svelte';
  import { enseignant, nouvelIdentifiant } from '../enseignant.svelte';
  import { groupesDe } from '../liste-exercices';
  import { normaliser } from '../format';
  import BoutonLien from '../composants/BoutonLien.svelte';
  import Distribuer from '../composants/Distribuer.svelte';

  const ANNEES: Parcours[] = ['cfc1', 'cfc2', 'finances', 'mp'];
  const dossiers = new Set(DOSSIERS.map((d) => d.id));
  let recherche = $state('');
  /** Exercice dont le panneau « Distribuer » est ouvert. */
  let distribue = $state<Exercice | null>(null);
  const cherche = $derived(normaliser(recherche.trim()));
  /** Sans recherche, l'année choisie ; avec une recherche, toutes les années. */
  const listes = $derived(
    (cherche ? ANNEES : [enseignant.annee])
      .map((p) => ({
        annee: p,
        groupes: groupesDe(p)
          .map((g) => ({ ...g, exercices: cherche ? g.exercices.filter((e) => normaliser(`${e.titre} ${e.raisonSociale} ${(e.sujets ?? []).join(' ')}`).includes(cherche)) : g.exercices }))
          .filter((g) => g.exercices.length),
      }))
      .filter((l) => l.groupes.length),
  );

  function copier(ex: Exercice) {
    const copie: Exercice = { ...structuredClone(ex), id: nouvelIdentifiant(), titre: `${ex.titre} (copie)` };
    enseignant.enregistrer(copie);
    enseignant.onglet = 'exercices';
    enseignant.edition = copie.id;
  }

  function variante(ex: Exercice) {
    try {
      const { exercice: v, avertissements } = enseignant.creerVariante($state.snapshot(ex) as Exercice);
      enseignant.message = [
        ...avertissements,
        `Variante d'évaluation « ${v.titre} » créée dans vos exercices : relisez-la, puis distribuez-la.`,
        "Elle garde les opérations et les comptes de l'exercice public, montants multipliés par un même nombre : réservez-la à une épreuve surveillée et modifiez plusieurs opérations.",
      ].join(' ');
    } catch (e) {
      erreur = e instanceof Error ? e.message : String(e);
    }
  }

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

{#if erreur}<div class="alerte" role="alert">{erreur}</div>{/if}

{#if distribue}
  {#key distribue.id}<Distribuer ex={distribue} catalogue fermer={() => (distribue = null)} />{/key}
{/if}

<div class="outils">
  <div class="segments" role="group" aria-label="Année">
    {#each ANNEES as p (p)}<button aria-pressed={!cherche && enseignant.annee === p} onclick={() => { recherche = ''; enseignant.annee = p; }}>{LIBELLES_PARCOURS[p]}</button>{/each}
  </div>
  <input class="champ recherche" type="search" aria-label="Rechercher un exercice" placeholder="Rechercher dans toutes les années…" bind:value={recherche} />
</div>
{#if listes.length === 0}<p class="vide carte">Aucun exercice ne correspond à « {recherche} ».</p>{/if}

{#each listes as l (l.annee)}
  {#if cherche}<h2 class="filiere">{LIBELLES_PARCOURS[l.annee]}</h2>{/if}
  {#each l.groupes as g (g.cle)}
    <section class="carte" aria-label={g.titre}>
      <h3>{g.titre}</h3>
      <ul>
        {#each g.exercices as ex (ex.id)}
          <li>
            <div class="texte">
              <strong>{ex.titre}</strong>
              <span class="discret petit">{[dossiers.has(ex.id) ? `Dossier de ${ex.operations.length} pièces` : ex.operations.length ? `${ex.operations.length} opérations` : 'Fiche', ...(ex.sujets ?? [])].join(' · ')}</span>
              <div class="liens-dossier">
                <button class="btn-lien" onclick={() => apercu(ex)}>Aperçu</button>
                <BoutonLien exerciceId={ex.id} />
                {#if ex.operations.length}<button class="btn-lien" onclick={() => variante(ex)}>Variante d'évaluation</button>{/if}
              </div>
              {#if dossiers.has(ex.id)}
                <details>
                  <summary>Documents du dossier (PDF, ZIP)</summary>
                  <div class="documents">
                    <b>Pour les élèves</b>
                    <span>
                      <button class="btn btn-petit" disabled={enCours !== null} onclick={() => paquet(ex, 'eleves')}>{enCours === `${ex.id}:eleves` ? 'Création…' : 'Paquet élèves (ZIP)'}</button>
                      <button class="btn btn-petit" disabled={enCours !== null} onclick={() => pdf(ex, 'dossier')}>{enCours === `${ex.id}:dossier` ? 'Création…' : 'Dossier PDF'}</button>
                      <button class="btn btn-petit" onclick={() => fichier(ex, 'entrainement')}>Fichier entraînement</button>
                      <button class="btn btn-petit" onclick={() => fichier(ex, 'evaluation')}>Fichier évaluation formative</button>
                    </span>
                    <b>Pour l'enseignant</b>
                    <span>
                      <button class="btn btn-petit" disabled={enCours !== null} onclick={() => paquet(ex, 'enseignant')}>{enCours === `${ex.id}:enseignant` ? 'Création…' : 'Paquet complet (ZIP)'}</button>
                      <button class="btn btn-petit" disabled={enCours !== null} onclick={() => pdf(ex, 'corrige')}>{enCours === `${ex.id}:corrige` ? 'Création…' : 'Corrigé PDF'}</button>
                    </span>
                  </div>
                </details>
              {/if}
            </div>
            <div class="boutons">
              <button class="btn btn-principal" aria-label={`Distribuer ${ex.titre}`} onclick={() => { distribue = ex; window.scrollTo(0, 0); }}>Distribuer</button>
              <button class="btn" aria-label={`Copier pour modifier ${ex.titre}`} onclick={() => copier(ex)}>Copier pour modifier</button>
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
{/each}

<p class="discret petit aide">
  Paquet élèves : dossier PDF et fichier d'entraînement, à déposer tel quel pour la classe. Paquet complet : en plus, le
  corrigé PDF, le fichier d'évaluation et sa version enseignant, à garder pour vous. Fichier évaluation formative : aucun
  retour pendant la saisie, correction affichée quand l'élève termine ; les copies se corrigent dans « Copies ».
</p>

<style>
  .avis-public { background: var(--c-alerte-fond); border-left: 4px solid var(--c-avert-trait); padding: 10px 14px; margin-bottom: 14px; }
  .outils { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .recherche { width: min(340px, 100%); }
  h2.filiere { font-size: var(--t-17); margin: 18px 0 8px; }
  .carte { margin-bottom: 14px; }
  .carte h3 { margin: 0; padding: 12px 18px; font-size: var(--t-15); border-bottom: 1px solid var(--c-bordure-2); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: flex-start; justify-content: space-between; padding: 14px 18px; }
  li + li { border-top: 1px solid var(--c-bordure-3); }
  .texte { flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .boutons { display: flex; flex-wrap: wrap; gap: 8px; }
  .liens-dossier { display: flex; flex-wrap: wrap; gap: 2px 16px; margin-top: 4px; }
  summary { cursor: pointer; min-height: 28px; display: list-item; padding-top: 4px; font-size: var(--t-14); }
  .documents { display: grid; gap: 6px; padding: 8px 0 4px; font-size: var(--t-14); }
  .documents span { display: flex; flex-wrap: wrap; gap: 6px; }
  .petit { font-size: var(--t-13); }
  .aide { margin-top: 8px; max-width: 900px; }
  @media (max-width: 700px) { .texte { flex-basis: 100%; } }
</style>
