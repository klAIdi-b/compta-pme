<script lang="ts">
  import { triTermine } from '../engine/tri';
  import { dialogue } from './dialogue.svelte';
  import Dialogue from './composants/Dialogue.svelte';
  import { tick } from 'svelte';
  import { etat, type Vue } from './etat.svelte';
  import { difficulteDe, LIBELLES_MODE, LIBELLES_PARCOURS, parcoursDe } from '../engine/exercice';
  import { enseignant } from './enseignant.svelte';
  import { nomFichier, statutExport } from '../io/fichiers';
  import { exporterMaCopie } from './export-copie.svelte';
  import { identite } from './identite.svelte';
  import IdentiteExport from './composants/IdentiteExport.svelte';
  import { telechargerBlob } from './fichiers-navigateur';
  import Differe from './composants/Differe.svelte';
  import { simulationEleve } from './simulation-eleve.svelte';
  import AvancementEntete from './composants/AvancementEntete.svelte';
  import Icone from './composants/Icone.svelte';
  import ChoixTheme from './composants/ChoixTheme.svelte';
  import Marque from './composants/Marque.svelte';
  import { vueEleve } from './modes';
  import { avecParcours, etapesParcours, etatJournal, rangParcours } from './parcours';
  import { avancementSession, avecCorrection, ficheOuvertureFaite } from './avancement';
  import { lireMenu, menuEnIcones } from './disposition';
  import { estBoucle } from '../engine/closing';
  import { dossierDeLEnonce } from '../engine/cloture';
  import { dateHeure, periode } from './format';
  import SuiviSorties from './composants/SuiviSorties.svelte';
  import AlerteSorties from './composants/AlerteSorties.svelte';
  import { marquerExport, sortiesSuivies } from './sorties';
  import { dureeLisible, resumeSorties, totalSecondes } from '../engine/sorties';
  import Accueil from './vues/Accueil.svelte';

  // Rubriques du logiciel chargées à la demande (24.11.2026) : la page d'accueil n'a pas à télécharger le journal et
  // les états. Dès qu'un exercice est ouvert, elles sont chargées d'avance, pendant un temps mort : passer de l'une
  // à l'autre reste immédiat. Hors ligne, le service worker les a déjà en cache.
  const VUES_BASE = {
    tableau: () => import('./vues/TableauDeBord.svelte'),
    journal: () => import('./vues/Journal.svelte'),
    comptes: () => import('./vues/Comptes.svelte'),
    grandlivre: () => import('./vues/GrandLivre.svelte'),
    balance: () => import('./vues/Balance.svelte'),
    bilan: () => import('./vues/Bilan.svelte'),
    resultat: () => import('./vues/CompteResultat.svelte'),
    bouclement: () => import('./vues/Bouclement.svelte'),
  };
  let prechargees = false;
  $effect(() => {
    if (!etat.session || prechargees) return;
    prechargees = true;
    const lancer = () => Object.values(VUES_BASE).forEach((charger) => charger().catch(() => {}));
    if ('requestIdleCallback' in window) window.requestIdleCallback(lancer, { timeout: 2000 });
    else setTimeout(lancer, 300);
  });
  import Visite from './composants/Visite.svelte';
  import EtapeSuivante from './composants/EtapeSuivante.svelte';
  import Palette from './composants/Palette.svelte';

  /** Palette de commandes (phase V4) : Ctrl + K ou Cmd + K dans un dossier, loupe de l'en-tête sur téléphone. */
  let paletteOuverte = $state(false);

  const statut = $derived(
    etat.genre === 'travail' && etat.session
      ? statutExport(dossierDeLEnonce(etat.session.exercice, etat.session.dossier, etat.session.archives).dossier, $state.snapshot(etat.session.fiches), etat.session.dernierExport)
      : 'vide',
  );
  const heureExport = $derived(
    etat.session?.dernierExport
      ? dateHeure(etat.session.dernierExport.le)
      : '',
  );

  let pdfEnCours = $state(false);
  async function exporterPdf() {
    const s = etat.session!;
    if (!(await identite.assurer())) return;
    pdfEnCours = true;
    try {
      const { genererPdfCopie } = await import('../pdf/copie');
      const nom = nomFichier([s.eleve.nom, s.eleve.prenom, s.eleve.classe, s.exercice.titre], '.pdf');
      const pdf = await genererPdfCopie(s.eleve, s.exercice, dossierDeLEnonce(s.exercice, s.dossier, s.archives).dossier, nom);
      if (sortiesSuivies(s, etat.genre)) marquerExport();
      telechargerBlob(nom, pdf);
    } catch {
      dialogue.informer("Le PDF n'a pas pu être créé", ['Vérifiez votre connexion lors du premier export, puis réessayez.']);
    } finally {
      pdfEnCours = false;
    }
  }

  function fermerApercu() {
    etat.fermerApercu();
    enseignant.ouvert = true;
  }

  async function terminerCorrige(garder: boolean) {
    if (!garder && !(await dialogue.demander({ titre: 'Abandonner la saisie du corrigé ?', texte: ['Les modifications seront perdues.'], confirmer: 'Abandonner', annuler: 'Continuer la saisie', danger: true }))) return;
    const r = etat.fermerCorrige(garder);
    if (r) {
      const ex = enseignant.trouver(r.exerciceId);
      if (ex) enseignant.enregistrer({ ...ex, corrige: r.corrige });
      enseignant.edition = r.exerciceId;
    }
    enseignant.ouvert = true;
  }

  /** Écran affiché (machine à états explicite : src/ui/modes.ts). */
  const ecran = $derived(etat.ecran(enseignant.ouvert));

  type Entree = { vue: Vue; libelle: string; fait?: boolean; compte?: string };
  /** `plus` : rubrique repliée sous le bouton « Plus » (allègement du 24.12.2026). */
  type Rubrique = { titre: string | null; entrees: Entree[]; plus?: boolean };

  /**
   * Barre latérale allégée (audit de l'écran d'exercice, 24.12.2026) : la mission, les étapes de l'exercice dans l'ordre
   * du cours, ce qu'on consulte pendant le travail, et le reste sous « Plus ». Les étapes sont cochées une fois faites.
   */
  const journalTermine = $derived.by(() => {
    const s = etat.session;
    if (!s || !vueEleve(etat.genre)) return false;
    const a = avancementSession(s);
    return !!a && etatJournal(a, avecCorrection(s) && !etat.verrouille).termine;
  });
  const avancementJournal = $derived(etat.session && vueEleve(etat.genre) ? avancementSession(etat.session) : null);
  const etapesApres = $derived(etat.session ? etapesParcours(etat.exercice, etat.fonctions) : []);
  const rangAtteint = $derived(etat.etapeParcours ? rangParcours(etapesApres, etat.etapeParcours) : 0);
  const boucleFait = $derived(!!etat.session && etat.dossier.ecritures.length > 0 && estBoucle(etat.dossier));
  /**
   * Exercice sans journal (fiche seule : bilan d'ouverture, budget, facturation) : seules les vues du menu s'ouvrent.
   * Les comptes, le journal ou le bilan, atteints par l'adresse ou la palette, montreraient les montants à trouver
   * (bilan à partir d'inventaires, 01.12.2026) : retour à « Votre mission ».
   */
  const sansJournal = $derived(!!etat.session && etat.exercice.operations.length === 0 && !(etat.exercice.ecrituresAutomatiques ?? []).length && !etat.exercice.papier);
  /**
   * Boîte de pièces à trier (« Comme en entreprise », 01.12.2026) : tant que le tri n'est pas terminé, le journal et
   * les comptes restent fermés (ils montreraient quelles pièces sont retenues).
   */
  const triAFaire = $derived(
    !!etat.session && vueEleve(etat.genre) && !!etat.exercice.parametres.tri?.length &&
      !triTermine(etat.exercice.parametres.tri, etat.session.fiches.tri, avecCorrection(etat.session) && !etat.verrouille),
  );
  const libelleFicheTri = $derived(etat.session && etat.exercice.parametres.genreTri === 'factures' ? 'Contrôle des factures' : 'Tri des pièces');
  $effect(() => {
    if ((sansJournal || triAFaire) && !rubriques.some((r) => r.entrees.some((e) => e.vue === etat.vue))) etat.aller('tableau');
  });
  const rubriques = $derived.by((): Rubrique[] => {
    const f = etat.session ? etat.fonctions : new Set();
    const saisies = (etat.session?.dossier.ecritures.length ?? 0) > 0;
    /** Une étape du parcours est cochée quand elle est faite ; une rubrique hors parcours ne l'est jamais. */
    const entree = (vue: Vue, libelle: string): Entree => {
      const rang = rangParcours(etapesApres, vue);
      const fait = rang > 0 && journalTermine && (vue === 'bouclement' ? boucleFait : rangAtteint > rang);
      return { vue, libelle, fait };
    };
    const outils: Entree[] = [
      ...(f.has('tva') ? [{ vue: 'tva' as Vue, libelle: 'TVA' }] : []),
      ...(f.has('salaire') ? [{ vue: 'salaire' as Vue, libelle: 'Décompte de salaire' }] : []),
      ...(f.has('facturation') ? [{ vue: 'facturation' as Vue, libelle: 'Facturation' }] : []),
      ...(f.has('budget') ? [{ vue: 'budget' as Vue, libelle: 'Budget' }] : []),
      // Évaluation en cours : la théorie est fermée (02.12.2026).
      ...(etat.coursBloque ? [] : [{ vue: 'theorie' as Vue, libelle: 'Théorie' }]),
    ];
    const comptesT: Entree = { vue: 'comptes', libelle: 'Comptes en T' };
    const cloture: Entree = { vue: 'cloture', libelle: "Clôture de l'exercice" };
    const grandLivre: Entree = { vue: 'grandlivre', libelle: 'Grand livre' };
    /** Une année est clôturée : la clôture sert (consulter, annuler l'ouverture), elle sort de « Plus ». */
    const anneeCloturee = !!etat.session?.archives.length;
    // Énoncé papier : le bilan d'ouverture puis le journal, sans parcours (pas d'opérations dans le logiciel).
    if (etat.session && etat.exercice.papier) {
      const ouvertureFaite = Object.keys(etat.exercice.ouvertureActif).length > 0;
      return [
        { titre: null, entrees: [{ vue: 'tableau', libelle: 'Votre mission' }] },
        { titre: 'Étapes', entrees: [{ vue: 'ouverture', libelle: "Bilan d'ouverture", fait: ouvertureFaite }, { vue: 'journal', libelle: 'Journal', compte: saisies ? `${new Set(etat.dossier.ecritures.map((e) => e.piece)).size} pièces` : undefined }, { vue: 'balance', libelle: 'Balance' }, { vue: 'resultat', libelle: 'Compte de résultat' }, { vue: 'bilan', libelle: 'Bilan' }, { vue: 'bouclement', libelle: 'Bouclement' }, ...(anneeCloturee ? [cloture] : [])] },
        { titre: 'Consulter', entrees: [comptesT, ...outils] },
        { titre: null, plus: true, entrees: [grandLivre, ...(anneeCloturee ? [] : [cloture])] },
      ];
    }
    // Pièces à trier d'abord : la mission, la fiche de tri et les outils seulement.
    if (triAFaire) {
      return [{ titre: null, entrees: [{ vue: 'tableau', libelle: 'Votre mission' }] }, { titre: 'Fiches', entrees: [{ vue: 'tri', libelle: libelleFicheTri }] }, { titre: 'Outils', entrees: outils }];
    }
    // Exercice sans journal (fiche seule : budget, facturation, bilan d'ouverture) : la mission, puis les fiches.
    if (etat.session && etat.exercice.operations.length === 0) {
      const fiches: Entree[] = f.has('bilanOuverture') ? [{ vue: 'bilanOuverture', libelle: "Bilan d'ouverture" }] : [];
      return [{ titre: null, entrees: [{ vue: 'tableau', libelle: 'Votre mission' }] }, ...(fiches.length ? [{ titre: 'Fiches', entrees: fiches }] : []), { titre: 'Outils', entrees: outils }];
    }
    const a = avancementJournal;
    const horsParcours: Entree[] = [];
    if (!etapesApres.some((e) => e.vue === 'resultat')) horsParcours.push({ vue: 'resultat', libelle: 'Compte de résultat' });
    if (!etapesApres.some((e) => e.vue === 'bouclement')) horsParcours.push({ vue: 'bouclement', libelle: 'Bouclement' });
    return [
      { titre: null, entrees: [{ vue: 'tableau', libelle: 'Votre mission', fait: saisies }] },
      {
        titre: 'Étapes',
        entrees: [
          ...(f.has('tri') ? [{ vue: 'tri' as Vue, libelle: libelleFicheTri, fait: true }] : []),
          ...(f.has('bilanOuverture') ? [{ vue: 'bilanOuverture' as Vue, libelle: "Bilan d'ouverture", fait: ficheOuvertureFaite(etat.session!) }] : []),
          { vue: 'journal', libelle: 'Journal', fait: journalTermine },
          ...etapesApres.map((e) => entree(e.vue, e.libelle)),
          ...(anneeCloturee ? [cloture] : []),
        ],
      },
      { titre: 'Consulter', entrees: [comptesT, ...outils] },
      { titre: null, plus: true, entrees: [grandLivre, ...horsParcours, ...(anneeCloturee ? [] : [cloture])] },
    ];
  });
  /** « Plus » : le choix de l'élève est retenu ; ouvert d'office quand la rubrique affichée s'y trouve. */
  let plusOuvert = $state(etat.prefs.menuPlus === true);
  const vueDansPlus = $derived(rubriques.some((r) => r.plus && r.entrees.some((e) => e.vue === etat.vue)));
  $effect(() => {
    if (vueDansPlus) plusOuvert = true;
  });
  const avecPlus = $derived(rubriques.some((r) => r.plus));
  function basculerPlus() {
    plusOuvert = !plusOuvert;
    etat.prefs.menuPlus = plusOuvert;
  }
  /** Menu de navigation sur téléphone et petite tablette : ouvert par le bouton « Menu », refermé après un choix. */
  let menuOuvert = $state(false);
  let boutonMenu = $state<HTMLButtonElement | null>(null);
  let navigation = $state<HTMLElement | null>(null);
  /** Ouverture : le focus entre dans le menu (rubrique en cours) ; fermeture : il revient au bouton « Menu ». */
  async function basculerMenu(ouvrir: boolean, rendreFocus = true) {
    if (menuOuvert === ouvrir) return;
    menuOuvert = ouvrir;
    await tick();
    if (ouvrir) (navigation?.querySelector<HTMLElement>('[aria-current="page"]') ?? navigation?.querySelector<HTMLElement>('a'))?.focus();
    else if (rendreFocus) boutonMenu?.focus();
  }
  /**
   * Menu en icônes (11.12.2026, maquette `exercice-disposition.html`, proposition A) : par défaut entre 1440 et 1599 px,
   * ou sur choix de l'élève (préférence `menu`, lue de façon tolérante). Déplié, il passe par-dessus le contenu, comme le
   * menu du téléphone : Échap le referme, le focus revient au bouton, le contenu est inerte.
   */
  let largeurFenetre = $state(typeof window === 'undefined' ? 1366 : window.innerWidth);
  $effect(() => {
    const maj = () => (largeurFenetre = window.innerWidth);
    window.addEventListener('resize', maj);
    return () => window.removeEventListener('resize', maj);
  });
  const enIcones = $derived(menuEnIcones(lireMenu(etat.prefs.menu), largeurFenetre, etat.vue === 'journal' && !!etat.session?.exercice.operations.some((o) => o.piece)));
  let railOuvert = $state(false);
  let boutonPlier = $state<HTMLButtonElement | null>(null);
  $effect(() => {
    if (!enIcones) railOuvert = false;
  });
  async function basculerRail(ouvrir: boolean, rendreFocus = true) {
    if (railOuvert === ouvrir) return;
    railOuvert = ouvrir;
    bulle = null;
    await tick();
    if (ouvrir) (navigation?.querySelector<HTMLElement>('[aria-current="page"]') ?? navigation?.querySelector<HTMLElement>('a'))?.focus();
    else if (rendreFocus) boutonPlier?.focus();
  }
  /** « Replier le menu » : menu complet → en icônes (retenu) ; en icônes → déplié par-dessus ; déplié → refermé. */
  function plierMenu() {
    if (enIcones) basculerRail(!railOuvert);
    else {
      etat.prefs.menu = 'replie';
      tick().then(() => boutonPlier?.focus());
    }
  }
  /** « Garder le menu déplié » : le menu complet revient à toutes les largeurs d'ordinateur (retenu). */
  async function garderDeplie() {
    etat.prefs.menu = 'deplie';
    railOuvert = false;
    await tick();
    boutonPlier?.focus();
  }
  /** Infobulle des icônes (survol et focus), seulement quand le menu est en icônes ; Échap la ferme. */
  let bulle = $state<{ texte: string; x: number; y: number } | null>(null);
  function montrerBulle(ev: Event) {
    if (!enIcones || railOuvert) return;
    const el = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-bulle]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    bulle = { texte: el.dataset.bulle ?? '', x: r.right + 8, y: r.top + r.height / 2 };
  }
  /** Un choix fait dans le menu déplié par-dessus le referme (sans reprendre le focus). */
  function choixDansMenu(ev: MouseEvent) {
    if (!railOuvert) return;
    const el = (ev.target as HTMLElement | null)?.closest('a, .action-lateral');
    if (el && !el.closest('.choix-theme')) basculerRail(false, false);
  }
  function toucheGlobale(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && etat.session && ecran === 'logiciel') {
      e.preventDefault();
      paletteOuverte = !paletteOuverte;
      return;
    }
    if (e.key === 'Escape' && bulle) bulle = null;
    if (e.key === 'Escape' && menuOuvert) {
      e.preventDefault();
      basculerMenu(false);
    } else if (e.key === 'Escape' && railOuvert && !e.defaultPrevented) {
      e.preventDefault();
      basculerRail(false);
    }
  }
  // Fenêtre élargie pendant que le menu est ouvert (tablette tournée) : le menu redevient la barre latérale.
  $effect(() => {
    const large = window.matchMedia('(min-width: 901px)');
    const fermer = () => { if (large.matches) menuOuvert = false; };
    large.addEventListener('change', fermer);
    return () => large.removeEventListener('change', fermer);
  });
  /** Libellé de la rubrique affichée, pour le fil d'Ariane de l'en-tête. */
  const libelleVue = $derived(rubriques.flatMap((r) => r.entrees).find((e) => e.vue === etat.vue)?.libelle ?? '');
  /** Surtitre de la vue (charte du 10.12.2026), en étiquette penchée ; ni pour la mission, ni pour le journal (place à la saisie), ni pour les outils. */
  const SURTITRES: Partial<Record<Vue, string>> = {
    comptes: 'Comptes', grandlivre: 'Comptes', balance: 'Comptes', resultat: 'États financiers', bilan: 'États financiers', bouclement: 'Clôture', cloture: 'Clôture',
    tri: 'Fiches', bilanOuverture: 'Fiches', ouverture: 'Saisie', margeBrute: 'Fiches', echelle: 'Fiches', degres: 'Fiches', repartition: 'Fiches', flux: 'Fiches', analyse: 'Fiches', seuil: 'Fiches',
  };
  const surtitre = $derived(SURTITRES[etat.vue] ?? null);
