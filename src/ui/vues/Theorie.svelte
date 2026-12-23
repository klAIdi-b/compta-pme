<!-- Théorie : sommaire des chapitres du niveau de l'exercice, puis lecture d'un chapitre. Ouverte depuis l'onglet du
     bandeau (`libre`), elle n'a pas d'exercice : l'élève choisit l'année, et les comptes viennent du plan du cours. -->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { CHAPITRES, CHAPITRES_PLUS_LOIN, chapitresDuNiveau, parcoursChapitre, THEORIE_VALIDEE } from '../../data/theorie';
  import { etiquetteNiveau, LIBELLES_PARCOURS, type Exercice, type Parcours } from '../../engine/exercice';
  import ChapitreTheorie from '../composants/ChapitreTheorie.svelte';
  import { plan } from '../../data/plan';
  import { LIBELLES_ANNEE } from '../../engine/exercice';
  import type { Niveau } from '../../engine/plan';
  import { exercicesDemo } from '../../data/demos';
  import { exercicesDuChapitre, LIBELLES_ETAT_CHAPITRE, mentionFiche, programmeDe } from '../../data/programme';
  import { lireProgression } from '../../io/apprendre';
  import { peutOuvrirAccueil } from '../modes';

  let { libre = false }: { libre?: boolean } = $props();
  const NIVEAUX: Niveau[] = ['CFC1', 'CFC2', 'MP'];
  /** Année choisie quand la théorie est ouverte sans exercice (la maturité si l'élève a choisi cette formation). */
  /** Arrivée par un lien vers un chapitre : l'année est au moins celle de ce chapitre. */
  function anneeDeDepart(): Niveau {
    const defaut: Niveau = etat.prefs.filiere === 'MP' ? 'MP' : 'CFC1';
    const cible = CHAPITRES.find((c) => c.id === etat.chapitreCible)?.niveau ?? defaut;
    return NIVEAUX.indexOf(cible) > NIVEAUX.indexOf(defaut) ? cible : defaut;
  }
  let niveauLibre = $state<Niveau>(anneeDeDepart());
  const niveau = $derived(libre ? niveauLibre : etat.exercice.niveau);

  const chapitres = $derived(chapitresDuNiveau(niveau));
  /** Sommaire rangé par parcours ORFO 23 (maquette `parcours-orfo23.html`, validée le 29.11.2026). */
  const ORDRE_PARCOURS: Parcours[] = ['cfc1', 'cfc2', 'finances', 'mp'];
  const groupesSommaire = $derived(
    ORDRE_PARCOURS.map((p) => ({ parcours: p, chapitres: chapitres.filter((c) => parcoursChapitre(c) === p) })).filter((g) => g.chapitres.length),
  );
  /** État des notions d'Apprendre par chapitre (déplacé de l'accueil le 23.12.2026) ; seule la maîtrise prouvée compte. */
  // svelte-ignore state_referenced_locally
  const progression = libre ? lireProgression() : {};
  const etats = $derived(new Map(ORDRE_PARCOURS.flatMap((p) => programmeDe(p, [], progression).chapitres.map((c) => [`${p}|${c.id}`, c.etat] as const))));
  const intitules = $derived(new Map((libre ? plan : etat.dossier.plan).map((c) => [c.numero, c.intitule])));
  let choisi = $state<string | null>(etat.chapitreCible);
  etat.chapitreCible = null;
  const chapitre = $derived(chapitres.find((c) => c.id === choisi) ?? null);
  const rang = $derived(chapitre ? chapitres.indexOf(chapitre) : -1);
  /**
   * Exercices en complément de « Pour s'exercer » (comparaison avec lacompta.ch, 02.12.2026) : ceux qui travaillent le
   * plus le chapitre, de l'année du lecteur, sans répéter les exercices déjà choisis ; quatre au plus. Seulement quand
   * l'élève peut quitter ce qu'il fait pour la liste : pas pendant une évaluation, un aperçu ou un corrigé.
   */
  const dejaProposes = $derived(
    new Set(chapitre ? chapitre.sections.flatMap((sec) => sec.blocs).flatMap((b) => (b.type === 'liens' ? (b.exercices ?? []) : [])) : []),
  );
  const peutSExercer = $derived(libre || (peutOuvrirAccueil(etat.genre) && etat.exercice.mode === 'entrainement'));
  const aFaire = $derived(chapitre && peutSExercer ? exercicesDuChapitre(chapitre, exercicesDemo, { niveauLecteur: niveau, exclure: dejaProposes }) : []);
  function sExercer(ex: Exercice) {
    etat.exerciceCible = ex.id;
    etat.ouvrirRubrique('exercices');
  }

  function ouvrir(id: string | null) {
    choisi = id;
    document.querySelector('main')?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }
