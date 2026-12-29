// Produit une page HTML autonome du guide d'utilisation (à partager avec des collègues), à partir de src/data/guide.ts.
// Lancer avec : npm run guide (écrit public/guide.html, publié avec le site).
import { writeFileSync } from 'node:fs';
import { GUIDE, type BlocGuide, type PartieGuide } from '../src/data/guide';

const SITE = 'https://klaidi-b.github.io/compta-pme/';
const args = process.argv.slice(2).filter((a) => a !== '--');
const autonome = args.includes('--autonome'); // document HTML complet (site public), sinon fragment pour une page Claude
const sortie = args.find((a) => !a.startsWith('--')) ?? 'guide-compta-pme.html';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function bloc(b: BlocGuide): string {
  switch (b.type) {
    case 'p':
      return `<p>${esc(b.texte)}</p>`;
    case 'etapes':
      return `<ol class="etapes">${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>`;
    case 'liste':
      return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
    case 'retenir':
      return `<div class="retenir"><span class="etiquette">À retenir</span><p>${esc(b.texte)}</p></div>`;
  }
}

function partie(p: PartieGuide): string {
  return `<section class="partie" id="${p.id}">
  <h2>${esc(p.titre)}</h2>
  <p class="intro">${esc(p.intro)}</p>
  ${p.sections
    .map((s) => `<article class="section" id="${p.id}-${s.id}"><h3>${esc(s.titre)}</h3>${s.blocs.map(bloc).join('\n')}</article>`)
    .join('\n')}
</section>`;
}

function sommaire(p: PartieGuide): string {
  return `<div class="som"><h2 class="som-titre"><a href="#${p.id}">${esc(p.titre)}</a></h2><ol>${p.sections
    .map((s) => `<li><a href="#${p.id}-${s.id}">${esc(s.titre)}</a></li>`)
    .join('')}</ol></div>`;
}

// Enseignants d'abord : la page s'adresse aux collègues.
const parties = [...GUIDE].sort((a, b) => (a.id === 'enseignant' ? -1 : b.id === 'enseignant' ? 1 : 0));

