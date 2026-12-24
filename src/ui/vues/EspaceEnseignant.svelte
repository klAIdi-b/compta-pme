<script lang="ts">
  import { dialogue } from '../dialogue.svelte';
  import { enseignant, nouvelIdentifiant } from '../enseignant.svelte';
  import { etat } from '../etat.svelte';
  import { exercicesDemo } from '../../data/demos';
  import { plan } from '../../data/plan';
  import { controlerExercice, etiquetteNiveau, exerciceVierge, LIBELLES_MODE, type Exercice } from '../../engine/exercice';
  import { operationsNonReecrites } from '../../engine/variante';
  import {
    EXT_EXERCICE,
    ErreurFichier,
    exporterExercice,
    exporterExerciceEnseignant,
    exporterSauvegarde,
    EXT_SAUVEGARDE,
    fusionnerExercices,
    importerExercice,
    importerSauvegarde,
    relectureDeSauvegarde,
    nomFichier,
  } from '../../io/fichiers';
  import { choisirFichiers, telecharger } from '../fichiers-navigateur';
  import EditeurExercice from './EditeurExercice.svelte';
  import { dateHeure } from '../format';
  import SyntheseCopies from './SyntheseCopies.svelte';
  import DossiersEnseignant from './DossiersEnseignant.svelte';
  import Relecture from './Relecture.svelte';
  import ProgressionClasse from './ProgressionClasse.svelte';
  import BoutonLien from '../composants/BoutonLien.svelte';
  import Distribuer from '../composants/Distribuer.svelte';
  import Differe from '../composants/Differe.svelte';
  import Marque from '../composants/Marque.svelte';

  let code = $state('');
  let confirmation = $state('');
  let message = $state('');
  let nouveauCode = $state('');
  let modeleId = $state('');
  /** Import d'un énoncé (PDF, Word, texte), maquette validée le 29.11.2026. */
  let importOuvert = $state(false);

  function deverrouiller(e: SubmitEvent) {
    e.preventDefault();
    message = '';
    if (enseignant.code === null) {
      if (code.trim().length < 4) return (message = 'Le code doit comporter au moins 4 caractères.');
      if (code !== confirmation) return (message = 'Les deux codes ne sont pas identiques.');
      enseignant.code = code;
    } else if (code !== enseignant.code) {
      return (message = 'Code incorrect.');
    }
    code = confirmation = '';
    enseignant.deverrouille = true;
  }

  function fermer() {
    enseignant.deverrouille = false;
    enseignant.edition = null;
    enseignant.ouvert = false;
  }

  function nouveau() {
    const ex = exerciceVierge(nouvelIdentifiant(), new Date().getFullYear());
    enseignant.enregistrer(ex);
    enseignant.edition = ex.id;
  }

  function depuisExemple(modele: Exercice) {
    const ex: Exercice = { ...structuredClone(modele), id: nouvelIdentifiant(), titre: `${modele.titre} (copie)` };
    enseignant.enregistrer(ex);
    enseignant.edition = ex.id;
  }

  async function importer() {
    message = '';
    const [f] = await choisirFichiers(`${EXT_EXERCICE},.json`);
    if (!f) return;
    try {
      const ex = importerExercice(f.texte);
      enseignant.enregistrer(ex);
      message = `Exercice « ${ex.titre} » importé.`;
    } catch (e) {
      message = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  function sauvegarder() {
    const maintenant = new Date();
    const jour = maintenant.toISOString().slice(0, 10);
    telecharger(nomFichier(['compta-pme', 'sauvegarde', jour], EXT_SAUVEGARDE), exporterSauvegarde($state.snapshot(enseignant.exercices) as Exercice[], maintenant, $state.snapshot(enseignant.relecture)));
    enseignant.derniereSauvegarde = maintenant.toISOString();
    message = `Sauvegarde de ${enseignant.exercices.length} exercice(s) enregistrée dans vos téléchargements. Conservez ce fichier en lieu sûr.`;
  }

  async function restaurer() {
    message = '';
    const [f] = await choisirFichiers(`${EXT_SAUVEGARDE},${EXT_EXERCICE},.json`);
    if (!f) return;
    try {
      const r = fusionnerExercices($state.snapshot(enseignant.exercices) as Exercice[], importerSauvegarde(f.texte));
      enseignant.exercices = r.exercices;
      enseignant.relecture = { ...enseignant.relecture, ...relectureDeSauvegarde(f.texte) };
      message =
        `Restauration terminée : ${r.ajoutes} exercice(s) ajouté(s)` +
        (r.remplaces ? `, ${r.remplaces} remplacé(s) par la version de la sauvegarde.` : '.');
    } catch (e) {
      message = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  const texteSauvegarde = $derived(
    enseignant.derniereSauvegarde
      ? `Dernière sauvegarde : ${dateHeure(enseignant.derniereSauvegarde)}`
      : 'Aucune sauvegarde',
  );

  async function exporter(ex: Exercice, version: 'eleves' | 'enseignant') {
    message = '';
    if (version === 'eleves') {
      const { erreurs } = controlerExercice(ex, plan);
      if (erreurs.length) {
        message = `L'exercice « ${ex.titre || 'sans titre'} » contient des erreurs : ouvrez-le pour les corriger avant de le distribuer.`;
        return;
      }
      const restantes = operationsNonReecrites(ex);
      if (restantes.length) {
        const ok = await dialogue.demander({
          titre: 'Variante pas encore réécrite',
          texte: [
            `Les opérations ${restantes.join(', ')} ont encore le texte de l'exercice public : un élève qui le connaît retrouvera le corrigé.`,
            'Exporter quand même ?',
          ],
          confirmer: 'Exporter quand même',
        });
        if (!ok) return;
      }
      telecharger(nomFichier([ex.titre], EXT_EXERCICE), exporterExercice(ex));
    } else {
      telecharger(nomFichier([ex.titre, 'enseignant'], EXT_EXERCICE), exporterExerciceEnseignant(ex));
    }
  }

  /** Ouvre l'exercice comme un élève le voit ; « Fermer l'aperçu » ramène ici. */
  function apercu(ex: Exercice) {
    etat.ouvrirApercu($state.snapshot(ex) as Exercice);
    enseignant.ouvert = false;
  }

  async function supprimer(ex: Exercice) {
    const ok = await dialogue.demander({ titre: `Supprimer l'exercice « ${ex.titre || 'sans titre'} » ?`, texte: ['Il sera retiré de ce navigateur.'], confirmer: "Supprimer l'exercice", danger: true });
    if (ok) enseignant.supprimer(ex.id);
  }

  function changerCode(e: SubmitEvent) {
    e.preventDefault();
    if (nouveauCode.trim().length < 4) return (message = 'Le code doit comporter au moins 4 caractères.');
    enseignant.code = nouveauCode;
    nouveauCode = '';
    message = 'Le code a été modifié.';
  }
</script>

<div class="page">
  <header class="bandeau-haut">
    <button class="logo logo-bouton" title="Retour à la page d'accueil" onclick={() => { fermer(); etat.allerAccueil(); }}><Marque /></button>
    <span class="titre-espace"><span class="etiquette etiquette-verte">Espace enseignant</span></span>
    <button class="btn-lien fermer" onclick={() => (etat.guide = 'enseignant')}>Guide</button>
    <button class="btn-lien fermer" aria-label="Fermer l'espace enseignant" onclick={fermer}><span class="libelle-long">Fermer l'espace enseignant</span><span class="libelle-court" aria-hidden="true">Fermer</span></button>
  </header>

  {#if !enseignant.deverrouille}
    <main class="contenu etroit">
      <form class="carte" onsubmit={deverrouiller}>
        <h2>{enseignant.code === null ? "Définir le code d'accès" : "Code d'accès"}</h2>
        <div class="corps-carte">
          {#if enseignant.code === null}
            <p class="discret">
              Choisissez un code simple pour réserver cet espace à l'enseignant. Il n'offre pas de sécurité
              informatique : il évite seulement qu'un élève y entre par mégarde.
            </p>
          {/if}
          <label class="bloc" for="code">Code</label>
          <input id="code" class="champ" type="password" bind:value={code} autocomplete="off" />
          {#if enseignant.code === null}
            <label class="bloc" for="confirmation" style="margin-top:10px">Confirmer le code</label>
            <input id="confirmation" class="champ" type="password" bind:value={confirmation} autocomplete="off" />
          {/if}
          {#if message}<p class="alerte" role="alert">{message}</p>{/if}
          <div class="actions"><button class="btn btn-principal" type="submit">Entrer<span class="fleche" aria-hidden="true">→</span></button></div>
        </div>
      </form>
    </main>
  {:else if enseignant.edition && enseignant.trouver(enseignant.edition)}
    <main class="contenu">
      {#key enseignant.edition}<EditeurExercice id={enseignant.edition} />{/key}
    </main>
  {:else}
    <main class="contenu">
      <div class="titre">
        <h1>{enseignant.onglet === 'copies' ? 'Copies des élèves' : enseignant.onglet === 'classe' ? 'Ma classe' : enseignant.onglet === 'progression' ? 'Progression de la classe' : enseignant.onglet === 'dossiers' ? 'Dossiers de pièces comptables' : enseignant.onglet === 'simulateur' ? "Simulateur d'entreprise" : enseignant.onglet === 'parametres' ? 'Paramètres' : enseignant.onglet === 'relecture' ? 'Relecture du contenu' : 'Exercices'}</h1>
        <div class="segments" role="group" aria-label="Rubrique">
          <button aria-pressed={enseignant.onglet === 'exercices'} onclick={() => (enseignant.onglet = 'exercices')}>Exercices</button>
          <button aria-pressed={enseignant.onglet === 'dossiers'} onclick={() => (enseignant.onglet = 'dossiers')}>Dossiers</button>
          <button aria-pressed={enseignant.onglet === 'copies'} onclick={() => (enseignant.onglet = 'copies')}>Copies</button>
          <button aria-pressed={enseignant.onglet === 'classe'} onclick={() => (enseignant.onglet = 'classe')}>Ma classe</button>
          <button aria-pressed={enseignant.onglet === 'progression'} onclick={() => (enseignant.onglet = 'progression')}>Progression</button>
          <button aria-pressed={enseignant.onglet === 'simulateur'} onclick={() => (enseignant.onglet = 'simulateur')}>Simulateur</button>
          <button aria-pressed={enseignant.onglet === 'relecture'} onclick={() => (enseignant.onglet = 'relecture')}>Relecture</button>
          <button aria-pressed={enseignant.onglet === 'parametres'} onclick={() => (enseignant.onglet = 'parametres')}>Paramètres</button>
        </div>
      </div>
      {#if message}<p class="info" role="status">{message}</p>{/if}

      {#if enseignant.onglet === 'exercices' && importOuvert}
        <Differe charger={() => import('./ImportEnonce.svelte')} props={{ fermer: () => (importOuvert = false) }} />
      {/if}
      {#if enseignant.onglet === 'exercices' && enseignant.distribuer && enseignant.trouver(enseignant.distribuer)}
        <Distribuer ex={enseignant.trouver(enseignant.distribuer)!} fermer={() => (enseignant.distribuer = null)} />
      {/if}
      {#if enseignant.onglet === 'exercices'}
        <div class="barre">
          <button class="btn btn-principal" onclick={nouveau}>Nouvel exercice</button>
          <select class="champ modele" bind:value={modeleId} aria-label="Exercice de départ">
            <option value="">Partir d'un exemple…</option>
            {#each exercicesDemo as modele}
              <option value={modele.id}>{etiquetteNiveau(modele)} · {modele.titre}</option>
            {/each}
          </select>
          <button
            class="btn"
            disabled={!modeleId}
            onclick={() => {
              const m = exercicesDemo.find((x) => x.id === modeleId);
              if (m) depuisExemple(m);
            }}>Copier cet exemple</button
          >
          <button
            class="btn"
            disabled={!modeleId}
            onclick={() => {
              const m = exercicesDemo.find((x) => x.id === modeleId);
              if (m) apercu(m);
            }}>Aperçu</button
          >
          <button
            class="btn"
            disabled={!modeleId}
            onclick={() => {
              const m = exercicesDemo.find((x) => x.id === modeleId);
              if (m) {
                try {
                  const { exercice: v, avertissements } = enseignant.creerVariante($state.snapshot(m) as Exercice);
                  message =
                    [...avertissements, ''].join(' ') +
                    `Variante d'évaluation « ${v.titre} » créée dans vos exercices : relisez-la (situation, textes), puis exportez-la pour les élèves. ` +
                    "Attention : elle garde les opérations et les comptes de l'exercice public, et ses montants sont ceux de l'exercice multipliés par un même nombre. " +
                    'Un élève qui a fait ou ouvert l’exercice d’entraînement peut retrouver le corrigé : réservez-la à une épreuve surveillée et modifiez au moins quelques opérations.';
                } catch (e) {
                  message = e instanceof Error ? e.message : String(e);
                }
              }
            }}>Variante d'évaluation</button
          >
          {#if modeleId}<BoutonLien exerciceId={modeleId} classe="btn" />{/if}
          <button class="btn" onclick={importer}>Importer un exercice…</button>
          <button class="btn" onclick={() => { importOuvert = true; window.scrollTo(0, 0); }}>Importer un énoncé (PDF, Word, texte)…</button>
        </div>
        <div class="barre sauvegarde" role="group" aria-label="Sauvegarde">
          <button class="btn" onclick={sauvegarder} disabled={enseignant.exercices.length === 0}>Sauvegarder tous mes exercices</button>
          <button class="btn" onclick={restaurer}>Restaurer une sauvegarde…</button>
          <span class="discret petit" class:alerte-texte={enseignant.exercices.length > 0 && !enseignant.derniereSauvegarde}>
            {texteSauvegarde}. Vos exercices ne sont enregistrés que dans ce navigateur : sauvegardez-les régulièrement.
          </span>
        </div>
        <section class="carte">
          {#if enseignant.exercices.length === 0}
            <p class="vide">Aucun exercice pour l'instant. Créez-en un ou partez de l'exemple.</p>
          {:else}
            <table class="empile liste-exercices" style:--colonnes={2}>
              <thead>
                <tr>
                  <th>Titre</th>
                  <th style="width:120px">Niveau</th>
                  <th style="width:110px">Mode</th>
                  <th style="width:100px">Opérations</th>
                  <th style="width:100px">Corrigé</th>
                  <th style="width:340px"><span class="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {#each enseignant.exercices as ex, i (ex.id)}
                  {@const ctrl = controlerExercice(ex, plan)}
                  <tr class:zebre={i % 2 === 1}>
                    <td class="large">
                      <b>{ex.titre || 'Sans titre'}</b><br />
                      <span class="discret petit">{ex.raisonSociale}</span>
                      {#if ctrl.erreurs.length}<br /><span class="a-corriger">À compléter</span>{/if}
                    </td>
                    <td data-etiquette="Niveau">{etiquetteNiveau(ex)}</td>
                    <td data-etiquette="Mode">{LIBELLES_MODE[ex.mode]}</td>
                    <td class="num" data-etiquette="Opérations">{ex.operations.length}</td>
                    <td class="num" data-etiquette="Corrigé">{ex.corrige?.length ?? 0} / {ex.operations.length}</td>
                    <td class="actions pleine">
                      <button class="btn-lien" onclick={() => (enseignant.edition = ex.id)}>Modifier</button>
                      <button class="btn-lien" onclick={() => apercu(ex)}>Aperçu</button>
                      <button class="btn-lien" onclick={() => { enseignant.distribuer = ex.id; window.scrollTo(0, 0); }}>Distribuer</button>
                      <button class="btn-lien" onclick={() => exporter(ex, 'eleves')}>Exporter pour les élèves</button>
                      <button class="btn-lien" onclick={() => exporter(ex, 'enseignant')}>Version enseignant</button>
                      <button class="btn-lien" onclick={() => supprimer(ex)}>Supprimer</button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </section>
        <p class="discret petit aide">
          « Exporter pour les élèves » crée le fichier à distribuer : sans corrigé en évaluation, avec corrigé encodé en
          entraînement. « Version enseignant » contient le corrigé en clair : conservez-la pour corriger les copies.
        </p>
      {:else if enseignant.onglet === 'dossiers'}
        <DossiersEnseignant />
      {:else if enseignant.onglet === 'relecture'}
        <Relecture />
      {:else if enseignant.onglet === 'copies'}
        <SyntheseCopies />
      {:else if enseignant.onglet === 'classe'}
        <Differe charger={() => import('./MaClasse.svelte')} props={{}} />
      {:else if enseignant.onglet === 'progression'}
        <ProgressionClasse />
      {:else if enseignant.onglet === 'simulateur'}
        <Differe charger={() => import('./simulation/Simulateur.svelte')} props={{}} />
      {:else}
        <form class="carte etroit" onsubmit={changerCode}>
          <h2>Code d'accès</h2>
          <div class="corps-carte">
            <label class="bloc" for="nouveau-code">Nouveau code</label>
            <input id="nouveau-code" class="champ" type="password" bind:value={nouveauCode} autocomplete="off" />
            <div class="actions"><button class="btn" type="submit">Modifier le code</button></div>
          </div>
        </form>
      {/if}
    </main>
  {/if}
</div>

<style>
  .sauvegarde { align-items: center; flex-wrap: wrap; }
  .alerte-texte { color: var(--c-alerte-texte, var(--c-alerte-texte)); font-weight: bold; }
  .page { min-height: 100%; }
  .bandeau-haut { background: var(--c-fond); border-bottom: 1px solid var(--c-bordure-2); padding: 0 24px; min-height: 60px; display: flex; align-items: center; gap: 18px; }
  .logo { color: var(--c-texte); font-size: var(--t-15); display: flex; align-items: center; }
  .titre-espace { color: var(--c-texte-2); flex: 1; min-width: 0; }
  .fermer { color: var(--c-structure); }
  .libelle-court { display: none; }
  /* Téléphone : en-tête resserré, libellé court visible, nom accessible complet (aria-label). */
  @media (max-width: 600px) {
    .bandeau-haut { padding: 0 var(--e-3); gap: var(--e-3); }
    .titre-espace { font-size: var(--t-13); line-height: 1.2; overflow-wrap: anywhere; }
    .titre-espace .etiquette { font-size: var(--t-12); padding: 3px 8px; }
    /* Monogramme seul (étiquette « ta ») : la place va au nom de l'espace. */
    .logo :global(.nom-marque) { display: none; }
    .logo :global(.monogramme) { display: inline-block; }
    .libelle-long { display: none; }
    .libelle-court { display: inline; }
  }
  .contenu { max-width: 1200px; margin: 0 auto; padding: 24px 16px; }
  .etroit { max-width: 460px; }
  .actions { text-align: right; margin-top: 12px; display: flex; gap: 12px; justify-content: flex-end; flex-wrap: wrap; }
  td.actions { margin: 0; }
  @media (max-width: 700px) { .liste-exercices td.actions { display: flex; justify-content: flex-start; } }
  .barre { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; align-items: center; }
  .modele { width: 360px; max-width: 100%; }
  .petit { font-size: var(--t-12); }
  .aide { margin-top: 10px; }
  .a-corriger { font-size: var(--t-12); font-weight: bold; color: var(--c-alerte-texte); }
  .info { margin: 0 0 14px; }
  p.alerte { margin: 12px 0 0; }
</style>
