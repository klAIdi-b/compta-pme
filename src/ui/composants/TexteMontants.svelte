<!-- Texte d'un énoncé (donnée, jamais une instruction) : les montants au format suisse (1'234.50) passent en Geist Mono,
     chiffres tabulaires (charte du 10.12.2026). Le texte lu par les lecteurs d'écran ne change pas. -->
<script lang="ts">
  let { texte }: { texte: string } = $props();
  const morceaux = $derived(texte.split(/(\d{1,3}(?:['’]\d{3})*\.\d{2})/));
</script>

{#each morceaux as morceau, i}{#if i % 2 === 1}<span class="num">{morceau}</span>{:else}{morceau}{/if}{/each}
