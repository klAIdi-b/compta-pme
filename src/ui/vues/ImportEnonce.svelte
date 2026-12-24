<!--
  Importer un énoncé (maquette public/maquettes/import-enonce.html, validée le 29.11.2026) : l'enseignant dépose un
  document (PDF avec texte, Word, LibreOffice, texte) ou colle le texte ; le logiciel propose l'entreprise, la période,
  les opérations et le bilan d'ouverture ; l'enseignant relit, rattache chaque poste à un compte du plan du cours, puis
  crée l'exercice, qui s'ouvre dans l'éditeur (le corrigé se saisit dans le journal). Tout reste dans ce navigateur.
-->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enseignant, nouvelIdentifiant } from '../enseignant.svelte';
  import { plan } from '../../data/plan';
  import { analyserEnonce, montantsDans, rattacherCompte, type EnonceReconnu } from '../../engine/import-enonce';
  import { comptesDuNiveau, type Niveau } from '../../engine/plan';
  import { exerciceVierge, LIBELLES_ANNEE, planSelonForme, type Exercice } from '../../engine/exercice';
  import type { FormeJuridique } from '../../engine/dossier';
  import { lireDate } from '../../engine/dates';
  import type { Centimes } from '../../engine/money';
  import { ErreurDocument, FORMATS_ACCEPTES, lireDocument } from '../../io/lire-document';
  import { choisirFichiersBruts } from '../fichiers-navigateur';
  import ChampCompte from '../composants/ChampCompte.svelte';
  import ChampMontant from '../composants/ChampMontant.svelte';
  import { dt, m } from '../format';

  /** `depart` : document déjà choisi dans l'espace enseignant (« Importer », « Choisir un fichier »). */
  let { fermer, depart }: { fermer: () => void; depart?: { nom: string; octets: Uint8Array } } = $props();
  onMount(() => {
    if (depart) lireFichier(depart.nom, depart.octets);
  });

  type Etape = 'depot' | 'relecture' | 'bilan';
  let etape = $state<Etape>('depot');
  let erreur = $state('');
  let lecture = $state(false);
  let survol = $state(false);
  let texteColle = $state('');

  // ---- Ce qui est reconnu (modifiable) ----
  let fichier = $state('');
  let source = $state('');
  let entreprise = $state('');
  let forme = $state<FormeJuridique>('raison individuelle');
  let niveau = $state<Niveau>('CFC1');
  let debut = $state('');
  let fin = $state('');
  let consigne = $state('');
  type Op = { cle: number; numero: string; date: string; texte: string };
  let ops = $state<Op[]>([]);
  /** `propose` : compte proposé par le logiciel (nom proche), à confirmer tant qu'il est gardé tel quel. */
  type Poste = { cle: number; nom: string; montant: Centimes | null; compte: string | null; propose: string | null; confirme: boolean };
  const aConfirmer = (p: Poste) => !!p.compte && p.compte === p.propose && !p.confirme;
  let postes = $state<Poste[]>([]);
  let cle = 0;

  const planForme = $derived(planSelonForme(plan, forme));
  /** Comptes de bilan du plan du cours : ceux de l'année choisie, puis les autres (ajoutés à l'exercice si choisis). */
  const comptesBilan = $derived(planForme.filter((c) => c.type === 'actif' || c.type === 'passif'));
  const duNiveau = $derived(new Set(comptesDuNiveau(planForme, niveau).map((c) => c.numero)));
  const typeDe = (n: string | null) => planForme.find((c) => c.numero === n)?.type;
  const totalActif = $derived(postes.reduce((s, p) => s + (typeDe(p.compte) === 'actif' ? (p.montant ?? 0) : 0), 0));
  const totalPassif = $derived(postes.reduce((s, p) => s + (typeDe(p.compte) === 'passif' ? (p.montant ?? 0) : 0), 0));

  function charger(nom: string, texte: string) {
    const r: EnonceReconnu = analyserEnonce(texte);
    fichier = nom;
    source = texte;
    entreprise = r.entreprise;
    forme = r.formeJuridique;
    debut = dt(r.debut);
    fin = dt(r.fin);
    consigne = r.consigne.join('\n');
    ops = r.operations.map((o) => ({ cle: ++cle, numero: o.numero, date: o.date ? dt(o.date) : '', texte: o.texte }));
    const pf = planSelonForme(plan, r.formeJuridique);
    postes = r.bilan.map((p) => {
      const ra = rattacherCompte(p.nom, pf, p.cote);
      return { cle: ++cle, nom: p.nom, montant: p.centimes, compte: ra?.numero ?? null, propose: ra?.certitude === 'propose' ? ra.numero : null, confirme: ra?.certitude === 'identique' };
    });
    erreur = '';
    etape = 'relecture';
    window.scrollTo(0, 0);
  }

  async function lireFichier(nom: string, octets: Uint8Array) {
    erreur = '';
    lecture = true;
    try {
      charger(nom, await lireDocument(nom, octets));
    } catch (e) {
      erreur = e instanceof ErreurDocument ? e.message : "Le document n'a pas pu être lu.";
    } finally {
      lecture = false;
    }
  }

  async function choisir() {
    const [f] = await choisirFichiersBruts(FORMATS_ACCEPTES);
    if (f) await lireFichier(f.nom, f.octets);
  }

  async function deposer(e: DragEvent) {
    e.preventDefault();
    survol = false;
    const f = e.dataTransfer?.files?.[0];
    if (f) await lireFichier(f.name, new Uint8Array(await f.arrayBuffer()));
  }

  function analyserColle() {
    if (!texteColle.trim()) {
      erreur = "Collez d'abord le texte de l'énoncé.";
      return;
    }
    charger('texte collé', texteColle.replace(/\r\n?/g, '\n').trim());
  }

  /** Texte source découpé autour des montants reconnus, pour les surligner. */
  function morceaux(t: string): { texte: string; montant: boolean }[] {
    const r: { texte: string; montant: boolean }[] = [];
    let i = 0;
    for (const x of montantsDans(t)) {
      if (x.debut > i) r.push({ texte: t.slice(i, x.debut), montant: false });
      r.push({ texte: t.slice(x.debut, x.fin), montant: true });
      i = x.fin;
    }
    if (i < t.length) r.push({ texte: t.slice(i), montant: false });
    return r;
  }

  // ---- Étape 1 : contrôles ----
  const erreursRelecture = $derived.by(() => {
    const e: string[] = [];
    if (!entreprise.trim()) e.push("Indiquez le nom de l'entreprise.");
    const d = lireDate(debut);
    const f = lireDate(fin);
    if (!d || !f) e.push("Indiquez le début et la fin de l'exercice (JJ.MM.AAAA).");
    else if (d >= f) e.push("La fin de l'exercice doit être postérieure à son début.");
    if (!ops.length) e.push("Aucune opération : ajoutez-en au moins une (une ligne du document qui commence par un numéro devient une opération).");
    const vus = new Set<string>();
    for (const o of ops) {
      if (!o.numero.trim()) e.push('Une opération n’a pas de numéro.');
      else if (vus.has(o.numero.trim())) e.push(`Le numéro d'opération ${o.numero.trim()} figure deux fois.`);
      vus.add(o.numero.trim());
      if (!o.texte.trim()) e.push(`Opération ${o.numero} : le texte est vide.`);
      if (o.date.trim() && !lireDate(o.date, Number(fin.slice(-4)) || undefined)) e.push(`Opération ${o.numero} : la date « ${o.date} » n'est pas valide.`);
    }
    return e;
  });

  function ajouterOperation() {
    const n = Math.max(0, ...ops.map((o) => Number(o.numero) || 0)) + 1;
    ops.push({ cle: ++cle, numero: String(n), date: '', texte: '' });
  }

  function versConsigne(i: number) {
    const o = ops[i]!;
    consigne = [consigne, `${o.numero}. ${o.texte}`].filter((x) => x.trim()).join('\n');
    ops.splice(i, 1);
  }

  async function continuer() {
    if (erreursRelecture.length) return;
    etape = 'bilan';
    await tick();
    window.scrollTo(0, 0);
  }

  // ---- Étape 2 : bilan d'ouverture ----
  const erreursBilan = $derived.by(() => {
    const e: string[] = [];
    for (const p of postes) {
      if (p.montant === null || p.montant <= 0) e.push(`« ${p.nom || 'Poste sans nom'} » : indiquez un montant.`);
      if (!p.compte) e.push(`« ${p.nom || 'Poste sans nom'} » : choisissez le compte du plan du cours.`);
      else if (aConfirmer(p)) e.push(`« ${p.nom} » : confirmez le compte proposé, ou choisissez-en un autre.`);
    }
    const choisis = postes.map((p) => p.compte).filter(Boolean);
    if (new Set(choisis).size !== choisis.length) e.push('Un même compte est choisi pour deux postes : regroupez-les.');
    if (postes.length && totalActif !== totalPassif) e.push(`Le bilan d'ouverture n'est pas équilibré : actif ${m(totalActif)}, passif ${m(totalPassif)}.`);
    return e;
  });

  function creer() {
    if (erreursRelecture.length || erreursBilan.length) return;
    const d = lireDate(debut)!;
    const f = lireDate(fin)!;
    const annee = Number(f.slice(0, 4));
    const base = exerciceVierge(nouvelIdentifiant(), annee);
    const actif: Record<string, Centimes> = {};
    const passif: Record<string, Centimes> = {};
    for (const p of postes) (typeDe(p.compte) === 'actif' ? actif : passif)[p.compte!] = p.montant!;
    const ajoutes = postes.map((p) => p.compte!).filter((n) => !duNiveau.has(n));
    const ex: Exercice = {
      ...base,
      titre: entreprise.trim(),
      raisonSociale: entreprise.trim(),
      formeJuridique: forme,
      niveau,
      filiere: niveau === 'MP' ? 'MP' : 'CFC',
      debut: d,
      fin: f,
      introduction: consigne.trim(),
      operations: ops.map((o) => ({
        numero: o.numero.trim(),
        date: (o.date.trim() && lireDate(o.date, annee)) || d,
        texte: o.texte.trim(),
      })),
      ouvertureActif: actif,
      ouverturePassif: passif,
      parametres: { ...base.parametres, comptesAjoutes: [...new Set(ajoutes)].sort() },
      importe: { fichier, le: new Date().toISOString() },
    };
    enseignant.enregistrer(ex);
    enseignant.edition = ex.id;
    fermer();
  }
