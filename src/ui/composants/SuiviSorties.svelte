<!--
  Sorties de la page pendant une évaluation (demande de l'enseignant du 02.12.2026, maquette
  `public/maquettes/sorties-evaluation.html`). Monté à la racine dès que la session active est une évaluation suivie
  (notée ou formative, non terminée), y compris quand l'élève passe par l'accueil, la théorie ou le guide : chaque
  sortie de la page (onglet, fenêtre, application, plein écran quitté) d'au moins 2 secondes est notée dans la copie.
  Le message à l'élève est affiché par `AlerteSorties.svelte`. Rien n'est envoyé en ligne.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { etat } from '../etat.svelte';
  import { transitionSortie, type SortiePage } from '../../engine/sorties';
  import { CLE_ELEVE } from '../../io/stockage';
  import { exportEnCours, finExport } from '../sorties';

  function causeAbsence(): SortiePage['cause'] | null {
    if (document.visibilityState === 'hidden') return 'page';
    // Fenêtre « Enregistrer sous » ouverte par l'export de la copie : ce n'est pas une sortie.
    if (!document.hasFocus()) return exportEnCours() ? null : 'page';
    if (etat.session?.pleinEcran && !document.fullscreenElement) return 'pleinEcran';
    return null;
  }

  function verifier() {
    const s = etat.session;
    // Un autre onglet a enregistré cet exercice : cet onglet n'écrit plus rien, pour ne pas écraser son travail.
    if (!s || etat.autreOnglet) return;
    const t = transitionSortie(s.sorties, s.absentDepuis, causeAbsence(), new Date());
    if ((t.absent?.depart ?? null) !== (s.absentDepuis?.depart ?? null) || t.absent?.cause !== s.absentDepuis?.cause) s.absentDepuis = t.absent;
    if (t.notee) {
      s.sorties = t.sorties;
      etat.derniereSortie = t.notee;
    }
  }

  function retour() {
    finExport();
    verifier();
  }

  function autreOnglet(e: StorageEvent) {
    if (e.key === CLE_ELEVE && e.newValue !== null) etat.autreOnglet = true;
  }

  onMount(() => {
    // Page rechargée ou rouverte pendant une sortie : elle est comptée maintenant.
    verifier();
    const evenements = ['visibilitychange', 'fullscreenchange'] as const;
    for (const e of evenements) document.addEventListener(e, verifier);
    window.addEventListener('blur', verifier);
    window.addEventListener('focus', retour);
    window.addEventListener('storage', autreOnglet);
    return () => {
      for (const e of evenements) document.removeEventListener(e, verifier);
      window.removeEventListener('blur', verifier);
      window.removeEventListener('focus', retour);
      window.removeEventListener('storage', autreOnglet);
    };
  });
</script>
