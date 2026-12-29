<!-- Prénom, nom et classe demandés à l'export d'un entraînement commencé sans s'identifier (30.12.2026). -->
<script lang="ts">
  import { tick } from 'svelte';
  import Fenetre from './Fenetre.svelte';
  import { etat } from '../etat.svelte';
  import { identite } from '../identite.svelte';

  let prenom = $state(etat.session?.eleve.prenom ?? '');
  let nom = $state(etat.session?.eleve.nom ?? '');
  let classe = $state(etat.session?.eleve.classe ?? '');
  let erreurs = $state<string[]>([]);

  async function envoyer(e: SubmitEvent) {
    e.preventDefault();
    erreurs = [
      ...(prenom.trim() ? [] : ['Indiquez votre prénom.']),
      ...(nom.trim() ? [] : ['Indiquez votre nom.']),
      ...(classe.trim() ? [] : ['Indiquez votre classe (par exemple 1CFC3).']),
    ];
    if (!erreurs.length) return identite.repondre({ prenom: prenom.trim(), nom: nom.trim(), classe: classe.trim() });
    await tick();
    document.getElementById(!prenom.trim() ? 'export-prenom' : !nom.trim() ? 'export-nom' : 'export-classe')?.focus();
  }
  const invalide = (v: string) => erreurs.length > 0 && !v.trim();
</script>

<Fenetre titre="À quel nom exporter ?" fermer={() => identite.repondre(null)}>
  <form onsubmit={envoyer} novalidate>
    <p>Votre nom figure sur la copie, pour que votre enseignant la reconnaisse. Il reste dans ce navigateur.</p>
    <div class="grille">
      <label>Prénom<input id="export-prenom" class="champ" bind:value={prenom} data-premier autocomplete="given-name" aria-invalid={invalide(prenom)} aria-describedby={erreurs.length ? 'erreurs-export' : undefined} /></label>
      <label>Nom<input id="export-nom" class="champ" bind:value={nom} autocomplete="family-name" aria-invalid={invalide(nom)} aria-describedby={erreurs.length ? 'erreurs-export' : undefined} /></label>
      <label>Classe<input id="export-classe" class="champ" bind:value={classe} placeholder="par ex. 1CFC3" aria-invalid={invalide(classe)} aria-describedby={erreurs.length ? 'erreurs-export' : undefined} /></label>
    </div>
    {#if erreurs.length}<div class="alerte" id="erreurs-export" role="alert"><ul>{#each erreurs as e}<li>{e}</li>{/each}</ul></div>{/if}
    <div class="boutons">
      <button type="submit" class="btn btn-principal">Exporter</button>
      <button type="button" class="btn-lien" onclick={() => identite.repondre(null)}>Annuler</button>
    </div>
  </form>
</Fenetre>

<style>
  form { display: grid; gap: var(--e-4); margin-top: var(--e-3); }
  p { margin: 0; line-height: 1.5; }
  .grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--e-3); }
  label { display: grid; gap: 4px; font-size: var(--t-13); font-weight: 600; }
  .boutons { display: flex; align-items: center; gap: var(--e-4); }
</style>
