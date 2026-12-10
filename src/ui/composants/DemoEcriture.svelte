<!--
  Démonstration de la page d'accueil (direction « Le logiciel en action », choisie par l'enseignant le 24.11.2026) :
  une écriture s'inscrit et deux masses du bilan grandissent. Données fixes, écrites ici : aucun moteur n'est chargé.
  Charte TaCompta (maquette identite-geist.html, validée le 10.12.2026) : carte qu'on manipule, bordure encre de 2 px et
  ombre décalée (.manipulable), champs au trait vert pétrole (débit) et prune (crédit), masses du bilan dans les mêmes
  teintes. Les mouvements montrent la comptabilité (exception à la charte, pour l'accueil seulement) et sont coupés si
  l'appareil demande moins d'animations ; l'état final reste alors affiché d'un coup.
-->
<script lang="ts">
  let { joue = false }: { joue?: boolean } = $props();
</script>

<div class="demo manipulable" class:joue role="group" aria-label="Démonstration : une écriture et son effet sur le bilan">
  <div class="demo-tete"><span>Journal · Cycles du Léman</span><span class="num rang">Opération 1 sur 15</span></div>
  <p class="operation"><b>Opération.</b> Le magasin achète une camionnette à crédit, <span class="num">5'000.00</span>.</p>
  <div class="ecriture" aria-hidden={!joue}>
    <div><span class="etiq cote-debit">Compte au débit</span><div class="champ debit"><span>Véhicules</span></div></div>
    <div><span class="etiq cote-credit">Compte au crédit</span><div class="champ credit"><span>Autres dettes</span></div></div>
    <div><span class="etiq">Montant CHF</span><div class="champ montant-demo num"><span>5'000.00</span></div></div>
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
    {#if joue}<b>Juste.</b> L'actif et le passif augmentent tous les deux de <span class="num">5'000.00</span> : le bilan reste équilibré.
    {:else}Validez l'écriture : le verdict s'affiche ici, et les deux masses touchées du bilan grandissent.{/if}
  </p>
</div>

<style>
  .demo { background: var(--c-fond); border-radius: var(--r-5); padding: 22px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
  .demo-tete { display: flex; justify-content: space-between; align-items: center; gap: var(--e-2); font-size: var(--t-13); font-weight: 600; color: var(--c-texte); }
  .rang { background: var(--c-fond-2); padding: 4px 9px; border-radius: var(--r-etiquette); white-space: nowrap; }
  .operation { margin: 0; padding: 12px 14px; background: var(--c-fond-page); border-radius: var(--r-2); font-size: var(--t-15); line-height: 1.45; }
  .ecriture { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; align-items: end; }
  .etiq { display: block; font-size: var(--t-12); color: var(--c-texte-2); font-weight: 600; margin-bottom: 5px; }
  .champ {
    border: 2px solid var(--c-encre); border-radius: var(--r-1); min-height: 42px; padding: 0 12px; display: flex; align-items: center;
    font-size: var(--t-14); font-weight: 500; background: var(--c-fond); color: var(--c-texte); overflow: hidden; white-space: nowrap;
  }
  /* La règle .champ de theme.css (font: inherit) l'emporterait sur .num : le montant reste en Geist Mono. */
  .champ.montant-demo { justify-content: flex-end; font-family: var(--police-mono); font-variant-numeric: tabular-nums; }
  /* Ce ne sont pas des champs de saisie : le survol des champs de la charte (theme.css) ne change pas leur trait. */
  .ecriture .champ, .ecriture .champ:hover { border-color: var(--c-encre); }
  .ecriture .champ.debit, .ecriture .champ.debit:hover { border-color: var(--c-debit); }
  .ecriture .champ.credit, .ecriture .champ.credit:hover { border-color: var(--c-credit); }
  .etiq.cote-debit { color: var(--c-debit-texte); }
  .etiq.cote-credit { color: var(--c-credit-texte); }
  .champ span { opacity: 0; }
  .bilan { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--e-3); margin-top: 4px; }
  .cote-tete { display: flex; justify-content: space-between; gap: var(--e-2); font-size: var(--t-13); font-weight: 700; margin-bottom: 6px; }
  .pile { display: flex; flex-direction: column; gap: 6px; height: 200px; }
  .bloc {
    border-radius: var(--r-1); font-size: var(--t-12); font-weight: 600; padding: 6px 10px; display: flex; justify-content: space-between;
    align-items: flex-start; gap: var(--e-2); min-height: 28px; flex: var(--part) 1 0; transition: flex-grow 0.7s ease 0.9s, box-shadow 0.3s ease 0.9s; overflow: hidden; white-space: nowrap;
  }
  /* Masses du bilan (charte du 10.12.2026) : actif en vert pétrole, passif en prune ; mêmes teintes que le « Bilan en direct ». */
  .ac { background: var(--masse-s1); color: var(--sur-masse-s1); box-shadow: inset 0 0 0 1px var(--bord-masse-s); }
  .ai { background: var(--masse-s2); color: var(--sur-masse-s2); box-shadow: inset 0 0 0 1px var(--bord-masse-s); }
  .ct { background: var(--c-credit-pale); color: var(--c-credit-texte); box-shadow: inset 0 0 0 1.5px var(--c-credit); align-items: center; }
  .lt { background: var(--masse-p1); color: var(--sur-masse-p1); box-shadow: inset 0 0 0 1px var(--bord-masse-p); }
  .cp { background: var(--masse-p2); color: var(--sur-masse-p2); box-shadow: inset 0 0 0 1px var(--bord-masse-p); }
  /* Masse touchée par l'écriture : un anneau jaune autour, séparé par un liseré de la surface. */
  .bloc.plus { box-shadow: inset 0 0 0 2px var(--c-fond), 0 0 0 3px var(--c-jaune), 0 0 0 4px var(--c-encre); }
  .verdict { margin: 0; padding: 11px 14px; border: 1.5px solid var(--c-succes); border-left-width: 4px; border-radius: var(--r-2); background: var(--c-succes-fond); color: var(--c-succes-texte); font-size: var(--t-14); min-height: 3.6em; opacity: 0; }
  .verdict.attente { opacity: 1; border: 1.5px dashed var(--c-bordure); background: none; color: var(--c-texte-corps); }
  .joue .champ span { animation: apparait 0.35s ease forwards; }
  .joue .ecriture > div:nth-child(2) .champ span { animation-delay: 0.3s; }
  .joue .ecriture > div:nth-child(3) .champ span { animation-delay: 0.6s; }
  .joue .verdict { animation: apparait 0.4s ease 1.7s forwards; }
  @keyframes apparait { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  @media (max-width: 700px) {
    .demo { padding: var(--e-4); gap: var(--e-3); }
    .ecriture { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .ecriture > div:nth-child(3) { grid-column: 1 / -1; }
    .pile { height: 204px; }
    .bloc { flex-direction: column; align-items: flex-start; justify-content: center; gap: 0; white-space: normal; line-height: 1.25; min-height: 40px; }
    .rang { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bloc { transition: none; }
    .joue .champ span, .joue .verdict { animation: none; opacity: 1; }
  }
</style>
