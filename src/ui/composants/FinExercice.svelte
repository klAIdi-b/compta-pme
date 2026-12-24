<!--
  Fin d'un exercice (audit de l'écran d'exercice, 24.12.2026) : dit que c'est terminé et propose la suite. En évaluation
  notée, seulement l'export de la copie : ni résultat, ni autre exercice.
-->
<script lang="ts">
  import { etat } from '../etat.svelte';
  import { avancementSession, avecCorrection, exerciceFini } from '../avancement';
  import { exerciceSuivant } from '../liste-exercices';
  import { exporterMaCopie } from '../export-copie.svelte';

  const s = $derived(etat.session!);
  const entrainement = $derived(s.exercice.mode === 'entrainement');
  const travail = $derived(etat.genre === 'travail');
  const a = $derived(avancementSession(s));
  const bilan = $derived.by(() => {
    if (!a) return s.exercice.parametres.facturation ? 'Tous vos documents sont justes.' : s.exercice.parametres.budget ? 'Votre budget et sa comparaison sont justes.' : 'Votre fiche est juste.';
    if (!avecCorrection(s)) return `Les ${a.total} opérations sont saisies.`;
    const sans = a.justes - a.avecSolution;
    return `${a.justes} opération${a.justes > 1 ? 's' : ''} juste${a.justes > 1 ? 's' : ''} sur ${a.total}${a.avecSolution ? `, dont ${sans} trouvée${sans > 1 ? 's' : ''} sans la solution` : ''}.`;
  });
  const suivant = $derived(
    entrainement && travail
      ? exerciceSuivant(s.exercice, (x) => {
          const autre = etat.sessionDe(x.id);
          return !!autre && exerciceFini(autre);
        })
      : null,
  );
  const court = (titre: string) => titre.split(' — ')[0]!;
</script>

<section class="carte fin" aria-labelledby="titre-fin">
  <div class="texte">
    <h2 id="titre-fin">{entrainement ? 'Exercice terminé' : 'Saisie terminée'}</h2>
    <p>{bilan} {entrainement ? 'Exportez votre copie si votre enseignant la demande.' : 'Relisez vos écritures, puis exportez votre copie pour la rendre.'}</p>
  </div>
  {#if travail}
    <div class="actions">
      {#if suivant}
        <button class="btn btn-principal" title={suivant.titre} onclick={() => etat.commencer($state.snapshot(s.eleve), suivant)}>Exercice suivant : {court(suivant.titre)}<span class="fleche" aria-hidden="true">→</span></button>
      {/if}
      <button class="btn" class:btn-principal={!entrainement} onclick={exporterMaCopie}>Exporter ma copie</button>
      {#if entrainement && !suivant}<button class="btn" onclick={() => etat.ouvrirRubrique('exercices')}>Choisir un autre exercice</button>{/if}
      {#if a}<button class="btn-lien" onclick={() => etat.aller('journal')}>Revoir mes écritures</button>{/if}
    </div>
  {/if}
</section>

<style>
  .fin { border-left: 4px solid var(--c-succes); padding: 18px 22px; margin-bottom: var(--e-4); }
  h2 { font-size: var(--t-20, var(--t-17)); }
  p { margin: 6px 0 0; line-height: 1.5; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 14px; }
  @media (max-width: 640px) { .actions .btn { width: 100%; white-space: normal; } }
</style>
