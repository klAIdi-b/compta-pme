<script lang="ts">
  import { dialogue } from '../dialogue.svelte';
  import { enseignant, nouvelIdentifiant } from '../enseignant.svelte';
  import { etat } from '../etat.svelte';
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
  import { choisirFichiers, choisirFichiersBruts, telecharger } from '../fichiers-navigateur';
  import { FORMATS_ACCEPTES } from '../../io/lire-document';
  import EditeurExercice from './EditeurExercice.svelte';
  import { dateHeure } from '../format';
  import SyntheseCopies from './SyntheseCopies.svelte';
  import DossiersEnseignant from './DossiersEnseignant.svelte';
  import Relecture from './Relecture.svelte';
  import ProgressionClasse from './ProgressionClasse.svelte';
  import Distribuer from '../composants/Distribuer.svelte';
  import Differe from '../composants/Differe.svelte';
  import Marque from '../composants/Marque.svelte';

  let code = $state('');
  let confirmation = $state('');
  let nouveauCode = $state('');
  /** Import d'un énoncé (PDF, Word, texte), maquette validée le 29.11.2026. */
  let importOuvert = $state(false);
  /** Document choisi avec « Choisir un fichier », donné à l'écran d'import. */
  let depart = $state<{ nom: string; octets: Uint8Array } | undefined>(undefined);

  // ---- Rubriques : trois dans l'ordre du travail, le reste sous « Plus » (maquette validée le 24.12.2026) ----
  type Onglet = typeof enseignant.onglet;
  const PRINCIPAUX: [Onglet, string][] = [['exercices', 'Exercices'], ['copies', 'Copies'], ['classe', 'Ma classe']];
  const PLUS: [Onglet, string, string][] = [
    ['progression', 'Progression', "Notions d'Apprendre réussies par la classe"],
    ['simulateur', 'Simulateur', "Parties du jeu d'entreprise"],
    ['relecture', 'Relecture', 'Relire et commenter le contenu fourni'],
    ['parametres', 'Paramètres', "Code d'accès"],
  ];
  const TITRES: Record<Onglet, string> = {
    exercices: 'Exercices',
    dossiers: 'Exercices prêts',
    copies: 'Copies des élèves',
    classe: 'Ma classe',
    progression: 'Progression de la classe',
    simulateur: "Simulateur d'entreprise",
    relecture: 'Relecture du contenu',
    parametres: 'Paramètres',
  };
  let plusOuvert = $state(false);
  let boutonPlus = $state<HTMLButtonElement>();
  let menuPlus = $state<HTMLElement>();
  const dansPlus = $derived(PLUS.find(([o]) => o === enseignant.onglet)?.[1]);
  function aller(o: Onglet) {
    enseignant.onglet = o;
    enseignant.message = '';
    plusOuvert = false;
  }
  function choisirPlus(o: Onglet) {
    aller(o);
    boutonPlus?.focus();
  }

  function deverrouiller(e: SubmitEvent) {
    e.preventDefault();
    enseignant.message = '';
    if (enseignant.code === null) {
      if (code.trim().length < 4) return (enseignant.message = 'Le code doit comporter au moins 4 caractères.');
      if (code !== confirmation) return (enseignant.message = 'Les deux codes ne sont pas identiques.');
      enseignant.code = code;
    } else if (code !== enseignant.code) {
      return (enseignant.message = 'Code incorrect.');
    }
    code = confirmation = '';
    enseignant.deverrouille = true;
  }

  function fermer() {
    enseignant.message = '';
    enseignant.deverrouille = false;
    enseignant.edition = null;
    enseignant.ouvert = false;
  }

  function nouveau() {
    const ex = exerciceVierge(nouvelIdentifiant(), new Date().getFullYear());
    enseignant.enregistrer(ex);
    enseignant.edition = ex.id;
  }

  /**
   * Un seul bouton pour importer : exercice TaCompta (.json), sauvegarde, ou énoncé PDF, Word, texte, reconnu d'après le
   * contenu du fichier.
   */
  async function importer() {
    enseignant.message = '';
    const [f] = await choisirFichiersBruts(`${EXT_EXERCICE},.json,${FORMATS_ACCEPTES}`);
    if (!f) return;
    if (!f.nom.toLowerCase().endsWith('.json')) {
      depart = f;
      importOuvert = true;
      return;
    }
    const texte = new TextDecoder().decode(f.octets);
    if (/"format"\s*:\s*"compta-pme\/sauvegarde-enseignant"/.test(texte)) return restaurerTexte(texte);
    try {
      const ex = importerExercice(texte);
      enseignant.enregistrer(ex);
      enseignant.message = `Exercice « ${ex.titre} » importé.`;
    } catch (e) {
      enseignant.message = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  function sauvegarder() {
    const maintenant = new Date();
    const jour = maintenant.toISOString().slice(0, 10);
    telecharger(nomFichier(['compta-pme', 'sauvegarde', jour], EXT_SAUVEGARDE), exporterSauvegarde($state.snapshot(enseignant.exercices) as Exercice[], maintenant, $state.snapshot(enseignant.relecture)));
    enseignant.derniereSauvegarde = maintenant.toISOString();
    enseignant.message = `Sauvegarde de ${enseignant.exercices.length} exercice(s) enregistrée dans vos téléchargements. Conservez ce fichier en lieu sûr.`;
  }

  async function restaurer() {
    enseignant.message = '';
    const [f] = await choisirFichiers(`${EXT_SAUVEGARDE},${EXT_EXERCICE},.json`);
    if (f) restaurerTexte(f.texte);
  }

  function restaurerTexte(texte: string) {
    try {
      const r = fusionnerExercices($state.snapshot(enseignant.exercices) as Exercice[], importerSauvegarde(texte));
      enseignant.exercices = r.exercices;
      enseignant.relecture = { ...enseignant.relecture, ...relectureDeSauvegarde(texte) };
      enseignant.message =
        `Restauration terminée : ${r.ajoutes} exercice(s) ajouté(s)` +
        (r.remplaces ? `, ${r.remplaces} remplacé(s) par la version de la sauvegarde.` : '.');
    } catch (e) {
      enseignant.message = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  const texteSauvegarde = $derived(
    enseignant.derniereSauvegarde
      ? `Dernière sauvegarde : ${dateHeure(enseignant.derniereSauvegarde)}`
      : 'Aucune sauvegarde',
  );

  async function exporter(ex: Exercice, version: 'eleves' | 'enseignant') {
    enseignant.message = '';
    if (version === 'eleves') {
      const { erreurs } = controlerExercice(ex, plan);
      if (erreurs.length) {
        enseignant.message = `L'exercice « ${ex.titre || 'sans titre'} » contient des erreurs : ouvrez-le pour les corriger avant de le distribuer.`;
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
    if (nouveauCode.trim().length < 4) return (enseignant.message = 'Le code doit comporter au moins 4 caractères.');
    enseignant.code = nouveauCode;
    nouveauCode = '';
    enseignant.message = 'Le code a été modifié.';
  }
</script>

<svelte:window
  onkeydown={(e) => { if (e.key === 'Escape' && plusOuvert) { plusOuvert = false; boutonPlus?.focus(); } }}
  onclick={(e) => { if (plusOuvert && !menuPlus?.contains(e.target as Node)) plusOuvert = false; }}
/>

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
          {#if enseignant.message}<p class="alerte" role="alert">{enseignant.message}</p>{/if}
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
        <h1>{TITRES[enseignant.onglet]}</h1>
        <div class="rubriques">
          <div class="segments" role="group" aria-label="Rubrique">
            {#each PRINCIPAUX as [o, nom] (o)}
              <button aria-pressed={enseignant.onglet === o || (o === 'exercices' && enseignant.onglet === 'dossiers')} onclick={() => aller(o)}>{nom}</button>
            {/each}
          </div>
          <div class="plus" bind:this={menuPlus}>
            <button class="btn" class:actif={!!dansPlus} bind:this={boutonPlus} aria-expanded={plusOuvert} aria-controls="menu-plus" onclick={() => (plusOuvert = !plusOuvert)}>
              {dansPlus ? `Plus · ${dansPlus}` : 'Plus'}
            </button>
            <div id="menu-plus" class="menu-plus" hidden={!plusOuvert}>
              {#each PLUS as [o, nom, aide] (o)}
                <button aria-label={nom} aria-describedby={`plus-${o}`} aria-current={enseignant.onglet === o ? 'page' : undefined} onclick={() => choisirPlus(o)}>{nom}<small id={`plus-${o}`}>{aide}</small></button>
              {/each}
            </div>
          </div>
        </div>
      </div>
      {#if enseignant.message}<p class="info" role="status">{enseignant.message}</p>{/if}

      {#if enseignant.onglet === 'exercices' && importOuvert}
        <Differe charger={() => import('./ImportEnonce.svelte')} props={{ depart, fermer: () => { importOuvert = false; depart = undefined; } }} />
      {/if}
      {#if enseignant.onglet === 'exercices' && enseignant.distribuer && enseignant.trouver(enseignant.distribuer)}
        <Distribuer ex={enseignant.trouver(enseignant.distribuer)!} fermer={() => (enseignant.distribuer = null)} />
      {/if}
      {#if enseignant.onglet === 'exercices'}
        <div class="departs">
          <section class="carte">
            <h2>Choisir un exercice prêt</h2>
            <p class="discret">Exercices du logiciel et dossiers de pièces, avec leur corrigé.</p>
            <button class="btn btn-principal" onclick={() => aller('dossiers')}>Parcourir<span class="fleche" aria-hidden="true">→</span></button>
          </section>
          <section class="carte">
            <h2>Créer un exercice</h2>
            <p class="discret">Une page vide, à remplir dans l'éditeur.</p>
            <button class="btn" onclick={nouveau}>Nouvel exercice</button>
          </section>
          <section class="carte">
            <h2>Importer</h2>
            <p class="discret">Un exercice TaCompta, ou un énoncé PDF, Word ou texte.</p>
            <div class="boutons">
              <button class="btn" onclick={importer}>Choisir un fichier</button>
              <button class="btn-lien" onclick={() => { depart = undefined; importOuvert = true; window.scrollTo(0, 0); }}>Importer un énoncé par copier-coller</button>
            </div>
          </section>
        </div>
        <section class="carte" aria-labelledby="titre-mes-exercices">
          <div class="tete-liste">
            <h2 id="titre-mes-exercices">Mes exercices</h2>
            <div class="boutons" role="group" aria-label="Sauvegarde">
              {#if enseignant.exercices.length}<button class="btn-lien" onclick={sauvegarder}>Sauvegarder tous mes exercices</button>{/if}
              <button class="btn-lien" onclick={restaurer}>Restaurer une sauvegarde…</button>
            </div>
            {#if enseignant.exercices.length}
              <p class="petit" class:discret={!!enseignant.derniereSauvegarde} class:alerte-texte={!enseignant.derniereSauvegarde}>
                {texteSauvegarde}. Vos exercices ne sont enregistrés que dans ce navigateur : sauvegardez-les régulièrement.
              </p>
            {/if}
          </div>
          {#if enseignant.exercices.length === 0}
            <p class="vide">Aucun exercice pour l'instant. Partez d'un exercice prêt, créez-en un ou importez un fichier.</p>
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
                      <button class="btn btn-petit btn-principal" onclick={() => { enseignant.distribuer = ex.id; window.scrollTo(0, 0); }}>Distribuer</button>
                      <button class="btn btn-petit" onclick={() => (enseignant.edition = ex.id)}>Modifier</button>
                      <button class="btn-lien" onclick={() => apercu(ex)}>Aperçu</button>
                      <details>
                        <summary>Autres actions<span class="sr-only"> pour {ex.titre || 'Sans titre'}</span></summary>
                        <div class="boutons">
                          <button class="btn-lien" onclick={() => exporter(ex, 'eleves')}>Exporter pour les élèves</button>
                          <button class="btn-lien" onclick={() => exporter(ex, 'enseignant')}>Version enseignant</button>
                          <button class="btn-lien" onclick={() => supprimer(ex)}>Supprimer</button>
                        </div>
                      </details>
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
        <p class="retour"><button class="btn-lien" onclick={() => aller('exercices')}><span aria-hidden="true">←</span> Mes exercices</button></p>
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
  .rubriques { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; }
  .plus { position: relative; }
  .plus .actif { background: var(--c-action); color: var(--c-sur-action); }
  .menu-plus { position: absolute; right: 0; top: calc(100% + 8px); z-index: 20; width: min(320px, calc(100vw - 32px)); background: var(--c-fond); border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-4); box-shadow: var(--ombre-haute); padding: 8px; }
  .menu-plus button { display: block; width: 100%; font: inherit; font-weight: 600; color: var(--c-texte); text-align: left; background: none; border: 0; border-radius: var(--r-1); padding: 8px 12px; min-height: 44px; cursor: pointer; }
  .menu-plus button:hover, .menu-plus button[aria-current] { background: var(--c-fond-2); }
  .menu-plus small { display: block; font-weight: 400; font-size: var(--t-13); color: var(--c-texte-2); }
  .departs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-bottom: 16px; }
  .departs .carte { padding: 18px 20px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .departs h2 { padding: 0; border: 0; margin: 0; }
  .departs p { margin: 0 0 8px; flex: 1; }
  .boutons { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; }
  .tete-liste { display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--c-bordure-3); }
  .tete-liste h2 { padding: 0; border: 0; margin: 0; }
  .tete-liste p { margin: 0; flex-basis: 100%; }
  .retour { margin: 0 0 12px; }
  summary { cursor: pointer; min-height: 28px; font-size: var(--t-14); }
  .liste-exercices details .boutons { justify-content: flex-end; }
  @media (max-width: 860px) { .departs { grid-template-columns: minmax(0, 1fr); } .menu-plus { right: auto; left: 0; } }
  .alerte-texte { color: var(--c-alerte-texte); font-weight: bold; }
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
  @media (max-width: 700px) { .liste-exercices td.actions { display: flex; justify-content: flex-start; } .liste-exercices details .boutons { justify-content: flex-start; } }
  .petit { font-size: var(--t-12); }
  .aide { margin-top: 10px; }
  .a-corriger { font-size: var(--t-12); font-weight: bold; color: var(--c-alerte-texte); }
  .info { margin: 0 0 14px; }
  p.alerte { margin: 12px 0 0; }
</style>
