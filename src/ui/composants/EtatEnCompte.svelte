<!-- État financier en forme de compte : deux colonnes, groupes, sous-totaux, totaux soulignés deux fois. -->
<script lang="ts" module>
  import type { Groupe, Poste } from '../../engine/statements';

  export interface Colonne {
    titre: string;
    groupes: Groupe[];
    /** Ligne de résultat ajoutée en bas de la colonne (compte de résultat). */
    resultat?: Poste | null;
    total: number;
    /** Libellé de la ligne de total (par défaut « Total »). */
    libelleTotal?: string;
  }
</script>

<script lang="ts">
  import { m, mSigne } from '../format';

  let {
    gauche,
    droite,
    numeros,
    cotes = false,
  }: {
    gauche: Colonne;
    droite: Colonne;
    numeros: boolean;
    /** Bilan : actif en vert pétrole, passif en prune (code couleur des côtés) ; les titres restent écrits. */
    cotes?: boolean;
  } = $props();
</script>

<section class="carte etat" class:sans-numeros={!numeros} class:cotes>
  {#each [gauche, droite] as col, ci}
    <div class="colonne" class:separee={ci === 1} class:gauche={ci === 0} class:droite={ci === 1}>
      <div class="tete"><span class="marqueur">{col.titre}</span></div>
      <div class="corps">
        {#if col.groupes.length === 0 && !col.resultat}
          <p class="vide">Aucun montant.</p>
        {/if}
        {#each col.groupes as g}
          {#if g.titre}<div class="groupe">{g.titre}</div>{/if}
          {#each g.postes as p, i}
            <div class="poste" class:zebre={i % 2 === 1} class:resultat={p.numero === ''}>
              <span class="n num">{p.numero}</span>
              <span class="lib">{p.intitule}</span>
              <span class="montant" class:negatif={p.montant < 0}>{g.titre ? mSigne(p.montant) : ''}</span>
              <span class="montant" class:sous-total={!g.titre}>{g.titre ? '' : mSigne(p.montant)}</span>
            </div>
          {/each}
          {#if g.titre}
            <div class="poste"><span></span><span></span><span></span><span class="montant sous-total">{mSigne(g.total)}</span></div>
          {/if}
        {/each}
        {#if col.resultat}
          <div class="poste resultat">
            <span></span>
            <span class="lib">{col.resultat.intitule}</span>
            <span></span>
            <span class="montant">{m(col.resultat.montant)}</span>
          </div>
        {/if}
      </div>
      <div class="pied"><span>{col.libelleTotal ?? 'Total'}</span><span class="montant">{m(col.total)}</span></div>
    </div>
  {/each}
</section>

<style>
  .etat { display: grid; grid-template-columns: 1fr 1fr; }
  .colonne { display: flex; flex-direction: column; min-width: 0; }
  .separee { border-left: 2px solid var(--c-trait-fort); }
  .tete {
    color: var(--c-encre); font-family: var(--police-titre); font-weight: var(--graisse-titre); padding: 12px 14px; font-size: var(--t-17);
    border-bottom: 2px solid var(--c-trait-fort);
  }
  .corps { flex: 1; padding: 6px 0; }
  .groupe { font-weight: 700; color: var(--c-encre); padding: 10px 14px 4px; display: flex; align-items: center; gap: 8px; }
  /* Bilan : pastille vert pétrole à l'actif, prune au passif ; filet de la même couleur devant chaque groupe. */
  .cotes .gauche { --c-cote: var(--c-debit); }
  .cotes .droite { --c-cote: var(--c-credit); }
  .cotes .marqueur { display: inline-flex; align-items: center; gap: 8px; }
  .cotes .marqueur::before { content: ''; width: 12px; height: 12px; border-radius: 4px; background: var(--c-cote); }
  .cotes .groupe::before { content: ''; width: 4px; height: 14px; border-radius: 2px; background: var(--c-cote); }
  .poste { display: grid; grid-template-columns: 48px minmax(0, 1fr) 110px 110px; padding: 4px 14px; }
  .sans-numeros .poste { grid-template-columns: 0 minmax(0, 1fr) 110px 110px; }
  .sans-numeros .n { visibility: hidden; }
  .poste.zebre { background: var(--c-zebra); }
  .n { color: var(--c-texte-2); }
  .sous-total { border-top: 1px solid var(--c-texte); font-weight: bold; }
  .resultat .lib { font-style: italic; }
  .pied {
    display: flex; justify-content: space-between; padding: 9px 14px; font-weight: bold;
    border-top: 2px solid var(--c-trait-fort);
  }
  .pied .montant { border-bottom: 3px double var(--c-trait-fort); }
  @media (max-width: 1100px) {
    .poste { grid-template-columns: 40px minmax(0, 1fr) 90px 90px; }
    .sans-numeros .poste { grid-template-columns: 0 minmax(0, 1fr) 90px 90px; }
  }
  /* Téléphone : l'actif puis le passif en pleine largeur ; les montants gardent leur place à droite. */
  @media (max-width: 700px) {
    .etat { grid-template-columns: minmax(0, 1fr); }
    .separee { border-left: 0; border-top: 2px solid var(--c-trait-fort); }
    .poste { grid-template-columns: 40px minmax(0, 1fr) auto auto; column-gap: 8px; padding: 6px 14px; }
    .sans-numeros .poste { grid-template-columns: 0 minmax(0, 1fr) auto auto; column-gap: 0; }
    .sans-numeros .lib { padding-right: 8px; }
    .lib { overflow-wrap: anywhere; }
  }
</style>