const html = `<title>Guide, Débit ou Crédit ?</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* Mise en page : colonne de lecture unique, sommaire en tête, charte du 10.12.2026 (papier, encre, vert
   pétrole pour les liens et le focus, prune pour les surtitres, jaune des étiquettes, mode sombre de src/ui/theme.css).
   Page autonome hors ligne : police système (pas de Geist), aucune requête extérieure. */
:root {
  --fond: #f5f2ec; --surface: #ffffff; --texte: #111014; --discret: #5e596b; --structure: #111014; --accent: #0b6e5f;
  --action: #111014; --sur-action: #ffffff; --prune: #7a2457; --jaune: #ffd84d; --sur-jaune: #111014;
  --pale: #eeeae2; --selection: #d8f1ec; --bordure: #ddd7cc; --tuile: #d9d3c8;
  --police: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --fond: #1d1b19; --surface: #272421; --texte: #f0ece5; --discret: #b2aba2; --structure: #f0ece5; --accent: #6fc9b6;
  --action: #f0ece5; --sur-action: #1d1b19; --prune: #e3a3c7;
  --pale: #2e2b27; --selection: #1e3631; --bordure: #3d3934; --tuile: #4a453f; color-scheme: dark } }
:root[data-theme="dark"] {
  --fond: #1d1b19; --surface: #272421; --texte: #f0ece5; --discret: #b2aba2; --structure: #f0ece5; --accent: #6fc9b6;
  --action: #f0ece5; --sur-action: #1d1b19; --prune: #e3a3c7;
  --pale: #2e2b27; --selection: #1e3631; --bordure: #3d3934; --tuile: #4a453f; color-scheme: dark }
html, body { margin: 0; }
body { background: var(--fond); color: var(--texte); font-family: var(--police); font-size: 16px; line-height: 1.55; }
.page { max-width: 760px; margin: 0 auto; padding-block: 32px 64px;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
header { border-bottom: 2px solid var(--structure); padding-bottom: 18px; margin-bottom: 24px; }
/* Surtitre : petite étiquette jaune penchée (signature de la charte). */
.sur-titre { display: inline-block; text-transform: uppercase; letter-spacing: 0.06em; font-size: 12px; font-weight: 600;
  background: var(--jaune); color: var(--sur-jaune); padding: 4px 10px; border-radius: 6px; transform: rotate(-2deg); margin: 0 0 12px; }
h1 { font-size: 32px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.15; margin: 0 0 8px; color: var(--structure); text-wrap: balance; }
h2, h3 { letter-spacing: -0.02em; }
.chapeau { margin: 0; max-width: 62ch; }
.acces { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; margin-top: 14px; }
.lien-site { display: inline-block; background: var(--action); color: var(--sur-action); text-decoration: none; font-weight: 600;
  padding: 12px 22px; border-radius: 999px; }
.lien-site:focus-visible, a:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.acces code { font-size: 14px; font-family: var(--mono); color: var(--discret); word-break: break-all; }
.demarrage { background: var(--surface); border: 1.5px solid var(--bordure); border-radius: 20px; padding: 18px 22px; margin-bottom: 28px; }
.demarrage h2 { font-size: 18px; margin: 0 0 8px; color: var(--structure); }
.demarrage ol { margin: 0; padding-left: 22px; }
nav.sommaire { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px 32px; margin-bottom: 36px; }
.som-titre { font-size: 15px; margin: 0 0 6px; }
.som ol { margin: 0; padding-left: 20px; font-size: 14px; }
.som li { margin: 0; }
.som a { display: inline-flex; align-items: center; min-height: 24px; padding-block: 2px; }
a { color: var(--structure); text-decoration-color: var(--accent); text-decoration-thickness: 1.5px; text-underline-offset: 3px; }
.partie { margin-top: 40px; }
.partie > h2 { font-size: 24px; color: var(--structure); border-bottom: 1px solid var(--bordure); padding-bottom: 6px; margin: 0 0 8px; }
.intro { color: var(--discret); max-width: 65ch; }
.section { margin-top: 26px; scroll-margin-top: 16px; }
.section h3 { font-size: 18px; margin: 0 0 8px; text-wrap: balance; }
.section p, .section li { max-width: 68ch; }
ul, ol { padding-left: 22px; }
li { margin: 4px 0; }
ol.etapes { counter-reset: e; list-style: none; padding-left: 0; }
ol.etapes li { counter-increment: e; position: relative; padding-left: 34px; margin: 8px 0; }
ol.etapes li::before { content: counter(e); position: absolute; left: 0; top: 1px; width: 24px; height: 22px; border-radius: 6px;
  border: 1.5px solid var(--tuile); color: var(--structure); font-weight: 600; font-size: 13px; text-align: center; line-height: 22px;
  font-family: var(--mono); font-variant-numeric: tabular-nums; }
.retenir { border-left: 4px solid var(--accent); background: var(--selection); padding: 10px 14px; margin: 12px 0; border-radius: 12px; }
.retenir p { margin: 2px 0 0; }
.etiquette { text-transform: uppercase; letter-spacing: 0.06em; font-size: 12px; font-weight: 600; color: var(--prune); }
footer { margin-top: 48px; border-top: 1px solid var(--bordure); padding-top: 12px; font-size: 13px; color: var(--discret); }
</style>
<div class="page">
<header>
  <p class="sur-titre">Débit ou Crédit ? · Comptabilité en partie double</p>
  <h1>Guide d'utilisation de « Débit ou Crédit ? »</h1>
  <p class="chapeau">Logiciel de comptabilité en partie double pour les classes CFC et de maturité professionnelle. Il
  fonctionne dans le navigateur, sans compte ni installation ; aucune donnée d'élève n'est envoyée en ligne.</p>
  <div class="acces"><a class="lien-site" href="${SITE}">Ouvrir le site</a><code>${SITE}</code></div>
</header>

<section class="demarrage" aria-labelledby="demarrer">
  <h2 id="demarrer">Démarrer en 10 minutes avec sa classe</h2>
  <ol>
    <li><b>Votre espace.</b> Ouvrez le site, cliquez sur « Espace enseignant » et choisissez votre propre code. Rien à installer, aucun compte.</li>
    <li><b>Un exercice d'entraînement.</b> Onglet « Dossiers » (ou « Partir d'un exemple… » dans « Exercices ») : cliquez sur « Copier le lien pour les élèves » et collez ce lien sur la plateforme de la classe. Les élèves arrivent directement sur l'exercice ; pour les pièces sur papier, donnez aussi le « Paquet élèves (ZIP) ».</li>
    <li><b>Le travail des élèves.</b> Ils indiquent leur nom et leur classe, comptabilisent avec un retour immédiat, puis cliquent sur « Exporter ma copie » et vous remettent le fichier.</li>
    <li><b>Une évaluation.</b> Cliquez sur « Variante d'évaluation » : une copie aux montants différents, en mode évaluation, est créée dans vos exercices. Relisez-la, cliquez sur « Exporter pour les élèves » et remettez le fichier ; les élèves l'ouvrent avec « Ouvrir un exercice reçu… ». Son corrigé ne quitte pas votre navigateur.</li>
    <li><b>La correction.</b> Onglet « Copies » : importez tous les fichiers reçus ; notes, détail des erreurs, résultats pour Excel et copies corrigées en PDF.</li>
    <li><b>Ne rien perdre, partager.</b> « Sauvegarder tous mes exercices » crée un fichier à garder et à transmettre à vos collègues (« Restaurer une sauvegarde… » chez eux).</li>
  </ol>
</section>

<nav class="sommaire" aria-label="Sommaire">${parties.map(sommaire).join('')}</nav>

${parties.map(partie).join('\n')}

<footer>Ce guide reprend celui qui est intégré au logiciel (bouton « Guide » de la page d'accueil et de la barre latérale).</footer>
</div>
`;

const document = autonome
  ? `<!doctype html>
<html lang="fr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>
// Même apparence que l'application : clair par défaut, sombre si l'élève l'a choisi, comme l'appareil sur « auto ».
try {
  var cle = location.pathname.indexOf('/apercu/') >= 0 ? 'compta-pme-apercu:v1' : 'compta-pme:v1';
  var t = ((JSON.parse(localStorage.getItem(cle) || 'null') || {}).prefs || {}).theme;
  if (t === 'sombre') document.documentElement.setAttribute('data-theme', 'dark');
  else if (t === 'auto') document.documentElement.removeAttribute('data-theme');
} catch (e) {}
</script>
${html.replace('<div class="page">', '</head>\n<body>\n<div class="page">')}</body>
</html>
`
  : html;
writeFileSync(sortie, document, 'utf-8');
console.log(`Guide écrit : ${sortie}`);
