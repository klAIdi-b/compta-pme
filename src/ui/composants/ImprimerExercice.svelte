<!--
  Imprimer l'énoncé et le corrigé d'un exercice (phase V2, écran V2.5 de la maquette validée le 27.11.2026) : pour
  l'enseignant qui distribue ses énoncés sur papier. L'énoncé porte le code de l'exercice ; l'élève le tape dans
  « Énoncé sur papier », et sa copie se corrige ensuite dans l'onglet « Copies ».
  Les PDF sont créés dans le navigateur (jsPDF chargé à la demande), rien n'est envoyé en ligne. Depuis la liste des
  exercices (demande de l'enseignant du 02.12.2026), le corrigé n'est proposé qu'à l'enseignant (`avecCorrige`).
-->
<script lang="ts">
  import { estBilanSeul, estSansJournal, type Exercice } from '../../engine/exercice';
  import { codeExercice, type VarianteCode } from '../../engine/papier';
  import { plan } from '../../data/plan';
  import { nomFichier } from '../../io/fichiers';
  import { telechargerBlob } from '../fichiers-navigateur';
  import type { TableauComplement } from '../../pdf/dossier';

  /** `sansCode` : exercice hors du catalogue (fichier reçu), dont le code papier ne serait pas reconnu. */
  let { ex, complements, avecCorrige = true, sansCode = false }: { ex: Exercice; complements?: TableauComplement[]; avecCorrige?: boolean; sansCode?: boolean } = $props();

  /** « logiciel » : l'énoncé dit d'ouvrir l'exercice dans le logiciel ; sinon énoncé papier, avec son code. */
  // svelte-ignore state_referenced_locally
  let forme = $state<'fourni' | 'saisi' | 'logiciel'>(sansCode ? 'logiciel' : 'fourni');
  /** Énoncé d'évaluation (02.12.2026) : le code imprimé commence par « EVAL- ». */
  let evaluation = $state(false);
  let enCours = $state<'enonce' | 'word' | 'corrige' | null>(null);
  let erreur = $state('');
  /** Bilan seul (fiche sans opération) : pas de code papier ; le corrigé est celui de la fiche. */
  const bilanSeul = $derived(estBilanSeul(ex));
  /** Fiche sans journal (Facturation, Budget) : situation, consignes et données de base, sans code papier. */
  const sansJournal = $derived(!bilanSeul && estSansJournal(ex));
  /** Exercice en cours de création (éditeur) : rien à imprimer tant qu'il n'a pas d'opération. */
  const vide = $derived(ex.operations.length === 0 && !bilanSeul && !sansJournal);
  const aCorrige = $derived((ex.corrige?.length ?? 0) > 0 || bilanSeul);

  async function imprimer(quoi: 'enonce' | 'word' | 'corrige') {
    erreur = '';
    enCours = quoi;
    const papier = forme === 'logiciel' || bilanSeul || sansJournal ? undefined : (forme as VarianteCode);
    try {
      if (quoi === 'word') {
        // Énoncé modifiable (demande de l'enseignant du 02.12.2026) : même contenu que le PDF.
        const w = await import('../../pdf/dossier-word');
        const { TYPE_DOCX } = await import('../../pdf/word');
        const nom = nomFichier([ex.raisonSociale, 'enonce'], '.docx');
        telechargerBlob(nom, new Blob([w.genererWordDossier(ex, plan, nom, papier, evaluation && forme !== 'logiciel')], { type: TYPE_DOCX }));
        return;
      }
      const m = await import('../../pdf/dossier');
      if (quoi === 'enonce') {
        const nom = nomFichier([ex.raisonSociale, 'enonce'], '.pdf');
        telechargerBlob(nom, await m.genererPdfDossier(ex, plan, nom, papier, evaluation && forme !== 'logiciel'));
      } else {
        const nom = nomFichier([ex.raisonSociale, 'corrige'], '.pdf');
        telechargerBlob(nom, await m.genererPdfCorrige(ex, plan, nom, complements));
      }
    } catch (e) {
      erreur = `${quoi === 'word' ? 'Le document Word' : 'Le PDF'} n'a pas pu être créé : ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      enCours = null;
    }
  }
</script>

<div class="imprimer">
  {#if bilanSeul}
    <p class="discret petit">Exercice de bilan seul : l'énoncé donne les éléments d'inventaire et un bilan vide à compléter, sans code d'énoncé papier.</p>
  {:else if sansJournal}
    <p class="discret petit">Exercice sans journal : l'énoncé donne la situation, les consignes{ex.parametres.facturation?.module ? ', les données de base et les documents à établir' : ''} ; le travail se fait dans le logiciel.</p>
  {:else if sansCode}
    <p class="discret petit">Exercice reçu par fichier : l'énoncé imprimé dit de l'ouvrir dans le logiciel, sans code d'énoncé papier.</p>
  {:else}
  <fieldset>
    <legend>Énoncé à imprimer</legend>
    <label><input type="radio" bind:group={forme} value="fourni" /> Papier, bilan d'ouverture fourni par le logiciel · code <b class="num">{codeExercice(ex, 'fourni', evaluation)}</b></label>
    <label><input type="radio" bind:group={forme} value="saisi" /> Papier, bilan d'ouverture à saisir par l'élève · code <b class="num">{codeExercice(ex, 'saisi', evaluation)}</b></label>
    <label><input type="radio" bind:group={forme} value="logiciel" /> Exercice à ouvrir dans le logiciel (pas de code)</label>
  </fieldset>
  {#if avecCorrige && forme !== 'logiciel'}
    <!-- Maquette enonce-papier-evaluation.html, validée le 02.12.2026 : seulement côté enseignant. -->
    <label class="case-evaluation">
      <input type="checkbox" bind:checked={evaluation} />
      <span><b>Énoncé d'évaluation</b><br />Le code commence par EVAL- : le dossier de l'élève devient une évaluation (sorties de la page notées, théorie et autres dossiers fermés jusqu'à la fin).</span>
    </label>
  {/if}
  {/if}
  <div class="boutons">
    <button type="button" class="btn btn-principal" disabled={enCours !== null || vide} onclick={() => imprimer('enonce')}>{enCours === 'enonce' ? 'Création…' : "Imprimer l'énoncé (PDF)"}</button>
    <button type="button" class="btn" disabled={enCours !== null || vide} onclick={() => imprimer('word')}>{enCours === 'word' ? 'Création…' : "Énoncé modifiable (Word)"}</button>
    {#if avecCorrige && !sansJournal}<button type="button" class="btn" disabled={enCours !== null || !aCorrige} onclick={() => imprimer('corrige')}>{enCours === 'corrige' ? 'Création…' : 'Imprimer le corrigé (PDF)'}</button>{/if}
  </div>
  {#if vide}<p class="discret petit">Ajoutez d'abord des opérations à l'énoncé.</p>
  {:else if avecCorrige && sansJournal}<p class="discret petit">Le corrigé de cet exercice se consulte dans le logiciel.</p>
  {:else if avecCorrige && !aCorrige}<p class="discret petit">Le corrigé n'est pas encore saisi.</p>{/if}
  {#if erreur}<div class="alerte" role="alert">{erreur}</div>{/if}
</div>

<style>
  .imprimer { display: flex; flex-direction: column; gap: var(--e-3); }
  .case-evaluation { display: flex; flex-wrap: nowrap; align-items: flex-start; gap: var(--e-2); padding: var(--e-3); border: 1px solid var(--c-bordure); border-radius: var(--r-2); font-size: var(--t-14); }
  .case-evaluation input { margin-top: 3px; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--e-2); }
  legend { font-weight: var(--graisse-fort); margin-bottom: var(--e-2); }
  label { display: flex; gap: var(--e-2); align-items: baseline; flex-wrap: wrap; }
  input[type='radio'] { width: 20px; height: 20px; flex: none; align-self: center; }
  .boutons { display: flex; gap: var(--e-2); flex-wrap: wrap; }
  .petit { font-size: var(--t-13); margin: 0; }
</style>