</script>

<svelte:window onkeydown={toucheGlobale} />
<Dialogue />
{#if identite.demande}<IdentiteExport />{/if}
<!-- Évaluation : le suivi des sorties continue sur l'accueil, la théorie, Apprendre et le guide. -->
{#if sortiesSuivies(etat.session, etat.genre)}<SuiviSorties />{/if}

{#if ecran === 'guide' && etat.guide}
  <Differe charger={() => import('./vues/Guide.svelte')} props={{ partie: etat.guide, onFermer: () => (etat.guide = null) }} />
{:else if ecran === 'apprendre'}
  <Differe charger={() => import('./vues/Apprendre.svelte')} props={{}} />
{:else if ecran === 'enseignant'}
  <Differe charger={() => import('./vues/EspaceEnseignant.svelte')} props={{}} />
{:else if simulationEleve.enLigne}
  <Differe charger={() => import('./vues/simulation/RejoindreEnLigne.svelte')} props={{}} />
{:else if simulationEleve.situation}
  <Differe charger={() => import('./vues/simulation/SituationEleve.svelte')} props={{}} />
{:else if ecran === 'accueil' || !etat.session}
  <Accueil />
{:else}
  {@const s = etat.session}
  {@const genre = etat.genre}
  <a class="lien-evitement" href="#contenu-principal">Aller au contenu</a>
  <div class="app" class:rail={enIcones} class:rail-ouvert={railOuvert}>
    <header class="entete" data-visite="entete">
      <button class="bouton-menu" bind:this={boutonMenu} aria-expanded={menuOuvert} aria-controls="navigation-principale" onclick={() => basculerMenu(!menuOuvert)}>
        <span class="trait" aria-hidden="true"></span><span class="sr-only">Menu</span>
      </button>
      {#if genre === 'travail'}
        <button class="logo logo-bouton" title="Retour à la page d'accueil" onclick={() => etat.allerAccueil()}>
          <Marque />
        </button>
      {:else}
        <div class="logo"><Marque /></div>
      {/if}
      <div class="dossier">
        {#if genre === 'travail'}<button class="vers-dossiers" onclick={() => etat.ouvrirRubrique('dossiers')}>Mes dossiers<span class="chevron" aria-hidden="true">›</span></button>{/if}
        <strong>{s.dossier.raisonSociale}</strong>
        <span class="fil" aria-hidden="true">/ {libelleVue}</span>
        <span class="meta">{s.dossier.formeJuridique === 'raison individuelle' ? 'Raison individuelle' : s.dossier.formeJuridique}</span>
        <span class="meta">Exercice {periode(s.dossier.debut, s.dossier.fin)}</span>
        <span class="badge badge-niveau" title={`Année de formation · niveau de difficulté ${difficulteDe(s.exercice)}`}>{LIBELLES_PARCOURS[parcoursDe(s.exercice)]}</span>
        <span class="badge badge-mode" class:corrige={genre === 'corrige'} title="Mode">
          {genre === 'corrige' ? 'Saisie du corrigé' : s.exercice.papier ? (s.exercice.mode === 'evaluation' ? 'Énoncé papier · Évaluation' : 'Énoncé papier') : LIBELLES_MODE[s.exercice.mode]}
        </span>
      </div>
      {#if sortiesSuivies(s, genre)}<span class="badge badge-sorties" class:avec={!!s.sorties?.length} title={`Sorties de la page pendant l'évaluation (notées dans votre copie) : ${resumeSorties(s.sorties ?? []).toLowerCase()}`}>Sorties : {s.sorties?.length ?? 0}{#if s.sorties?.length}<span class="duree-sorties"> · {dureeLisible(totalSecondes(s.sorties))}</span>{/if}</span>{/if}
      <button class="loupe" aria-label="Rechercher : rubrique, compte, pièce ou action (Ctrl + K)" title="Rechercher (Ctrl + K)" onclick={() => (paletteOuverte = true)}><span aria-hidden="true">⌕</span></button>
      {#if vueEleve(genre)}<AvancementEntete />{/if}
      {#if vueEleve(genre) && s.eleve.prenom}
        <div class="eleve" title={`${s.eleve.prenom} ${s.eleve.nom} · ${s.eleve.classe}`}>
          <span class="initiales" aria-hidden="true">{(s.eleve.prenom[0] ?? '') + (s.eleve.nom[0] ?? '')}</span>
          <span class="nom-eleve">{s.eleve.prenom} {s.eleve.nom} · {s.eleve.classe}</span>
        </div>
      {/if}
    </header>

    {#if menuOuvert || railOuvert}<button class="voile-menu" aria-label="Fermer le menu" tabindex="-1" onclick={() => (menuOuvert ? basculerMenu(false) : basculerRail(false))}></button>{/if}
    <!-- Survol et focus : infobulles du menu en icônes ; clic : un choix referme le menu déplié par-dessus. -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events, a11y_mouse_events_have_key_events -->
    <nav
      class="lateral"
      class:ouvert={menuOuvert}
      bind:this={navigation}
      id="navigation-principale"
      aria-label="Navigation"
      data-visite="navigation"
      onpointerover={montrerBulle}
      onpointerleave={() => (bulle = null)}
      onfocusin={montrerBulle}
      onfocusout={() => (bulle = null)}
      onscroll={() => (bulle = null)}
      onclick={choixDansMenu}
    >
      <div class="plier-actions">
        <button
          type="button"
          class="bouton-plier"
          bind:this={boutonPlier}
          aria-expanded={!enIcones || railOuvert}
          aria-controls="navigation-principale"
          data-bulle={enIcones && !railOuvert ? 'Déplier le menu' : undefined}
          onclick={plierMenu}
        ><Icone nom={enIcones && !railOuvert ? 'deplier' : 'plier'} /><span class="txt">{enIcones && !railOuvert ? 'Déplier le menu' : 'Replier le menu'}</span></button>
        {#if railOuvert}<button type="button" class="bouton-plier garder" onclick={garderDeplie}><Icone nom="epingle" /><span class="txt">Garder le menu déplié</span></button>{/if}
      </div>
      {#if s.archives.length}
        <label class="annee-lateral">
          <span>Exercice comptable</span>
          <select value={etat.anneeConsultee ?? ''} onchange={(ev) => (etat.anneeConsultee = (ev.currentTarget as HTMLSelectElement).value || null)}>
            {#each s.archives as a (a.debut)}<option value={a.debut}>{a.fin.slice(0, 4)} · clôturé</option>{/each}
            <option value="">{s.dossier.fin.slice(0, 4)} · en cours</option>
          </select>
        </label>
      {/if}
      {#snippet lien(e: Entree)}
          <a
            href={`#${e.vue}`}
            class:actif={etat.vue === e.vue}
            class:fait={e.fait}
            aria-current={etat.vue === e.vue ? 'page' : undefined}
            onclick={(ev) => {
              ev.preventDefault();
              basculerMenu(false, false);
              etat.aller(e.vue);
            }}
            data-bulle={`${e.libelle}${e.compte ? `, ${e.compte}` : ''}${e.fait ? ' (fait)' : ''}`}
            ><Icone nom={e.vue} /><span class="libelle">{e.libelle}</span>{#if e.compte}<span class="compte num">{e.compte}</span><span class="pastille num" aria-hidden="true">{e.compte.split(/[ /]/)[0]}</span>{/if}{#if e.fait}<span class="coche" aria-hidden="true">✓</span><span class="sr-only"> (fait)</span>{/if}</a
          >
      {/snippet}
      {#each rubriques as r}
        {#if r.plus}
          <button type="button" class="ouvre-plus" aria-expanded={plusOuvert} aria-controls="menu-plus" data-bulle="Plus" onclick={basculerPlus}
            ><Icone nom="plus" /><span class="txt">Plus</span><svg class="chevron-plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
          <div id="menu-plus" class="menu-plus" hidden={!plusOuvert}>
            {#each r.entrees as e}{@render lien(e)}{/each}
            {#if genre === 'travail'}
              <button class="action-lateral discrete" data-bulle="Mes dossiers" onclick={() => { basculerMenu(false, false); etat.ouvrirRubrique('dossiers'); }}><Icone nom="dossiers" /><span class="txt">Mes dossiers</span></button>
              {#if !etat.coursBloque}<button class="action-lateral discrete" data-bulle="Cours : apprendre pas à pas" onclick={() => etat.ouvrirRubrique('apprendre')}><Icone nom="cours" /><span class="txt">Cours : apprendre pas à pas</span></button>{/if}
            {/if}
            <ChoixTheme surEncre />
          </div>
        {:else}
          {#if r.titre}<div class="rubrique">{r.titre}</div>{/if}
          {#each r.entrees as e}{@render lien(e)}{/each}
        {/if}
      {/each}
      <div class="bas">
        {#if genre === 'corrige'}
          <button class="action-lateral principale" data-bulle="Enregistrer le corrigé" onclick={() => terminerCorrige(true)}><Icone nom="enregistrer" /><span class="txt">Enregistrer le corrigé</span></button>
          <button class="action-lateral" data-bulle="Abandonner" onclick={() => terminerCorrige(false)}><Icone nom="fermer" /><span class="txt">Abandonner</span></button>
        {:else if genre === 'apercu'}
          <button class="action-lateral principale" data-bulle="Fermer l'aperçu" onclick={fermerApercu}><Icone nom="fermer" /><span class="txt">Fermer l'aperçu</span></button>
        {:else}
          <button
            class="action-lateral"
            class:principale={journalTermine || !avecParcours(s.exercice)}
            class:a-exporter={statut === 'jamais' || statut === 'modifie'}
            data-bulle="Exporter ma copie"
            aria-describedby={statut !== 'vide' ? 'rappel-export' : undefined}
            onclick={exporterMaCopie}
          ><Icone nom="exporter" /><span class="txt">Exporter ma copie</span></button>
          {#if statut !== 'vide'}
            <p class="rappel-export" id="rappel-export" class:a-faire={statut !== 'a-jour'} role="status">
              {#if statut === 'jamais'}Copie jamais exportée. Votre travail n'existe que dans ce navigateur.
              {:else if statut === 'modifie'}Modifiée depuis le dernier export ({heureExport}). Exportez à nouveau avant de rendre.
              {:else}Copie exportée le {heureExport}.{/if}
            </p>
          {/if}
          <button class="action-lateral" data-bulle="Exporter en PDF" onclick={exporterPdf} disabled={pdfEnCours}><Icone nom="pdf" /><span class="txt">{pdfEnCours ? 'Création du PDF…' : 'Exporter en PDF'}</span></button>
          {#if !avecPlus}<button class="action-lateral discrete" data-bulle="Mes dossiers" onclick={() => { basculerMenu(false, false); etat.ouvrirRubrique('dossiers'); }}><Icone nom="dossiers" /><span class="txt">Mes dossiers</span></button>{/if}
          <button class="action-lateral discrete recherche-menu" onclick={() => { basculerMenu(false, false); paletteOuverte = true; }}><Icone nom="recherche" /><span class="txt">Rechercher (rubrique, compte, pièce)</span></button>
          {#if !etat.coursBloque && !avecPlus}<button class="action-lateral discrete" data-bulle="Cours : apprendre pas à pas" onclick={() => etat.ouvrirRubrique('apprendre')}><Icone nom="cours" /><span class="txt">Cours : apprendre pas à pas</span></button>{/if}
          <button class="action-lateral discrete" data-bulle="Guide d'utilisation" onclick={() => (etat.guide = 'eleve')}><Icone nom="guide" /><span class="txt">Guide d'utilisation</span></button>
          <button class="action-lateral discrete" data-bulle="Espace enseignant" onclick={() => (enseignant.ouvert = true)}><Icone nom="enseignant" /><span class="txt">Espace enseignant</span></button>
        {/if}
        {#if !avecPlus}<ChoixTheme surEncre />{/if}
      </div>
    </nav>

    <!-- Zone qui défile : atteignable au clavier (règle WCAG scrollable-region-focusable). -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <main class="principal" id="contenu-principal" tabindex="0" aria-label="Contenu" inert={menuOuvert || railOuvert}>
      {#if genre === 'apercu'}
        <div class="bandeau-apercu" role="status">
          <span><b>Aperçu enseignant.</b> Vous voyez l'exercice comme vos élèves{s.exercice.mode === 'evaluation' ? ' (évaluation : aucun retour pendant la saisie)' : s.exercice.mode === 'formative' ? ' (évaluation formative : correction quand l’élève termine)' : ''}. Ce que vous saisissez ici n'est ni enregistré dans l'exercice, ni dans une copie.</span>
          <button class="btn" onclick={fermerApercu}>Fermer l'aperçu</button>
        </div>
      {/if}
      {#if etat.consultation}
        <div class="bandeau-apercu" role="status">
          <span><b>Exercice {etat.dossier.fin.slice(0, 4)} clôturé.</b> Vous le consultez : rien ne peut y être modifié.</span>
          <button class="btn" onclick={() => (etat.anneeConsultee = null)}>Revenir à {s.dossier.fin.slice(0, 4)}</button>
        </div>
      {/if}
      {#if sortiesSuivies(s, genre)}<AlerteSorties />{/if}
      {#if etat.stockageIndisponible}
        <div class="alerte" role="alert" style="margin-bottom:16px">
          Le navigateur refuse l'enregistrement local (navigation privée ?). Votre travail sera perdu à la fermeture de
          la page.
        </div>
      {/if}
      {#if surtitre}<p class="etiquette etiquette-surtitre" aria-hidden="true">{surtitre}</p>{/if}
      {#if etat.vue === 'tableau'}<Differe charger={VUES_BASE.tableau} props={{}} />
      {:else if etat.vue === 'journal'}<Differe charger={VUES_BASE.journal} props={{}} />
      {:else if etat.vue === 'comptes'}<Differe charger={VUES_BASE.comptes} props={{}} />
      {:else if etat.vue === 'grandlivre'}<Differe charger={VUES_BASE.grandlivre} props={{}} />
      {:else if etat.vue === 'balance'}<Differe charger={VUES_BASE.balance} props={{}} />
      {:else if etat.vue === 'bilan'}<Differe charger={VUES_BASE.bilan} props={{}} />
      {:else if etat.vue === 'resultat'}<Differe charger={VUES_BASE.resultat} props={{}} />
      {:else if etat.vue === 'bouclement'}<Differe charger={VUES_BASE.bouclement} props={{}} />
      {:else if etat.vue === 'cloture'}<Differe charger={() => import('./vues/Cloture.svelte')} props={{}} />
      {:else if etat.vue === 'ouverture' && s.exercice.papier}<Differe charger={() => import('./vues/SaisieOuverture.svelte')} props={{}} />
      {:else if etat.vue === 'tva' && etat.fonctions.has('tva')}<Differe charger={() => import('./vues/Tva.svelte')} props={{}} />
      {:else if etat.vue === 'salaire' && etat.fonctions.has('salaire')}<Differe charger={() => import('./vues/Salaire.svelte')} props={{}} />
      {:else if etat.vue === 'repartition' && etat.fonctions.has('repartition')}<Differe charger={() => import('./vues/Repartition.svelte')} props={{}} />
      {:else if etat.vue === 'analyse' && etat.fonctions.has('analyse')}<Differe charger={() => import('./vues/Analyse.svelte')} props={{}} />
      {:else if etat.vue === 'degres' && etat.fonctions.has('degres')}<Differe charger={() => import('./vues/FicheDegres.svelte')} props={{}} />
      {:else if etat.vue === 'flux' && etat.fonctions.has('flux')}<Differe charger={() => import('./vues/FicheFlux.svelte')} props={{}} />
      {:else if etat.vue === 'seuil' && etat.fonctions.has('seuil')}<Differe charger={() => import('./vues/FicheSeuil.svelte')} props={{}} />
      {:else if etat.vue === 'tri' && etat.fonctions.has('tri')}<Differe charger={() => import('./vues/FicheTri.svelte')} props={{}} />
      {:else if etat.vue === 'bilanOuverture' && etat.fonctions.has('bilanOuverture')}<Differe charger={() => import('./vues/FicheBilanOuverture.svelte')} props={{}} />
      {:else if etat.vue === 'margeBrute' && etat.fonctions.has('margeBrute')}<Differe charger={() => import('./vues/FicheMargeBrute.svelte')} props={{}} />
      {:else if etat.vue === 'echelle' && etat.fonctions.has('echelle')}<Differe charger={() => import('./vues/FicheEchelle.svelte')} props={{}} />
      {:else if etat.vue === 'facturation' && etat.fonctions.has('facturation')}<Differe charger={() => import('./vues/Facturation.svelte')} props={{}} />
      {:else if etat.vue === 'budget' && etat.fonctions.has('budget')}<Differe charger={() => import('./vues/Budget.svelte')} props={{}} />
      {:else if etat.vue === 'theorie' && etat.coursBloque}<p class="message information" role="status">La théorie n'est pas disponible pendant une évaluation. Elle sera de nouveau ouverte quand vous aurez terminé l'évaluation.</p>
      {:else if etat.vue === 'theorie'}<Differe charger={() => import('./vues/Theorie.svelte')} props={{}} />
      {:else}<Differe charger={VUES_BASE.tableau} props={{}} />
      {/if}
      {#if vueEleve(genre)}<EtapeSuivante />{/if}
    </main>
  </div>
  {#if bulle}<div class="infobulle" aria-hidden="true" style:left={`${bulle.x}px`} style:top={`${bulle.y}px`}>{bulle.texte}</div>{/if}
  {#if etat.visiteOuverte}<Visite />{/if}
  <Palette
    bind:ouverte={paletteOuverte}
    rubriques={rubriques.flatMap((r) => r.entrees)}
    avecComptes={!sansJournal && !triAFaire}
    actions={[
      ...(sansJournal || triAFaire ? [] : [{ libelle: 'Nouvelle écriture', agir: () => { etat.aller('journal'); setTimeout(() => document.getElementById('saisie-libelle')?.focus(), 200); } }]),
      ...(genre === 'travail' ? [{ libelle: 'Exporter ma copie', agir: exporterMaCopie }, { libelle: 'Mes dossiers', agir: () => etat.ouvrirRubrique('dossiers') }] : []),
    ]}
  />
{/if}

<style>
  .app { display: grid; grid-template-columns: 244px minmax(0, 1fr); grid-template-rows: 64px minmax(0, 1fr); height: 100vh; height: 100dvh; }
  .entete {
    grid-column: 1 / -1; display: flex; align-items: center; gap: 20px; padding: 0 20px;
    background: var(--c-fond); border-bottom: 1px solid var(--c-bordure-2);
  }
  .logo { color: var(--c-texte); font-size: var(--t-15); width: 192px; flex: none; display: flex; align-items: center; gap: 10px; }
  .fil { color: var(--c-texte-2); white-space: nowrap; }
  .dossier { display: flex; align-items: center; gap: 16px; flex: 1; min-width: 0; }
  .dossier strong { font-size: var(--t-17); font-weight: 700; letter-spacing: var(--interlettrage-titre-petit); color: var(--c-encre); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 6ch; }
  .meta { display: none; }
  .badge-niveau { background: var(--c-action); color: var(--c-sur-action); }
  .entete .badge { align-self: center; }
  .badge-mode { background: var(--c-fond); color: var(--c-encre); border: 1.5px solid var(--c-encre); }
  .badge-sorties { background: var(--c-fond-2); color: var(--c-texte); white-space: nowrap; flex-shrink: 0; }
  .badge-sorties.avec { background: var(--c-avert-fond); color: var(--c-avert); }
  .eleve { color: var(--c-texte-2); white-space: nowrap; display: flex; align-items: center; gap: 8px; }
  .initiales { width: 32px; height: 32px; border-radius: 50%; background: var(--c-fond-2); border: 1.5px solid var(--c-encre); color: var(--c-encre); display: grid; place-items: center; font-weight: 700; font-size: var(--t-12); text-transform: uppercase; }
  .lateral { background: var(--c-lateral-fond); color: var(--c-lateral-texte); border-right: 1px solid var(--c-bordure-2); padding: 14px 12px; overflow-y: auto; gap: 2px; }
  .rubrique { font-size: var(--t-12); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--c-lateral-2); padding: 16px 12px 8px; }
  .rubrique:first-child { padding-top: 4px; }
  .rubrique { padding-top: 12px; padding-bottom: 4px; }
  /* Rubriques en pastilles (maquette du 10.12.2026) ; rubrique active sur fond vert pâle, cernée de vert pétrole. */
  .lateral a { display: flex; align-items: center; gap: 10px; min-height: 38px; padding: 6px 12px; color: var(--c-lateral-lien); text-decoration: none; border-radius: var(--r-pilule); position: relative; font-weight: 500; }
  .lateral a:hover { background: color-mix(in srgb, var(--c-lateral-texte) 7%, transparent); color: var(--c-lateral-texte); }
  .lateral a.actif { background: var(--c-lateral-actif); color: var(--c-lateral-texte); font-weight: 650; box-shadow: inset 0 0 0 1.5px var(--c-lateral-marque); }
  .lateral a .libelle { flex: 1; min-width: 0; }
  .lateral a .compte { font-size: var(--t-12); color: var(--c-lateral-2); font-weight: 500; }
  .lateral a .coche { font-size: var(--t-12); font-weight: 700; color: var(--c-lateral-marque); }
  .vers-dossiers {
    font: inherit; font-size: var(--t-14); border: 0; background: none; padding: 0 var(--e-1); color: var(--c-structure); cursor: pointer;
    white-space: nowrap; align-self: center; min-height: var(--h-cible); border-radius: var(--r-pilule); font-weight: 600; padding: 0 var(--e-3);
  }
  .vers-dossiers:hover { background: var(--c-fond-2); }
  .vers-dossiers .chevron { margin-left: 6px; color: var(--c-texte-2); }
  .bouton-menu { display: none; }
  .loupe { flex: none; width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--c-fond-2); color: var(--c-structure); font-size: 20px; line-height: 1; cursor: pointer; }
  .loupe:hover { background: var(--c-survol); }
  @media (pointer: coarse) { .loupe { width: 44px; height: 44px; } }
  .voile-menu { display: none; }
  .lateral { display: flex; flex-direction: column; }
  .ouvre-plus {
    font: inherit; font-weight: 500; display: flex; align-items: center; gap: 10px; min-height: 38px; padding: 6px 12px; margin-top: 8px; flex: none;
    border: 0; border-radius: var(--r-pilule); background: none; color: var(--c-lateral-lien); cursor: pointer; text-align: left; position: relative;
  }
  .ouvre-plus:hover { background: color-mix(in srgb, var(--c-lateral-texte) 7%, transparent); color: var(--c-lateral-texte); }
  .ouvre-plus .txt { flex: 1; }
  .chevron-plus { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; }
  .ouvre-plus[aria-expanded='true'] .chevron-plus { transform: rotate(180deg); }
  .menu-plus { display: flex; flex-direction: column; gap: 2px; }
  .menu-plus[hidden] { display: none; }
  .annee-lateral { display: flex; flex-direction: column; gap: 4px; padding: 4px 10px 12px; font-size: var(--t-12); color: var(--c-lateral-2); }
  .annee-lateral select { font: inherit; font-size: var(--t-14); padding: 6px 12px; border-radius: var(--r-pilule); border: 1px solid color-mix(in srgb, var(--c-lateral-texte) 35%, transparent); background: color-mix(in srgb, var(--c-lateral-texte) 6%, transparent); color: var(--c-lateral-texte); min-height: 36px; }
  .annee-lateral option { color: var(--c-texte); background: var(--c-fond); }
  .bas { margin-top: auto; padding: 16px 0 4px; display: flex; flex-direction: column; gap: 8px; }
  /* Actions du bas : pastilles au trait encre, la principale pleine à l'encre (maquette). */
  .action-lateral {
    font: inherit; font-weight: 600; text-align: center; padding: 8px 14px; min-height: 40px; border-radius: var(--r-pilule); cursor: pointer;
    background: transparent; color: var(--c-lateral-texte); border: 1.5px solid var(--c-lateral-texte);
  }
  .action-lateral:hover { background: color-mix(in srgb, var(--c-lateral-texte) 8%, transparent); }
  .action-lateral:disabled { opacity: 0.6; cursor: progress; }
  .action-lateral.principale { background: var(--c-action); border-color: var(--c-action); color: var(--c-sur-action); }
  .action-lateral.principale:hover { background: var(--c-action-fonce); border-color: var(--c-action-fonce); }
  .rappel-export { margin: 0 2px 4px; font-size: var(--t-12); line-height: 1.35; color: var(--c-lateral-2); }
  .rappel-export.a-faire { color: var(--c-lateral-texte); border-left: 3px solid var(--c-lateral-alerte); padding-left: 7px; }
  .action-lateral.discrete { border: none; color: var(--c-lateral-lien); font-size: var(--t-13); font-weight: 500; padding: 4px 12px; min-height: 28px; text-align: left; border-radius: var(--r-pilule); }
  @media (pointer: coarse) { .lateral a, .ouvre-plus, .action-lateral, .action-lateral.discrete { min-height: 44px; } }
  .badge-mode.corrige { background: var(--c-credit); border-color: var(--c-credit); color: var(--c-sur-credit); }
  .bandeau-apercu {
    display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: -4px 0 16px; padding: 10px 14px;
    background: var(--c-alerte-fond); border: 1px solid var(--c-avert-trait); border-radius: var(--r-4);
  }
  /* position: relative : les textes masqués (.sr-only) restent dans la zone qui défile ; sans elle, ils allongent la page
     et l'en-tête sort de l'écran après « Valider ». */
  .principal { overflow: auto; padding: 24px 32px 56px; min-width: 0; position: relative; }
  /* Portable : le fil et le nom de l'élève laissent la place au nom de l'entreprise et à la loupe. */
  @media (max-width: 1599px) { .fil, .nom-eleve { display: none; } }
  /* Tablette : « Mes dossiers » reste dans le menu, sous « Plus ». */
  @media (max-width: 1279px) { .vers-dossiers { display: none; } .logo { width: auto; } }
  @media (max-width: 1280px) {
    /* Tablette : le nom de l'entreprise reste lisible ; forme juridique et période sont au tableau de bord. */
    .dossier .meta { display: none; }
    .entete { gap: 14px; }
  }
  @media (max-width: 1100px) {
    .app { grid-template-columns: 210px minmax(0, 1fr); }
    .logo { width: auto; }
    .principal { padding: 18px; }
    .badge-mode { display: none; }
  }
  /* Téléphone et petite tablette : la navigation devient un menu qu'on ouvre ; le contenu prend toute la largeur. */
  @media (max-width: 900px) {
    .app { grid-template-columns: minmax(0, 1fr); }
    .entete { gap: 12px; padding: 0 12px; }
    .bouton-menu {
      display: grid; place-items: center; width: 44px; height: 44px; flex: none; border: 0;
      border-radius: 50%; background: var(--c-fond-2); cursor: pointer;
    }
    .bouton-menu .trait, .bouton-menu .trait::before, .bouton-menu .trait::after {
      display: block; width: 18px; height: 2px; background: var(--c-encre); border-radius: var(--r-1); position: relative; content: '';
    }
    .bouton-menu .trait::before { position: absolute; top: -6px; left: 0; }
    .bouton-menu .trait::after { position: absolute; top: 6px; left: 0; }
    /* Téléphone : le monogramme seul (étiquette verte « ta ») ; le nom reste lu par les lecteurs d'écran. */
    .logo :global(.nom-marque) { display: none; }
    .logo :global(.monogramme) { display: inline-flex; }
    .badge-niveau { display: none; }
    .lateral {
      position: fixed; top: 64px; bottom: 0; left: 0; width: min(300px, 86vw); z-index: 40; transform: translateX(-102%);
      /* Fermé : invisible pour le clavier et les lecteurs d'écran, pas seulement hors de l'écran. */
      visibility: hidden; transition: transform 0.2s ease, visibility 0s linear 0.2s; box-shadow: var(--ombre-haute);
    }
    .lateral.ouvert { transform: none; visibility: visible; transition: transform 0.2s ease; }
    .voile-menu { display: block; position: fixed; inset: 64px 0 0 0; z-index: 35; background: var(--c-voile); border: 0; }
    .principal { padding: 16px 14px 40px; }
    .lateral .plier-actions { display: none; }
  }
  .recherche-menu { display: none; }
  /* Bouton « Replier le menu » (11.12.2026) ; absent sur téléphone, où le menu s'ouvre par le bouton « Menu ». */
  .plier-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
  .bouton-plier {
    display: flex; align-items: center; gap: 10px; border: 0; background: var(--c-fond-2); color: var(--c-lateral-texte); border-radius: var(--r-pilule);
    min-height: 36px; padding: 0 12px; font: inherit; font-weight: 600; font-size: var(--t-13); cursor: pointer;
  }
  .bouton-plier:hover { background: var(--c-survol); }
  @media (pointer: coarse) { .bouton-plier { min-height: 44px; } }
  /* Icônes des actions du bas : seulement dans le menu en icônes (le menu complet garde ses pastilles de texte). */
  .action-lateral :global(.icone) { display: none; }
  .pastille { display: none; }
  .infobulle {
    position: fixed; z-index: 60; transform: translateY(-50%); background: var(--c-action); color: var(--c-sur-action); font-size: var(--t-13);
    font-weight: 600; padding: 5px 10px; border-radius: var(--r-1); pointer-events: none; white-space: nowrap; box-shadow: var(--ombre-haute);
  }
  /* Menu en icônes (76 px) : les libellés restent lus (masqués visuellement, jamais display: none). */
  .app.rail { grid-template-columns: 76px minmax(0, 1fr); }
  .app.rail .principal { grid-column: 2; grid-row: 2; }
  /* Sans barre de défilement (elle prend 16 px sur 76 sous Windows) : la molette et le clavier font toujours défiler. */
  .app.rail:not(.rail-ouvert) .lateral { padding: 12px 10px; align-items: center; overflow-x: hidden; scrollbar-width: none; }
  .app.rail:not(.rail-ouvert) .lateral::-webkit-scrollbar { display: none; }
  .app.rail:not(.rail-ouvert) .rubrique { font-size: 0; padding: 0; width: 36px; height: 1px; background: var(--c-bordure-3); margin: 8px 0 6px; }
  .app.rail:not(.rail-ouvert) .lateral a { width: 52px; justify-content: center; padding: 6px 0; min-height: 40px; flex: none; }
  .app.rail:not(.rail-ouvert) .lateral a .libelle,
  .app.rail:not(.rail-ouvert) .lateral a .compte,
  .app.rail:not(.rail-ouvert) .txt,
  .app.rail:not(.rail-ouvert) .rappel-export { position: absolute; width: 1px; height: 1px; padding: 0; margin: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .app.rail:not(.rail-ouvert) .lateral a .coche {
    position: absolute; top: 1px; right: 3px; width: 15px; height: 15px; border-radius: 50%; background: var(--c-lateral-marque); color: var(--c-lateral-fond);
    font-size: 10px; display: grid; place-items: center;
  }
  .app.rail:not(.rail-ouvert) .pastille {
    display: block; position: absolute; bottom: 0; right: 0; font-size: 10px; font-weight: 600; line-height: 1.3; background: var(--c-fond-2);
    border: 1px solid var(--c-bordure); border-radius: var(--r-etiquette); padding: 0 3px; color: var(--c-lateral-texte);
  }
  .app.rail:not(.rail-ouvert) .bouton-plier { width: 52px; justify-content: center; padding: 0; min-height: 40px; }
  .app.rail:not(.rail-ouvert) .plier-actions { justify-content: center; }
  .app.rail:not(.rail-ouvert) .ouvre-plus { width: 52px; justify-content: center; padding: 6px 0; min-height: 40px; }
  .app.rail:not(.rail-ouvert) .chevron-plus { display: none; }
  .app.rail:not(.rail-ouvert) .menu-plus { align-items: center; }
  .app.rail:not(.rail-ouvert) .menu-plus :global(.choix-theme) { display: none; }
  .app.rail:not(.rail-ouvert) .bas { align-items: center; }
  .app.rail:not(.rail-ouvert) .action-lateral { width: 52px; padding: 0; min-height: 40px; display: grid; place-items: center; position: relative; }
  .app.rail:not(.rail-ouvert) .action-lateral :global(.icone) { display: block; }
  .app.rail:not(.rail-ouvert) .action-lateral.a-exporter::after {
    content: '!'; position: absolute; top: -5px; right: -5px; width: 16px; height: 16px; border-radius: 3px; transform: rotate(45deg);
    background: var(--c-lateral-alerte); color: var(--c-sur-jaune); font-size: 10px; font-weight: 800; display: grid; place-items: center;
  }
  .app.rail:not(.rail-ouvert) .bas :global(.choix-theme), .app.rail:not(.rail-ouvert) .annee-lateral { display: none; }
  @media (pointer: coarse) { .app.rail:not(.rail-ouvert) .lateral a, .app.rail:not(.rail-ouvert) .action-lateral { min-height: 44px; } }
  /* Portable peu haut : icônes resserrées, pour que tout le menu tienne sans défiler. */
  @media (max-height: 800px) and (pointer: fine) {
    .app.rail:not(.rail-ouvert) .lateral { padding: 6px 10px; gap: 1px; }
    .app.rail:not(.rail-ouvert) .lateral a, .app.rail:not(.rail-ouvert) .bouton-plier,
    .app.rail:not(.rail-ouvert) .ouvre-plus, .app.rail:not(.rail-ouvert) .action-lateral { min-height: 34px; height: 34px; margin-top: 0; }
    .app.rail:not(.rail-ouvert) .plier-actions { margin-bottom: 0; }
    .app.rail:not(.rail-ouvert) .rubrique { margin: 4px 0 3px; }
    .app.rail:not(.rail-ouvert) .bas { gap: 3px; padding: 6px 0 0; }
  }
  /* Menu déplié par-dessus le contenu (même mécanisme que le menu du téléphone). */
  .app.rail-ouvert .lateral { position: fixed; top: 64px; bottom: 0; left: 0; width: 264px; z-index: 40; box-shadow: var(--ombre-haute); }
  .app.rail-ouvert .voile-menu { display: block; position: fixed; inset: 64px 0 0 0; z-index: 35; background: var(--c-voile); border: 0; }
  @media (max-width: 600px) {
    .dossier, .eleve { display: none; }
    .duree-sorties { display: none; }
    /* Évaluation suivie : le compteur de sorties prend la place de la barre (le nombre de pièces reste). */
    .entete:has(.badge-sorties) :global(.avancement .barre) { display: none; }
    /* Téléphone : la loupe passe dans le menu, l'en-tête garde le menu et l'avancement. */
    .loupe { display: none; }
    .recherche-menu { display: block; }
    .entete { justify-content: space-between; }
  }
</style>
