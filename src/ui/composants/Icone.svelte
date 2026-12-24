<!-- Pictogrammes au trait de la barre latérale (dessinés pour l'application, sans bibliothèque). -->
<script lang="ts">
  let { nom }: { nom: string } = $props();
  const TRACES: Record<string, string> = {
    tableau: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5',
    journal: 'M6 3.5h9l3.5 3.5v13.5H6zM9 9h7M9 13h7M9 17h4',
    salaire: 'M4 6h16v12H4zM4 10h16M8 15h3',
    comptes: 'M4 5h16M12 5v14M4 19h16',
    grandlivre: 'M4 4h16v16H4zM4 9h16M9 9v11',
    balance: 'M12 4v16M6 7h12M4 14l2-6 2 6a2 2 0 0 1-4 0zM16 14l2-6 2 6a2 2 0 0 1-4 0z',
    bilan: 'M4 20V10M10 20V4M16 20v-7M2 20h20',
    resultat: 'M3 17l6-6 4 4 8-8M15 7h6v6',
    degres: 'M4 6h16M6 10h12M8 14h8M10 18h4',
    flux: 'M4 8h13l-3-3M20 16H7l3 3',
    analyse: 'M12 3a9 9 0 1 0 9 9h-9z',
    seuil: 'M3 20h18M4 17 20 6M4 12h16',
    bilanOuverture: 'M4 5h16v14H4zM12 5v14M6.5 9h3M14.5 9h3M6.5 13h3M14.5 13h3',
    tri: 'M4 6h16M7 12h10M10 18h4',
    ouverture: 'M4 5h16v14H4zM12 5v14M6.5 9h3M14.5 9h3M6.5 13h3M14.5 13h3',
    margeBrute: 'M4 20h16M7 20V12M12 20V8M17 20V4M5 9l5-4 4 3 5-4',
    echelle: 'M5 20V14M10 20V11M15 20V8M20 20V5M3 20h18',
    tva: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h3',
    budget: 'M4 20h16M4 4v16M8 16l3-4 3 2 5-7M15 7h4v4',
    facturation: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4',
    bouclement: 'M5 12.5l4.5 4.5L19 7',
    cloture: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v9H5zM12 15v2',
    repartition: 'M12 3v9l7 4M12 12l-7 4',
    theorie: 'M4 5.5c3-1.5 5.5-1.5 8 0 2.5-1.5 5-1.5 8 0V19c-3-1.5-5.5-1.5-8 0-2.5-1.5-5-1.5-8 0zM12 5.5V19',
    // Bas de la barre latérale et bouton du menu en icônes (11.12.2026).
    exporter: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    pdf: 'M6 3h9l4 4v14H6zM9 13h6M9 17h4',
    dossiers: 'M3 7h7l2 2h9v10H3z',
    recherche: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
    cours: 'M4 19V6l8-3 8 3v13l-8 3zM12 3v19',
    guide: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM10 9.5a2 2 0 1 1 2.5 2c-.5.2-.5.8-.5 1.5M12 16v.5',
    enseignant: 'M4 8l8-4 8 4-8 4zM7 10v5c3 2 7 2 10 0v-5',
    enregistrer: 'M5 12.5l4.5 4.5L19 7',
    plus: 'M5 12h.01M12 12h.01M19 12h.01',
    fermer: 'M6 6l12 12M18 6L6 18',
    plier: 'M15 6l-6 6 6 6',
    deplier: 'M9 6l6 6-6 6',
    epingle: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" class="icone"><path d={TRACES[nom] ?? TRACES.journal} /></svg>

<style>
  .icone { width: 17px; height: 17px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; opacity: 0.9; }
</style>