</script>

<div class="titre">
  <h1>Théorie</h1>
  <span class="sous">Rappels de cours{libre ? '' : ` · ${etiquetteNiveau(etat.exercice)}`}</span>
</div>

{#if libre}
  <div class="choix-annee">
    <span class="discret" id="libelle-annee">Votre année</span>
    <div class="segments" role="group" aria-labelledby="libelle-annee">
      {#each NIVEAUX as n (n)}
        <button type="button" aria-pressed={niveauLibre === n} onclick={() => { niveauLibre = n; choisi = null; }}>{n === 'CFC2' ? '2ème CFC et option Finances' : LIBELLES_ANNEE[n]}</button>
      {/each}
    </div>
    <span class="discret petit">Chaque année reprend les chapitres des précédentes.</span>
  </div>
{/if}

{#if !THEORIE_VALIDEE}
  <p class="discret petit avis">Contenu proposé, en cours de relecture par l'enseignant.</p>
{/if}

{#if !chapitre}
  <section class="carte">
    <h2>Sommaire</h2>
    {#each groupesSommaire as g (g.parcours)}
      <h3 class="parcours">{LIBELLES_PARCOURS[g.parcours]}</h3>
      <ol class="sommaire">
        {#each g.chapitres as c}
          <li>
            <button class="lien-chapitre" onclick={() => ouvrir(c.id)}>{c.titre}</button>{#if c.aRelire} <span class="a-relire">À relire</span>{/if}{#if CHAPITRES_PLUS_LOIN.has(c.id)} <span class="plus-loin">Pour aller plus loin</span>{/if}
            {#if (etats.get(`${g.parcours}|${c.id}`) ?? 'pasCommence') !== 'pasCommence'}<span class="etat-notions">Notions : {LIBELLES_ETAT_CHAPITRE[etats.get(`${g.parcours}|${c.id}`)!].toLowerCase()}</span>{/if}
            <span class="discret">{c.resume}</span>
          </li>
        {/each}
      </ol>
    {/each}
  </section>
{:else}
  <nav class="fil" aria-label="Chapitres">
    <button class="btn-lien" onclick={() => ouvrir(null)}>Sommaire</button>
    <span class="discret">Chapitre {rang + 1} sur {chapitres.length}</span>
  </nav>

  <article class="carte chapitre">
    <h2>{chapitre.titre}{#if chapitre.aRelire} <span class="a-relire">À relire</span>{/if}</h2>
    <div class="corps-carte">
      <p class="resume">{chapitre.resume}</p>
      {#if chapitre.objectifs?.length}
        <div class="objectifs">
          <p><b>À la fin de ce chapitre, vous savez :</b></p>
          <ul>{#each chapitre.objectifs as o}<li>{o}</li>{/each}</ul>
        </div>
        <nav class="plan" aria-label="Plan du chapitre">
          <ol>{#each chapitre.sections as sec}<li>{sec.titre}</li>{/each}</ol>
        </nav>
      {/if}
      <ChapitreTheorie {chapitre} {intitules} />
      {#if chapitre.bases?.length}
        <h3>Bases légales</h3>
        <ul class="bases">{#each chapitre.bases as base}<li>{base}</li>{/each}</ul>
      {/if}
      {#if aFaire.length}
        <section class="s-exercer" aria-labelledby="titre-s-exercer">
          <h3 id="titre-s-exercer">{dejaProposes.size ? "D'autres exercices sur ce chapitre" : "S'exercer sur ce chapitre"}</h3>
          <ul>
            {#each aFaire as a (a.exercice.id)}
              <li>
                <button type="button" class="lien-chapitre" onclick={() => sExercer(a.exercice)}>{a.exercice.titre}</button>
                <span class="discret petit">{a.operations === null ? mentionFiche(chapitre.id) : `${a.operations} opération${a.operations > 1 ? 's' : ''} sur ce chapitre`}{a.exercice.plusLoin ? ' · Pour aller plus loin' : ''}</span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
  </article>

  <div class="suivants">
    {#if rang > 0}
      <button class="btn" onclick={() => ouvrir(chapitres[rang - 1]!.id)}>Chapitre précédent : {chapitres[rang - 1]!.titre}</button>
    {/if}
    {#if rang < chapitres.length - 1}
      <button class="btn" onclick={() => ouvrir(chapitres[rang + 1]!.id)}>Chapitre suivant : {chapitres[rang + 1]!.titre}</button>
    {/if}
  </div>
{/if}

<style>
  .etat-notions { font-size: var(--t-13); font-weight: 600; color: var(--c-succes); }
  .a-relire { display: inline-block; font-size: var(--t-12); font-weight: var(--graisse-fort); color: var(--c-avert); background: var(--c-avert-fond); border: 1px solid var(--c-avert-trait); border-radius: var(--r-1); padding: 0 8px; vertical-align: middle; }
  .objectifs { margin: 0 0 12px; }
  .objectifs p { margin: 0 0 4px; }
  .objectifs ul { margin: 0; padding-left: 20px; }
  .plan { background: var(--c-fond-tete); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); padding: var(--e-3) var(--e-4); margin-bottom: 12px; max-width: 80ch; }
  .plan ol { margin: 0; padding-left: 22px; columns: 2; column-gap: var(--e-6); font-size: var(--t-14); }
  @media (max-width: 700px) { .plan ol { columns: 1; } }
  .choix-annee { display: flex; align-items: center; gap: var(--e-3); flex-wrap: wrap; margin-bottom: var(--e-4); }
  .petit { font-size: var(--t-13); }
  .avis { margin: -6px 0 12px; }
  .petit { font-size: var(--t-12); }
  .sommaire { margin: 0; padding: 10px 14px 14px 36px; }
  .sommaire li { padding: 6px 0; }
  .sommaire li span { display: block; font-size: var(--t-13); }
  h3.parcours { font-size: var(--t-14); color: var(--c-structure); margin: var(--e-3) 14px 0; }
  .sommaire li span.plus-loin, .plus-loin { display: inline-block; font-size: var(--t-12); font-weight: var(--graisse-fort); color: var(--c-structure); background: var(--c-bleu-doux); border: 1px solid var(--c-selection); border-radius: var(--r-1); padding: 0 8px; vertical-align: middle; }
  .lien-chapitre {
    border: none; background: none; padding: 0; font: inherit; font-weight: bold; color: var(--c-structure);
    cursor: pointer; text-align: left;
  }
  .lien-chapitre:hover { text-decoration: underline; }
  .fil { display: flex; gap: 16px; align-items: center; margin-bottom: 10px; }
  .chapitre p, .chapitre li { max-width: 80ch; line-height: 1.5; }
  .resume { font-style: italic; color: var(--c-texte-2); margin-top: 0; }
  .bases { font-size: var(--t-13); }
  .s-exercer { margin-top: var(--e-5); padding: var(--e-3) var(--e-4); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); background: var(--c-fond-tete); max-width: 80ch; }
  .s-exercer h3 { margin: 0 0 var(--e-2); }
  .s-exercer ul { margin: 0; padding-left: var(--e-5); display: grid; gap: var(--e-2); }
  .s-exercer li span { display: block; }
  .s-exercer .lien-chapitre { min-height: var(--h-cible); }
  .suivants { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
</style>