</script>

<section class="carte import" aria-labelledby="titre-import">
  <header>
    <h2 id="titre-import">
      {etape === 'depot' ? 'Importer un énoncé' : etape === 'relecture' ? `Relire · ${fichier}` : "Relire · bilan d'ouverture"}
    </h2>
    {#if etape !== 'depot'}<span class="discret petit">Étape {etape === 'relecture' ? 1 : 2} sur 2</span>{/if}
    <button class="btn" onclick={fermer}>Fermer</button>
  </header>

  {#if etape === 'depot'}
    <div class="corps-carte depot">
      <div
        class="zone-depot"
        class:survol
        role="region"
        aria-label="Déposer le document"
        ondragover={(e) => { e.preventDefault(); survol = true; }}
        ondragleave={() => (survol = false)}
        ondrop={deposer}
      >
        <b>Déposez le document ici</b>
        <span class="discret">PDF avec texte · Word (.docx) · LibreOffice (.odt) · texte (.txt)</span>
        <button class="btn" disabled={lecture} onclick={choisir}>{lecture ? 'Lecture…' : 'Choisir un fichier…'}</button>
      </div>
      <label class="coller">
        <span><b>Ou collez le texte de l'énoncé</b></span>
        <textarea class="champ" rows="7" bind:value={texteColle} placeholder="Collez ici le texte copié depuis un document, une page web ou une photo…"></textarea>
      </label>
      <div><button class="btn btn-principal" onclick={analyserColle}>Analyser le texte collé</button></div>
      {#if erreur}<p class="message avert" role="alert">{erreur}</p>{/if}
      <p class="message information">
        Le document est lu dans ce navigateur : il n'est envoyé nulle part. L'exercice créé reste dans vos exercices et dans
        les fichiers que vous distribuez, jamais sur le site public.
      </p>
    </div>
  {:else if etape === 'relecture'}
    <div class="corps-carte">
      <div class="deux">
        <section class="source" aria-label="Texte du document">
          <h3>Texte du document</h3>
          <!-- Zone qui défile : atteignable au clavier (règle WCAG scrollable-region-focusable). -->
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <div class="texte-source" tabindex="0">{#each morceaux(source) as p}{#if p.montant}<mark>{p.texte}</mark>{:else}{p.texte}{/if}{/each}</div>
        </section>
        <section aria-label="Ce qui est reconnu">
          <h3>Reconnu</h3>
          <div class="grille">
            <label class="large"><span>Entreprise</span><input class="champ" bind:value={entreprise} /></label>
            <label><span>Forme juridique</span>
              <select class="champ" bind:value={forme}><option value="raison individuelle">Raison individuelle</option><option value="Sàrl">Sàrl</option><option value="SA">SA</option></select>
            </label>
            <label><span>Année de l'élève</span>
              <select class="champ" bind:value={niveau}>{#each ['CFC1', 'CFC2', 'MP'] as const as n}<option value={n}>{LIBELLES_ANNEE[n]}</option>{/each}</select>
            </label>
            <label><span>Début de l'exercice</span><input class="champ num" bind:value={debut} placeholder="JJ.MM.AAAA" /></label>
            <label><span>Fin de l'exercice</span><input class="champ num" bind:value={fin} placeholder="JJ.MM.AAAA" /></label>
            <label class="large"><span>Introduction et consigne</span><textarea class="champ" rows="3" bind:value={consigne}></textarea>
              <small class="discret">Les lignes qui ne sont ni une opération ni un poste du bilan sont placées ici.</small></label>
          </div>
        </section>
      </div>
      <h3 class="titre-ops">Opérations ({ops.length})</h3>
      <table class="ops">
        <thead><tr><th>N°</th><th>Date</th><th>Opération</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {#each ops as o, i (o.cle)}
            <tr>
              <td><input class="champ num numero" aria-label={`Numéro de l'opération ${i + 1}`} bind:value={o.numero} /></td>
              <td><input class="champ num date" aria-label={`Date de l'opération ${o.numero}`} placeholder="JJ.MM" bind:value={o.date} /></td>
              <td><textarea class="champ" rows="2" aria-label={`Texte de l'opération ${o.numero}`} bind:value={o.texte}></textarea></td>
              <td class="actions-op">
                <button class="btn-lien" onclick={() => versConsigne(i)}>Vers la consigne</button>
                <button class="btn-lien" aria-label={`Retirer l'opération ${o.numero}`} onclick={() => ops.splice(i, 1)}>Retirer</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <button class="btn" onclick={ajouterOperation}>Ajouter une opération</button>
      <p class="discret petit">Une opération sans date reçoit le début de l'exercice. Le texte reste celui du document ; vous pouvez le corriger ici.</p>
      {#if erreursRelecture.length}<div class="alerte" role="status"><ul>{#each erreursRelecture as e}<li>{e}</li>{/each}</ul></div>{/if}
      <div class="pied">
        <button class="btn" onclick={() => (etape = 'depot')}>Recommencer</button>
        <button class="btn btn-principal" disabled={erreursRelecture.length > 0} onclick={continuer}>Continuer : bilan d'ouverture<span class="fleche" aria-hidden="true">→</span></button>
      </div>
    </div>
  {:else}
    <div class="corps-carte">
      <p class="discret">
        Rattachez chaque poste à un compte du plan du cours. Nom identique : rattaché d'office. Nom proche : proposé, à
        confirmer. Aucun compte n'est créé ; un compte hors de l'année choisie ({LIBELLES_ANNEE[niveau]}) est ajouté à l'exercice.
      </p>
      <table class="postes">
        <thead><tr><th>Dans le document</th><th class="montant">Montant</th><th>Compte du plan du cours</th><th>État</th><th><span class="sr-only">Retirer</span></th></tr></thead>
        <tbody>
          {#each postes as p, i (p.cle)}
            <tr>
              <td><input class="champ" aria-label={`Nom du poste ${i + 1}`} bind:value={p.nom} /></td>
              <td class="t-montant"><ChampMontant id={`imp-m-${p.cle}`} libelle={`Montant, ${p.nom}`} bind:valeur={p.montant} /></td>
              <td>
                <ChampCompte id={`imp-c-${p.cle}`} libelle={`Compte, ${p.nom}`} comptes={comptesBilan} bind:valeur={p.compte} />
                {#if p.compte && !duNiveau.has(p.compte)}<small class="discret">hors de l'année choisie : ajouté à l'exercice</small>{/if}
              </td>
              <td>
                {#if !p.compte}<span class="etat a-choisir">À choisir</span>
                {:else if aConfirmer(p)}<span class="etat propose">Proposé</span> <button class="btn btn-petit" aria-label={`Confirmer le compte proposé pour ${p.nom}`} onclick={() => (p.confirme = true)}>Confirmer</button>
                {:else}<span class="etat ok">Rattaché</span>{/if}
              </td>
              <td><button class="btn-lien" aria-label={`Retirer le poste ${p.nom}`} onclick={() => postes.splice(i, 1)}>×</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <button class="btn" onclick={() => postes.push({ cle: ++cle, nom: '', montant: null, compte: null, propose: null, confirme: true })}>Ajouter un poste</button>
      {#if !postes.length}<p class="discret">Aucun bilan d'ouverture trouvé. Ajoutez les postes, ou continuez sans bilan d'ouverture : vous pourrez le saisir dans l'éditeur.</p>{/if}
      {#if postes.length}
        <p class:ok-texte={totalActif === totalPassif} class="totaux num">Actif {m(totalActif)} · Passif {m(totalPassif)}{totalActif === totalPassif ? ' · le bilan d’ouverture est équilibré.' : ''}</p>
      {/if}
      {#if erreursBilan.length}<div class="alerte" role="status"><ul>{#each erreursBilan as e}<li>{e}</li>{/each}</ul></div>{/if}
      <div class="pied">
        <button class="btn" onclick={() => (etape = 'relecture')}>Retour aux opérations</button>
        <button class="btn btn-principal" disabled={erreursBilan.length > 0} onclick={creer}>Créer l'exercice</button>
      </div>
    </div>
  {/if}
</section>

<style>
  .import { margin-bottom: var(--e-4); }
  .import > header { display: flex; align-items: center; gap: var(--e-3); padding: 14px 18px; border-bottom: 1px solid var(--c-bordure-3); flex-wrap: wrap; }
  .import > header h2 { margin: 0; flex: 1; }
  .corps-carte { display: flex; flex-direction: column; gap: var(--e-3); }
  .petit { font-size: var(--t-13); }
  .zone-depot { border: 2px dashed var(--c-bordure); border-radius: var(--r-3); padding: var(--e-6) var(--e-4); display: flex; flex-direction: column; align-items: center; gap: var(--e-2); text-align: center; }
  .zone-depot.survol { border-color: var(--c-accent); background: var(--c-orange-doux); }
  .coller { display: flex; flex-direction: column; gap: 4px; }
  .coller textarea, .grille textarea, .ops textarea { font: inherit; width: 100%; }
  .deux { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--e-4); align-items: start; }
  h3 { margin: 0 0 var(--e-2); font-size: var(--t-15); color: var(--c-encre); }
  .texte-source { white-space: pre-wrap; font-size: var(--t-14); max-height: 480px; overflow-y: auto; border: 1px solid var(--c-bordure-2); border-radius: var(--r-2); padding: var(--e-3); background: var(--c-fond-tete); }
  mark { background: var(--c-avert-fond); color: inherit; padding: 0 2px; border-radius: 2px; }
  .grille { display: grid; grid-template-columns: 1fr 1fr; gap: var(--e-3); }
  .grille label { display: flex; flex-direction: column; gap: 4px; font-size: var(--t-13); font-weight: 600; }
  .grille .large { grid-column: 1 / -1; }
  .grille small { font-weight: normal; }
  .titre-ops { margin-top: var(--e-3); }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: var(--t-13); color: var(--c-texte-2); padding: 6px 8px; background: var(--c-fond-tete); }
  td { padding: 4px 8px; vertical-align: top; border-bottom: 1px solid var(--c-bordure-3); }
  .numero { width: 64px; }
  .date { width: 100px; }
  .actions-op { white-space: nowrap; }
  .actions-op .btn-lien { display: block; }
  .postes td { vertical-align: middle; }
  .t-montant { width: 150px; }
  .etat { font-size: var(--t-12); font-weight: 700; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
  .etat.ok { background: var(--c-succes-fond); color: var(--c-succes); }
  .etat.propose { background: var(--c-avert-fond); color: var(--c-avert); }
  .etat.a-choisir { background: var(--c-erreur-fond); color: var(--c-erreur); }
  .totaux { margin: 0; font-weight: 600; }
  .ok-texte { color: var(--c-succes); }
  .pied { display: flex; justify-content: space-between; gap: var(--e-3); flex-wrap: wrap; }
  @media (max-width: 860px) {
    .deux, .grille { grid-template-columns: minmax(0, 1fr); }
    .ops thead, .postes thead { display: none; }
    .ops tr, .postes tr { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 8px 0; border-bottom: 1px solid var(--c-bordure-2); }
    .ops td, .postes td { border: none; padding: 2px 4px; }
    .ops td:nth-child(3), .postes td:first-child, .postes td:nth-child(3) { grid-column: 1 / -1; }
    .t-montant { width: auto; }
  }
</style>
