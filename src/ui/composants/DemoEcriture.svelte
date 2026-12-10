<!--
  Démonstration de la page d'accueil (direction « Le logiciel en action », choisie par l'enseignant le 24.11.2026) :
  une écriture s'inscrit et deux masses du bilan grandissent. Données fixes, écrites ici : aucun moteur n'est chargé.
  Les mouvements montrent la comptabilité (exception à la charte, pour l'accueil seulement) et sont coupés si
  l'appareil demande moins d'animations ; l'état final reste alors affiché d'un coup.
-->
<script lang="ts">
  let { joue = false }: { joue?: boolean } = $props();
</script>

<div class="demo" class:joue role="group" aria-label="Démonstration : une écriture et son effet sur le bilan">
  <div class="demo-tete"><span>Journal · Cycles du Léman</span><span class="num rang">Opération 1 sur 15</span></div>
  <p class="operation"><b>Opération.</b> Le magasin achète une camionnette à crédit, 5'000.00.</p>
  <div class="ecriture" aria-hidden={!joue}>
    <div><span class="etiq cote-debit">Compte au débit</span><div class="champ debit"><span>Véhicules</span></div></div>
    <div><span class="etiq cote-credit">Compte au crédit</span><div class="champ credit"><span>Autres dettes</span></div></div>
    <div><span class="etiq">Montant CHF</span><div class="champ num"><span>5'000.00</span></div></div>
  </div>
  <div class="bilan" aria-hidden="true">
    <div>
      <div class="cote-tete"><span>Actif</span><span class="num">{joue ? "98'000.00" : "93'000.00"}</span></div>
      <div class="pile">
        <div class="bloc ac" style:--part="56"><span>Actifs circulants</span><span class="num">56'000.00</span></div>
        <div class="bloc ai" class:plus={joue} style:--part={joue ? 42 : 37}><span>Actifs immobilisés</span><span class="num">{joue ? "42'000.00" : "37'000.00"}</span></div>
      </div>
    </div>
    <div>
      <div class="cote-tete"><span>Passif</span><span class="num">{joue ? "98'000.00" : "93'000.00"}</span></div>
      <div class="pile">
        <div class="bloc ct" class:plus={joue} style:--part={joue ? 9 : 4}><span>Dettes à court terme</span><span class="num">{joue ? "9'000.00" : "4'000.00"}</span></div>
        <div class="bloc lt" style:--part="25"><span>Dettes à long terme</span><span class="num">25'000.00</span></div>
        <div class="bloc cp" style:--part="64"><span>Capitaux propres</span><span class="num">64'000.00</span></div>
      </div>
    </div>
  </div>
  <!-- Avant la validation, la place du verdict annonce ce qui va se passer (refonte de l'accueil, 29.11.2026). -->
  <p class="verdict" class:attente={!joue} role="status">
    {#if joue}<b>Juste.</b> L'actif et le passif augmentent tous les deux de 5'000.00 : le bilan reste équilibré.
    {:else}Validez l'écriture : le verdict s'affiche ici, et les deux masses touchées du bilan grandissent.{/if}
  </p>
</div>

<style>
  .demo { background: var(--c-fond); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); box-shadow: var(--ombre-haute); overflow: hidden; min-width: 0; }
  .demo-tete { display: flex; justify-content: space-between; align-items: center; gap: var(--e-2); padding: var(--e-2) var(--e-4); background: var(--c-fond-tete); border-bottom: 1px solid var(--c-bordure-2); font-size: var(--t-13); color: var(--c-texte-2); font-weight: var(--graisse-moyen); }
  .operation { margin: 0; padding: var(--e-3) var(--e-4); background: var(--c-zebra); font-size: var(--t-14); }
  .ecriture { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 110px; gap: var(--e-2); padding: var(--e-3) var(--e-4); align-items: end; }
  .etiq { display: block; font-size: var(--t-12); color: var(--c-texte-2); font-weight: var(--graisse-moyen); margin-bottom: 2px; }
  .champ { border: 1px solid var(--c-bordure); border-radius: var(--r-1); min-height: 38px; padding: 0 var(--e-2); display: flex; align-items: center; font-size: var(--t-14); background: var(--c-fond); overflow: hidden; white-space: nowrap; }
  .champ.num { justify-content: flex-end; }
  .champ.debit { border-left: 4px solid var(--c-debit); }
  .champ.credit { border-left: 4px solid var(--c-credit); }
  .etiq.cote-debit { color: var(--c-debit-texte); }
  .etiq.cote-credit { color: var(--c-credit-texte); }
  .champ span { opacity: 0; }
  .bilan { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--e-3); padding: var(--e-3) var(--e-4) var(--e-4); border-top: 1px solid var(--c-bordure-3); }
  .cote-tete { display: flex; justify-content: space-between; gap: var(--e-2); font-size: var(--t-13); font-weight: var(--graisse-fort); margin-bottom: 4px; }
  .pile { display: flex; flex-direction: column; gap: 3px; height: 156px; }
  .bloc {
    border-radius: 8px; font-size: var(--t-12); font-weight: 600; padding: 4px 8px; display: flex; justify-content: space-between;
    align-items: center; gap: var(--e-2); min-height: 26px; flex: var(--part) 1 0; transition: flex-grow 0.7s ease 0.9s, box-shadow 0.3s ease 0.9s; overflow: hidden; white-space: nowrap;
  }
  /* Mêmes teintes que le « Bilan en direct » du journal : actif en vert pétrole, passif en prune. */
  .ac { background: var(--masse-s1); color: var(--sur-masse-s1); box-shadow: inset 0 0 0 1px var(--bord-masse-s); }
  .ai { background: var(--masse-s2); color: var(--sur-masse-s2); box-shadow: inset 0 0 0 1px var(--bord-masse-s); }
  .ct { background: var(--c-credit-pale); color: var(--c-credit-texte); box-shadow: inset 0 0 0 1px var(--c-credit); }
  .lt { background: var(--masse-p1); color: var(--sur-masse-p1); box-shadow: inset 0 0 0 1px var(--bord-masse-p); }
  .cp { background: var(--masse-p2); color: var(--sur-masse-p2); box-shadow: inset 0 0 0 1px var(--bord-masse-p); }
  .bloc.plus { box-shadow: inset 0 0 0 2px var(--c-fond), 0 0 0 2px var(--c-avert-trait); }
  .verdict { margin: 0 var(--e-4) var(--e-4); padding: var(--e-2) var(--e-3); border: 1px solid var(--c-succes); border-left-width: 4px; border-radius: var(--r-2); background: var(--c-succes-fond); color: var(--c-succes-texte); font-size: var(--t-14); min-height: 3.6em; opacity: 0; }
  .verdict.attente { opacity: 1; border-color: var(--c-bordure-2); background: var(--c-fond-tete); color: var(--c-texte-2); }
  .joue .champ span { animation: apparait 0.35s ease forwards; }
  .joue .ecriture > div:nth-child(2) .champ span { animation-delay: 0.3s; }
  .joue .ecriture > div:nth-child(3) .champ span { animation-delay: 0.6s; }
  .joue .verdict { animation: apparait 0.4s ease 1.7s forwards; }
  @keyframes apparait { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  @media (max-width: 700px) {
    .ecriture { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .ecriture > div:nth-child(3) { grid-column: 1 / -1; }
    .pile { height: 196px; }
    .bloc { flex-direction: column; align-items: flex-start; justify-content: center; gap: 0; white-space: normal; line-height: 1.25; min-height: 40px; }
    .rang { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bloc { transition: none; }
    .joue .champ span, .joue .verdict { animation: none; opacity: 1; }
  }
</style>
