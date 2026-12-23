<!--
  Accueil et pages du bandeau : Accueil, Exercices, Évaluation, Mes dossiers, Énoncé sur papier, Théorie. Navigation
  simplifiée (maquette public/maquettes/navigation-simple.html, validée le 23.12.2026) : une seule liste d'exercices par
  année, et une fenêtre de départ qui demande le prénom, le nom et la classe une seule fois.
-->
<script module lang="ts">
  /** L'exercice d'un lien direct s'ouvre tout seul une fois ; ensuite, sa carte reste sur la page. */
  let lienMontre = false;
</script>

<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { etat } from '../etat.svelte';
  import PiedSite from '../composants/PiedSite.svelte';
  import Fenetre from '../composants/Fenetre.svelte';
  import { lireProgression } from '../../io/apprendre';
  import { aRevoir, etatNotion } from '../../engine/revision';
  import { MODULES, parcoursModule } from '../../data/apprendre';
  import { estDossier, exercicesDemo } from '../../data/demos';
  import { ETAPES_CFC1, etapeCfc1, rangDansEtape } from '../../data/etapes-cfc1';
  import { classerExercices, estModuleFacturation, etiquetteNiveau, filiereDe, LIBELLES_MODE, parcoursDe, type Exercice, type Parcours } from '../../engine/exercice';
  import { EXT_COPIE, EXT_EXERCICE, ErreurFichier, importerCopie, importerExercice, statutExport, type Copie } from '../../io/fichiers';
  import { dossierDeCopie } from '../../engine/reprise';
  import { dossierDeLEnonce } from '../../engine/cloture';
  import { estCodeEvaluation, exerciceDuCode, exercicePapier } from '../../engine/papier';
  import { exerciceDansAdresse, lireExerciceDuLien } from '../../io/lien-exercice';
  import { importerRetour, type Retour } from '../../io/retour';
  import { lireDate } from '../../engine/dates';
  import { LIBELLES_ANNEE } from '../../engine/exercice';
  import type { Niveau } from '../../engine/plan';
  import type { FormeJuridique } from '../../engine/dossier';
  import { plan as planParDefaut } from '../../data/plan';
  import { dialogue } from '../dialogue.svelte';
  import { choisirFichiers } from '../fichiers-navigateur';
  import { EXT_SITUATION } from '../../io/simulation-extensions';
  // Simulateur : le lecteur de fichier de situation (et le moteur du jeu qu'il entraîne) n'est chargé que si on s'en sert.
  const lireSituation = async (texte: string) => (await import('../../io/simulation')).importerSituation(texte);
  import { simulationEleve } from '../simulation-eleve.svelte';
  import { avancementSession, avecCorrection } from '../avancement';
  import { dateHeure, normaliser, periode } from '../format';
  import BarreAvancement from '../composants/BarreAvancement.svelte';
  import DemoEcriture from '../composants/DemoEcriture.svelte';
  import BandeauRubriques from '../composants/BandeauRubriques.svelte';
  import Differe from '../composants/Differe.svelte';
  import { exerciceDuLien, oublierLien } from '../lien';
  import { enseignant } from '../enseignant.svelte';

  /** Page affichée : l'accueil, le choix d'un exercice ou l'évaluation (onglets du bandeau). */
  const page = $derived(etat.pageAccueil);
  // ---- Travail en cours (reprise) ----
  /** Session au moment de l'ouverture de l'accueil : sert seulement à préremplir le formulaire. */
  const depart = etat.genre === 'travail' ? etat.session : (Object.values(etat.autres)[0] ?? null);
  const enCours = $derived(etat.genre === 'travail' ? etat.session : null);
  /** Travail proposé en tête de l'accueil : l'exercice actif, sinon le dernier exercice commencé. */
  const aReprendre = $derived(enCours ?? etat.dossiersEleve[0] ?? null);
  const av = $derived(aReprendre ? avancementSession(aReprendre) : null);
  const correction = $derived(aReprendre ? avecCorrection(aReprendre) : false);
  const exporte = $derived(aReprendre ? statutExport(dossierDeLEnonce(aReprendre.exercice, aReprendre.dossier, aReprendre.archives).dossier, $state.snapshot(aReprendre.fiches), aReprendre.dernierExport) : 'vide');

  // ---- Lien direct donné par l'enseignant ----
  const lienId = exerciceDuLien();
  const exLien = lienId ? (exercicesDemo.find((e) => e.id === lienId) ?? null) : null;

  // ---- Exercices ----
  let importes = $state<Exercice[]>([]);
  /** Exercice reçu par un lien autonome (#ex=…, phase V3). */
  let exRecu = $state<Exercice | null>(null);
  const contenuLien = exerciceDansAdresse(location.hash);
  if (contenuLien) {
    history.replaceState(null, '', `${location.pathname}${location.search}`);
    lireExerciceDuLien(contenuLien)
      .then((ex) => {
        importes = [ex, ...importes.filter((x) => x.id !== ex.id)];
        exRecu = ex;
        montrer(typeDe(ex));
        ouvrirDepart(ex);
      })
      .catch((e) => {
        erreurImport = e instanceof ErreurFichier ? e.message : "Ce lien n'a pas pu être lu.";
        montrer('entrainement');
      });
  }
  const tous = $derived([...importes, ...exercicesDemo]);
  let erreurImport = $state('');

  /** Fichier reçu : exercice, situation du simulateur (jouée par un groupe), copie ou copie corrigée. */
  async function ouvrirFichier() {
    fenetre = null;
    erreurImport = '';
    const [f] = await choisirFichiers(`${EXT_EXERCICE},${EXT_SITUATION},.json`);
    if (!f) return;
    if (f.texte.includes('"compta-pme/simulation-situation"')) {
      try {
        simulationEleve.ouvrir(await lireSituation(f.texte));
      } catch (e) {
        erreurImport = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
      }
      return;
    }
    // Un fichier de retour contient aussi la copie de l'élève : il est reconnu en premier.
    if (f.texte.includes('"compta-pme/retour"')) return lireRetour(f.texte);
    if (f.texte.includes('"compta-pme/copie"')) return lireCopie(f.texte);
    try {
      const ex = importerExercice(f.texte);
      importes = [ex, ...importes.filter((x) => x.id !== ex.id)];
      // Copie en attente de son exercice : elle est reprise dès que l'exercice reçu est ouvert.
      if (copieEnAttente?.exerciceId === ex.id) {
        const c = copieEnAttente;
        copieEnAttente = null;
        infoImport = '';
        return void reprendreCopie(c, ex);
      }
      montrer(typeDe(ex));
      ouvrirDepart(ex);
    } catch (e) {
      erreurImport = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  // ---- Reprise d'une copie exportée (postes partagés, audit du 24.11.2026) ----
  /** Copie d'un exercice reçu par fichier, en attente de ce fichier d'exercice. */
  let copieEnAttente = $state<Copie | null>(null);
  let infoImport = $state('');

  async function ouvrirCopie() {
    fenetre = null;
    erreurImport = '';
    const [f] = await choisirFichiers(`${EXT_COPIE},.json`);
    if (f) await lireCopie(f.texte);
  }

  async function lireCopie(texte: string) {
    erreurImport = '';
    infoImport = '';
    let c: Copie;
    try {
      c = importerCopie(texte);
    } catch (e) {
      erreurImport = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
      return;
    }
    const ex = c.papier?.exercice ?? tous.find((x) => x.id === c.exerciceId) ?? etat.sessionDe(c.exerciceId)?.exercice;
    if (!ex) {
      copieEnAttente = c;
      infoImport = `Cette copie concerne « ${c.exerciceTitre} », un exercice remis par fichier. Ouvrez d'abord ce fichier avec « J'ai reçu un exercice » : votre copie sera reprise aussitôt.`;
      return;
    }
    await reprendreCopie(c, ex);
  }

  /**
   * Copie corrigée rendue par l'enseignant (phase V3) : elle rejoint le dossier de l'exercice ; si ce navigateur ne l'a
   * pas, la copie contenue dans le fichier est d'abord reprise.
   */
  async function lireRetour(texte: string) {
    erreurImport = '';
    let r: Retour;
    try {
      r = importerRetour(texte);
    } catch (e) {
      erreurImport = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
      return;
    }
    if (!etat.sessionDe(r.copie.exerciceId)) {
      const ex = r.copie.papier?.exercice ?? tous.find((x) => x.id === r.copie.exerciceId) ?? r.exercice;
      await reprendreCopie(r.copie, ex);
      if (!etat.sessionDe(r.copie.exerciceId)) return;
    }
    etat.attacherRetour(r);
    etat.ouvrirDossier(etat.sessionDe(r.copie.exerciceId)!);
  }

  async function reprendreCopie(c: Copie, ex: Exercice) {
    const r = dossierDeCopie(ex, planParDefaut, c.dossier);
    if (!r.ok) {
      erreurImport = r.erreurs.join(' ');
      return;
    }
    const qui = `${c.eleve.prenom} ${c.eleve.nom}`.trim();
    const autreEleve = eleveConnu && !(meme(eleveConnu.prenom, c.eleve.prenom) && meme(eleveConnu.nom, c.eleve.nom));
    if (autreEleve) {
      const oui = await dialogue.demander({
        titre: `Reprendre la copie de ${qui} ?`,
        texte: [
          `Ce navigateur contient le travail de ${eleveConnu!.prenom} ${eleveConnu!.nom}. Il sera effacé pour laisser la place à cette copie.`,
          "S'il doit être rendu, annulez, reprenez-le d'abord et cliquez sur « Exporter ma copie ».",
        ],
        confirmer: 'Effacer et reprendre la copie',
        danger: true,
      });
      if (!oui) return;
      // Évaluation en cours : un autre nom ne la fait pas disparaître (contournement de la fermeture des cours).
      if (etat.retenuParEvaluation(null, () => {})) return;
      etat.quitter();
    } else {
      const ici = etat.sessionDe(ex.id);
      if (ici && ici.dossier.ecritures.some((e) => !e.automatique)) {
        const oui = await dialogue.demander({
          titre: 'Remplacer le travail de ce navigateur ?',
          texte: [
            `Ce navigateur contient déjà votre travail sur « ${ex.titre} ». Il sera remplacé par celui de la copie du ${dateHeure(c.exporteLe)}.`,
          ],
          confirmer: 'Remplacer par la copie',
          danger: true,
        });
        if (!oui) return;
      }
    }
    oublierLien();
    etat.reprendreCopie(c.eleve, ex, r.valeur, c);
  }

  /** Message d'un fichier ouvert (erreur, copie en attente) : amené à l'écran, d'où qu'on l'ait ouvert. */
  let messageImport = $state<HTMLElement | null>(null);
  $effect(() => {
    if (erreurImport || infoImport) tick().then(() => messageImport?.scrollIntoView({ block: 'center' }));
  });

  /** L'évaluation regroupe formative et sommative (choix de l'enseignant le 18.11.2026). */
  type TypeListe = 'entrainement' | 'evaluation';
  const typeDe = (ex: Exercice): TypeListe => (ex.mode === 'entrainement' ? 'entrainement' : 'evaluation');
  /** Page où figure un exercice : « Exercices » pour l'entraînement, « Évaluation » sinon. */
  const montrer = (t: TypeListe) => etat.ouvrirRubrique(t === 'evaluation' ? 'evaluation' : 'exercices');
  // Lien direct vers une évaluation : la bonne page dès l'arrivée.
  if (exLien && etat.pageAccueil === 'exercices' && typeDe(exLien) === 'evaluation') etat.pageAccueil = 'evaluation';
  const importesEntrainement = $derived(importes.filter((ex) => typeDe(ex) === 'entrainement'));
  /** Page « Évaluation » : les évaluations reçues ou commencées ici, jamais un exercice d'entraînement. */
  const evaluations = $derived([...importes, ...etat.dossiersEleve.map((s) => s.exercice)].filter((ex, i, l) => typeDe(ex) === 'evaluation' && l.findIndex((x) => x.id === ex.id) === i));

  // ---- Année de formation : elle règle l'accueil et la liste des exercices ----
  const ANNEES: Parcours[] = ['cfc1', 'cfc2', 'finances', 'mp'];
  const NOMS_ANNEES: Record<Parcours, string> = { cfc1: '1ère CFC', cfc2: '2ème CFC', finances: 'Option Finances', mp: 'Maturité professionnelle' };
  const anneeDe = (ex: Exercice): Parcours => (filiereDe(ex) === 'MP' ? 'mp' : parcoursDe(ex));
  let annee = $state<Parcours>(exLien ? anneeDe(exLien) : (etat.prefs.parcours ?? (depart ? anneeDe(depart.exercice) : etat.prefs.filiere === 'MP' ? 'mp' : 'cfc1')));
  function choisirAnnee(p: Parcours) {
    if (p !== annee) blocOuvert = '';
    annee = p;
    etat.prefs.parcours = p;
    etat.prefs.filiere = p === 'mp' ? 'MP' : 'CFC';
  }

  // ---- Liste des exercices : une par année, en blocs ----
  let recherche = $state('');
  const rechercheActive = $derived(recherche.trim().length > 0);
  const correspond = (ex: Exercice, r: string) =>
    normaliser([ex.titre, ex.raisonSociale, ...(ex.sujets ?? []), estDossier(ex) ? 'dossier de pièces' : '', ex.entreprise ? 'comme en entreprise' : '', estModuleFacturation(ex) ? 'facturation' : ''].join(' ')).includes(r);
  /** Étapes du module Facturation, dans l'ordre du chapitre 25 du manuel CREME. */
  const etapeFacturation = (ex: Exercice): number => {
    const m = ex.parametres.facturation?.module;
    if (!m) return 0;
    if (m.pieces?.length) return 4;
    if (m.stock) return 3;
    if (m.debiteurs || m.creanciers) return 2;
    return 1;
  };
  const TITRES_ETAPES: Record<number, string> = { 1: 'Documents de vente', 2: 'Clients et fournisseurs', 3: 'Stock', 4: 'Situation complète' };
  /** Option Finances : la clôture courante est en 2ème CFC (CREME, vol. 3) ; il reste TVA, salaires et synthèses. */
  const TITRES_FINANCES: Record<number, string> = { 2: 'TVA', 3: 'Salaires et charges sociales', 4: 'Synthèse de plusieurs chapitres' };
  type Groupe = { cle: string; num: string; titre: string; exercices: Exercice[] };
  const groupesDe = (p: Parcours): Groupe[] => {
    const exs = exercicesDemo.filter((ex) => typeDe(ex) === 'entrainement' && anneeDe(ex) === p);
    const base = exs.filter((x) => !x.entreprise && !estModuleFacturation(x) && !x.plusLoin);
    const out: Groupe[] = [];
    if (p === 'cfc1') {
      // Étapes numérotées dans l'ordre des cours (maquette `exercices-1cfc.html`, validée le 01.12.2026).
      ETAPES_CFC1.forEach((e, i) => out.push({ cle: `e${i + 1}`, num: String(i + 1), titre: e.titre, exercices: base.filter((x) => etapeCfc1(x.id) === i + 1).sort((a, b) => rangDansEtape(a.id) - rangDansEtape(b.id)) }));
      out.push({ cle: 'programme', num: '', titre: 'Au programme', exercices: base.filter((x) => etapeCfc1(x.id) === 0) });
    } else if (p === 'cfc2') out.push({ cle: 'programme', num: '', titre: 'Au programme', exercices: base });
    else classerExercices(base).forEach((g, i) => out.push({ cle: `n${g.difficulte}`, num: String(i + 1), titre: (p === 'finances' && TITRES_FINANCES[g.difficulte]) || g.titre || `Niveau ${g.difficulte}`, exercices: g.exercices }));
    out.push({ cle: 'entreprise', num: '', titre: 'Comme en entreprise : partir des pièces', exercices: exs.filter((x) => x.entreprise) });
    out.push({ cle: 'facturation', num: '', titre: 'Facturation : factures, clients et stock', exercices: exs.filter((x) => !x.entreprise && estModuleFacturation(x)).sort((a, b) => etapeFacturation(a) - etapeFacturation(b)) });
    out.push({ cle: 'loin', num: '', titre: 'Pour aller plus loin', exercices: exs.filter((x) => !x.entreprise && !estModuleFacturation(x) && x.plusLoin) });
    return out.filter((g) => g.exercices.length > 0);
  };
  const groupes = $derived(groupesDe(annee));
  const nbExercices = $derived(groupes.reduce((n, g) => n + g.exercices.length, 0));
  /** Bloc demandé depuis l'accueil ; sinon le premier bloc est ouvert, pour que des exercices se voient tout de suite. */
  let blocOuvert = $state('');
  /** Une recherche porte sur les quatre années. */
  const resultats = $derived.by((): Groupe[] => {
    const q = normaliser(recherche.trim());
    if (!q) return [];
    return ANNEES.map((p) => ({ cle: p, num: '', titre: NOMS_ANNEES[p], exercices: groupesDe(p).flatMap((g) => g.exercices).filter((x) => correspond(x, q)) })).filter((g) => g.exercices.length > 0);
  });
  function ouvrirBloc(cle: string) {
    recherche = '';
    blocOuvert = cle;
    etat.ouvrirRubrique('exercices');
    tick().then(() => {
      const bloc = document.getElementById(`bloc-${cle}`);
      bloc?.scrollIntoView({ block: 'start' });
      bloc?.querySelector('summary')?.focus({ preventScroll: true });
    });
  }
  function suivreCycles() {
    recherche = 'Cycles du Léman';
    etat.ouvrirRubrique('exercices');
  }
  const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  /** « Entreprise — sujet » : l'entreprise en gras, le sujet dessous. */
  function couper(titre: string): [string, string] {
    const [nomEntreprise, ...reste] = titre.split(' — ');
    const sujet = reste.join(', ');
    return [nomEntreprise!, sujet.charAt(0).toUpperCase() + sujet.slice(1)];
  }
  const contenuDe = (ex: Exercice): string => {
    if (ex.parametres.tri?.length) return `${ex.parametres.tri.length} ${ex.parametres.genreTri === 'factures' ? 'factures à contrôler' : 'pièces à trier'}`;
    if (estModuleFacturation(ex)) return TITRES_ETAPES[etapeFacturation(ex)] ?? 'Facturation';
    return ex.operations.length ? pluriel(ex.operations.length, estDossier(ex) ? 'pièce' : 'opération') : 'Sans journal';
  };

  function etatExercice(ex: Exercice): { texte: string; classe: string } {
    const s = etat.sessionDe(ex.id);
    const a = s ? avancementSession(s) : null;
    if (!s || !a) return { texte: '', classe: '' };
    const fini = avecCorrection(s) ? a.justes === a.total : a.saisies === a.total;
    return fini ? { texte: 'Terminé', classe: 'fini' } : { texte: `En cours · ${a.saisies} / ${a.total}`, classe: 'encours' };
  }

  /** Page « Mes dossiers » : le travail actif et les autres exercices commencés, du plus récent au plus ancien. */
  const dossiers = $derived(etat.dossiersEleve);
  /** Origine d'un dossier : exercice ou dossier de pièces du logiciel, simulateur, ou fichier remis par l'enseignant. */
  function origineDe(ex: Exercice): { texte: string; classe: string } {
    if (ex.papier) return { texte: 'Énoncé sur papier', classe: 'papier' };
    if (ex.id.startsWith('simulation-')) return { texte: "Simulateur d'entreprise", classe: 'fichier' };
    if (exercicesDemo.some((e) => e.id === ex.id)) return estDossier(ex) ? { texte: 'Dossier de pièces', classe: 'dossier' } : { texte: 'Exercice du logiciel', classe: 'exo' };
    return { texte: "Fichier de l'enseignant", classe: 'fichier' };
  }
  /** Documents validés par l'élève dans les exercices du module Facturation (bas de la page « Mes dossiers »). */
  const documentsEleve = $derived.by(() => {
    const r: { cle: string; titre: string; type: string; montant: string; statut: string; exercice: Exercice; session: (typeof dossiers)[number] }[] = [];
    for (const s of dossiers) {
      const m = s.exercice.parametres.facturation?.module;
      const f = s.fiches?.facturation;
      if (!m || !f) continue;
      for (const d of m.documents) {
        const sd = f.factures[d.attendu.numero];
        if (sd?.valide !== '1') continue;
        const nom = m.fichiers.clients.find((c) => c.code === sd.client)?.nom ?? '';
        const type = d.attendu.type === 'note-credit' ? 'Note de crédit' : 'Facture';
        r.push({ cle: `${s.exercice.id}|${d.attendu.numero}`, titre: `${type} ${d.attendu.numero}${nom ? ` · ${nom}` : ''}`, type, montant: (sd.ttc ?? '').trim(), statut: 'Établie', exercice: s.exercice, session: s });
      }
      for (const fa of m.debiteurs?.factures ?? []) {
        if (f.controle[`rp:${fa.numero}`] !== '1') continue;
        const nom = m.fichiers.clients.find((c) => c.code === fa.client)?.nom ?? '';
        r.push({ cle: `${s.exercice.id}|rappel|${fa.numero}`, titre: `1er rappel, facture ${fa.numero}${nom ? ` · ${nom}` : ''}`, type: 'Rappel', montant: (f.controle[`rpm:${fa.numero}`] ?? '').trim(), statut: 'Établi', exercice: s.exercice, session: s });
      }
    }
    return r;
  });
  function ouvrirDocument(s: (typeof dossiers)[number]) {
    oublierLien();
    etat.ouvrirDossier(s);
    etat.aller('facturation');
  }

  /** Élève dont le travail est enregistré dans ce navigateur. */
  const eleveConnu = $derived(enCours?.eleve ?? etat.dossiersEleve[0]?.eleve ?? null);

  // ---- Élève et démarrage ----
  let prenom = $state(depart?.eleve.prenom ?? '');
  let nom = $state(depart?.eleve.nom ?? '');
  let classe = $state(depart?.eleve.classe ?? '');

  // ---- Fenêtre de départ : un clic sur un exercice l'ouvre ----
  let exDepart = $state.raw<Exercice | null>(null);
  let fenetre = $state<'recu' | 'demo' | null>(null);
  /** Élève déjà connu : son nom est rappelé, les champs ne s'ouvrent qu'à sa demande (« Modifier »). */
  let modifierIdentite = $state(false);
  function ouvrirDepart(ex: Exercice) {
    fenetre = null;
    erreurs = [];
    confirmer = false;
    imprimerOuvert = false;
    modifierIdentite = !(prenom.trim() && nom.trim() && classe.trim());
    exDepart = ex;
  }
  function fermerFenetres() {
    exDepart = null;
    fenetre = null;
  }
  async function changerIdentite() {
    modifierIdentite = true;
    await tick();
    document.getElementById('prenom')?.focus();
  }
  /** Panneau « Imprimer l'énoncé », dans la fenêtre de départ. */
  let imprimerOuvert = $state(false);
  async function basculerImpression() {
    imprimerOuvert = !imprimerOuvert;
    if (!imprimerOuvert) return;
    await tick();
    const titre = document.getElementById('titre-impression');
    titre?.scrollIntoView({ block: 'center' });
    titre?.focus({ preventScroll: true });
  }
  function fermerImpression() {
    imprimerOuvert = false;
    document.getElementById('bouton-imprimer')?.focus();
  }
  let erreurs = $state<string[]>([]);
  /** Un autre élève sur le même ordinateur : confirmation avant d'effacer le travail enregistré. */
  let confirmer = $state(false);
  const meme = (a: string, b: string) => normaliser(a.trim()) === normaliser(b.trim());

  /**
   * « Commencer » sans les informations demandées (25.11.2026, remarque de l'enseignant) : l'élève est amené au
   * premier champ vide, sinon il croit que le bouton ne fonctionne pas. Même chose pour la confirmation d'un autre élève.
   */
  async function montrerCeQuiManque() {
    await tick();
    const champ = (['prenom', 'nom', 'classe'] as const).find((id) => !({ prenom, nom, classe }[id]).trim());
    if (champ) document.getElementById(champ)?.focus();
    document.querySelector(champ ? '#erreurs-identite' : '.confirmation')?.scrollIntoView({ block: 'nearest' });
  }

  function commencer(e: SubmitEvent) {
    e.preventDefault();
    const err: string[] = [];
    if (!prenom.trim()) err.push('Indiquez votre prénom.');
    if (!nom.trim()) err.push('Indiquez votre nom.');
    if (!classe.trim()) err.push('Indiquez votre classe (par exemple 1CFC3).');
    const ex = exDepart;
    if (!ex) return;
    erreurs = err;
    if (err.length) {
      modifierIdentite = true;
      montrerCeQuiManque();
      return;
    }
    const autreEleve = eleveConnu && !(meme(eleveConnu.prenom, prenom) && meme(eleveConnu.nom, nom));
    if (autreEleve && !confirmer) {
      confirmer = true;
      montrerCeQuiManque();
      return;
    }
    if (autreEleve && etat.retenuParEvaluation(null, () => {})) return;
    if (autreEleve) etat.quitter();
    confirmer = false;
    oublierLien();
    etat.commencer({ prenom: prenom.trim(), nom: nom.trim(), classe: classe.trim() }, ex);
  }

  // ---- Énoncé papier (phase V2) ----
  const anneeCourante = new Date().getFullYear();
  let codePapier = $state('');
  let raisonPapier = $state('');
  let formePapier = $state<FormeJuridique>('raison individuelle');
  let niveauPapier = $state<Niveau>(depart?.exercice.niveau ?? (etat.prefs.filiere === 'MP' ? 'MP' : 'CFC1'));
  let debutPapier = $state(`01.01.${anneeCourante}`);
  let finPapier = $state(`31.12.${anneeCourante}`);
  let erreursPapier = $state<string[]>([]);
  /** Code d'un exercice du logiciel tapé par l'élève : l'entreprise (et parfois le bilan d'ouverture) se remplit seule. */
  const reconnu = $derived(codePapier.trim() ? exerciceDuCode(codePapier, exercicesDemo) : null);
  /** Code « EVAL-… » (maquette enonce-papier-evaluation.html, validée le 02.12.2026) : le dossier sera une évaluation. */
  const evaluationPapier = $derived(estCodeEvaluation(codePapier));

  async function creerPapier(e: SubmitEvent) {
    e.preventDefault();
    const err: string[] = [];
    const debut = lireDate(debutPapier);
    const fin = lireDate(finPapier);
    if (!reconnu) {
      if (!raisonPapier.trim()) err.push("Indiquez le nom de l'entreprise, tel qu'il figure sur la feuille.");
      if (!debut || !fin) err.push("Indiquez le début et la fin de l'exercice (JJ.MM.AAAA).");
      else if (debut >= fin) err.push("La fin de l'exercice doit être postérieure à son début.");
    }
    if (!prenom.trim()) err.push('Indiquez votre prénom.');
    if (!nom.trim()) err.push('Indiquez votre nom.');
    if (!classe.trim()) err.push('Indiquez votre classe (par exemple 1CFC3).');
    erreursPapier = err;
    if (err.length) return;
    const autreEleve = eleveConnu && !(meme(eleveConnu.prenom, prenom) && meme(eleveConnu.nom, nom));
    if (autreEleve) {
      const oui = await dialogue.demander({
        titre: `Ce navigateur contient le travail de ${eleveConnu!.prenom} ${eleveConnu!.nom}`,
        texte: ["Si vous n'êtes pas cette personne, ce travail sera effacé pour laisser la place au vôtre.", "S'il doit être rendu, annulez, reprenez-le d'abord et cliquez sur « Exporter ma copie »."],
        confirmer: 'Effacer et créer le dossier',
        danger: true,
      });
      if (!oui) return;
      // Évaluation en cours : un autre nom ne la fait pas disparaître (contournement de la fermeture des cours).
      if (etat.retenuParEvaluation(null, () => {})) return;
      etat.quitter();
    }
    const ex = exercicePapier(
      `papier-${Date.now().toString(36)}`,
      { raisonSociale: raisonPapier, formeJuridique: formePapier, niveau: niveauPapier, debut: debut ?? '', fin: fin ?? '', code: codePapier },
      reconnu ?? undefined,
    );
    oublierLien();
    etat.commencerPapier({ prenom: prenom.trim(), nom: nom.trim(), classe: classe.trim() }, ex);
  }

  // Parcours « Apprendre » : notions maîtrisées dans ce navigateur (relu à chaque ouverture de l'accueil).
  const progressionApprendre = lireProgression();
  /** Notions dont la révision est due : rappel sur l'accueil, l'élève n'a pas à y penser (second audit, 26.11.2026). */
  const revisionsDues = aRevoir(progressionApprendre, new Date().toISOString().slice(0, 10)).length;
  /** Seule une maîtrise prouvée par Apprendre compte (décision du 27.11.2026) : ni points, ni badge, ni classement. */
  const notions = $derived.by(() => {
    const modules = MODULES.filter((mo) => parcoursModule(mo) === annee);
    return { total: modules.length, maitrisees: modules.filter((mo) => ['reussieUneFois', 'confirmee'].includes(etatNotion(progressionApprendre[mo.id]))).length };
  });

  // Exercice demandé depuis la théorie (« S'exercer sur ce chapitre ») : sa fenêtre de départ s'ouvre sur la liste.
  $effect(() => {
    const id = etat.exerciceCible;
    if (!id) return;
    untrack(() => {
      etat.exerciceCible = null;
      const ex = exercicesDemo.find((e) => e.id === id);
      if (!ex) return;
      choisirAnnee(anneeDe(ex));
      ouvrirDepart(ex);
    });
  });
  // Lien direct : la fenêtre de départ s'ouvre à l'arrivée.
  if (exLien && !lienMontre && (etat.pageAccueil === 'exercices' || etat.pageAccueil === 'evaluation')) {
    lienMontre = true;
    ouvrirDepart(exLien);
  }

  /** Démonstration : l'écriture a été validée par l'élève. */
  let demoJouee = $state(false);
  async function basculerDemo() {
    demoJouee = !demoJouee;
    await tick();
    if (demoJouee) document.querySelector('.demo .verdict')?.scrollIntoView({ block: 'nearest' });
  }
  /** Phrase d'accueil de l'élève qui revient : où il en est dans son exercice. */
  const resumeRetour = $derived.by(() => {
    if (!aReprendre || !av) return 'Votre travail vous attend là où vous l’avez laissé.';
    if (av.saisies === 0) return `Vous avez ouvert ${aReprendre.dossier.raisonSociale} : il reste à saisir la première pièce.`;
    const debut = `Vous avez saisi ${pluriel(av.saisies, 'pièce')} sur ${av.total} chez ${aReprendre.dossier.raisonSociale}.`;
    if (correction && av.aRevoir > 0) return `${debut} Il vous en reste ${av.aRevoir} à revoir.`;
    if (av.saisies === av.total) return `${debut} Il reste à établir les comptes et à exporter votre copie.`;
    return debut;
  });
</script>

<svelte:window onpopstate={fermerFenetres} />

{#snippet choixAnnee()}
  <div class="annees" role="group" aria-label="Année de formation">
    {#each ANNEES as p (p)}
      <button type="button" aria-pressed={annee === p} onclick={() => choisirAnnee(p)}>{NOMS_ANNEES[p]}</button>
    {/each}
  </div>
{/snippet}

{#snippet carteExercice(ex: Exercice)}
  {@const [nomEntreprise, sujet] = couper(ex.titre)}
  {@const st = etatExercice(ex)}
  <button type="button" class="exercice" onclick={() => ouvrirDepart(ex)}>
    <span class="infos">
      <strong>{nomEntreprise}</strong>
      {#if sujet}<span>{sujet}</span>{/if}
      <span class="discret petit detail">
        {#if estDossier(ex)}<span class="type dossier">Avec pièces</span>{/if}
        {#if ex.mode !== 'entrainement'}<span class="type exo">{LIBELLES_MODE[ex.mode]}</span>{/if}
        {contenuDe(ex)}
        {#if st.texte}<span class={`etat ${st.classe}`}>{st.texte}</span>{/if}
      </span>
    </span>
    <span class="fleche" aria-hidden="true">→</span>
  </button>
{/snippet}

<div class="page">
  <BandeauRubriques actif={page} />
  <main class="contenu">
    {#if infoImport || erreurImport}
      <div class="messages-import" bind:this={messageImport}>
        {#if infoImport}<div class="message information" role="status">{infoImport}</div>{/if}
        {#if erreurImport}<div class="alerte" role="alert">{erreurImport}</div>{/if}
      </div>
    {/if}
    {#if page === 'accueil'}
      <section class="tete-page" aria-labelledby="titre-accueil">
        <h1 id="titre-accueil">{eleveConnu ? `Bon retour, ${eleveConnu.prenom}.` : 'Entraînez-vous à la comptabilité.'}</h1>
        <p class="accroche">{eleveConnu ? resumeRetour : 'Choisissez votre année, puis un exercice. Chaque écriture est corrigée tout de suite.'}</p>
      </section>
      {@render choixAnnee()}
      <div class="depart">
        {#if aReprendre}
          {@const [nomEntreprise, sujet] = couper(aReprendre.exercice.titre)}
          {@const s = aReprendre}
          <section class="vedette manipulable" aria-labelledby="titre-vedette">
            <p class="surtitre-carte"><span class="etiquette etiquette-jaune">À reprendre</span></p>
            <h2 id="titre-vedette">{nomEntreprise}</h2>
            {#if sujet}<p>{sujet}</p>{/if}
            {#if av}
              <div class="reprise-avancement"><BarreAvancement a={av} {correction} largeur={220} /> <span class="petit"><span class="num">{av.saisies} / {av.total}</span> pièces saisies</span></div>
            {/if}
            <p class="discret petit">
              {etiquetteNiveau(s.exercice)} · {LIBELLES_MODE[s.exercice.mode]}
              {#if exporte === 'a-jour' && s.dernierExport}· Copie exportée le {dateHeure(s.dernierExport.le)}
              {:else if exporte === 'modifie'}· <span class="a-exporter">Modifiée depuis le dernier export</span>
              {:else if exporte === 'jamais'}· <span class="a-exporter">Copie jamais exportée</span>{/if}
            </p>
            <button class="btn btn-principal btn-grand" onclick={() => { if (s === enCours) etat.reprendre(); else etat.ouvrirDossier(s); }}>Reprendre <span class="fleche" aria-hidden="true">→</span></button>
          </section>
        {:else if groupes[0]}
          {@const premier = groupes[0].exercices[0]!}
          {@const [nomEntreprise, sujet] = couper(premier.titre)}
          <section class="vedette manipulable" aria-labelledby="titre-vedette">
            <p class="surtitre-carte"><span class="etiquette etiquette-jaune">Pour commencer</span></p>
            <h2 id="titre-vedette">{nomEntreprise}</h2>
            {#if sujet}<p>{sujet}</p>{/if}
            <p class="discret petit">{groupes[0].num ? `Étape ${groupes[0].num} : ` : ''}{groupes[0].titre}</p>
            <button class="btn btn-principal btn-grand" onclick={() => ouvrirDepart(premier)}>Commencer cet exercice <span class="fleche" aria-hidden="true">→</span></button>
          </section>
        {/if}
        <div class="acces">
          <button class="carte-acces" onclick={() => etat.ouvrirRubrique('apprendre')}>
            <strong>Apprendre une notion <span class="fleche" aria-hidden="true">→</span></strong>
            {#if revisionsDues > 0}<span class="a-exporter">{pluriel(revisionsDues, 'notion')} à réviser aujourd'hui</span>
            {:else if notions.maitrisees > 0}<span>{notions.maitrisees > 1 ? `${notions.maitrisees} notions maîtrisées` : '1 notion maîtrisée'} sur {notions.total}</span>
            {:else}<span>L'essentiel, un exemple, dix questions courtes</span>{/if}
          </button>
          <button class="carte-acces" onclick={() => (fenetre = 'recu')}>
            <strong>J'ai reçu un exercice <span class="fleche" aria-hidden="true">→</span></strong>
            <span>Fichier de Google Classroom ou code sur papier</span>
          </button>
        </div>
      </div>
      <section class="carte blocs" aria-labelledby="titre-liste">
        <div class="tete-blocs"><h2 id="titre-liste">Exercices de {annee === 'mp' ? 'la maturité professionnelle' : annee === 'finances' ? "l'option Finances" : NOMS_ANNEES[annee]}</h2><span class="nb">{pluriel(nbExercices, 'exercice')}</span></div>
        {#each groupes as g (g.cle)}
          <button type="button" class="ligne-bloc" onclick={() => ouvrirBloc(g.cle)}>
            {#if g.num}<span class="rang num" aria-hidden="true">{g.num}</span>{/if}
            <span class="nom">{g.titre}</span><span class="nb">{pluriel(g.exercices.length, 'exercice')}</span><span class="fleche" aria-hidden="true">→</span>
          </button>
        {/each}
      </section>
      <div class="a-essayer">
        <p><button class="btn-lien" onclick={() => (fenetre = 'demo')}>Voir une écriture en démonstration</button> <span class="discret">Une opération, et le bilan change.</span></p>
        <p><button class="btn-lien" onclick={suivreCycles}>Suivre une entreprise, Cycles du Léman</button> <span class="discret">Le même magasin, de la 1ère à la 2ème CFC.</span></p>
      </div>
    {:else if page === 'dossiers'}
      <!-- Mes dossiers (phase V1) : tout ce que l'élève a commencé dans ce navigateur. -->
      <section class="tete-page tete-dossiers" aria-labelledby="titre-accueil">
        <div>
          <h1 id="titre-accueil">Mes dossiers</h1>
          <p class="accroche">Les exercices que vous avez commencés dans ce navigateur. Exportez votre copie pour la rendre ou pour continuer sur un autre ordinateur.</p>
        </div>
        <div class="actions-dossiers">
          <button class="btn" onclick={() => (fenetre = 'recu')}>J'ai reçu un exercice</button>
        </div>
      </section>
      <section class="carte liste-dossiers" aria-label="Vos dossiers">
        {#if dossiers.length}
          <div class="ligne-dossier tete" aria-hidden="true"><span>Dossier</span><span>Origine</span><span>Avancement</span><span>Dernière activité</span><span></span></div>
          {#each dossiers as s, i (s.exercice.id)}
            {@const a = avancementSession(s)}
            {@const st = etatExercice(s.exercice)}
            {@const o = origineDe(s.exercice)}
            <div class="ligne-dossier">
              <span class="nom"><strong>{s.dossier.raisonSociale}</strong><span class="discret petit">{s.exercice.titre} · {etiquetteNiveau(s.exercice)}</span>{#if s.archives.length}<span class="petit">{s.archives.map((a) => `${a.fin.slice(0, 4)} clôturé`).join(' · ')} · <b>{s.dossier.fin.slice(0, 4)} en cours</b></span>{/if}</span>
              <span class="origine"><span class={`type ${o.classe}`}>{o.texte}</span>{#if s.exercice.mode !== 'entrainement'}<span class="type exo">{LIBELLES_MODE[s.exercice.mode]}</span>{/if}</span>
              <span class="av petit">
                {#if st.classe === 'fini'}<span class="etat fini">Terminé</span>{:else if a}<span>{a.saisies} / {a.total} {a.total > 1 ? 'opérations' : 'opération'}</span><BarreAvancement {a} correction={avecCorrection(s)} largeur={140} />{:else}<span>{s.dossier.ecritures.length} {s.dossier.ecritures.length > 1 ? 'écritures' : 'écriture'}</span>{/if}
              </span>
              <span class="modif discret petit">{s.derniereActivite ? dateHeure(s.derniereActivite) : 'Pas encore commencé'}</span>
              <span class="ouvrir-dossier"><button class="btn" class:btn-principal={i === 0} onclick={() => { oublierLien(); etat.ouvrirDossier(s); }}>Ouvrir<span class="sr-only"> {s.dossier.raisonSociale}</span></button></span>
            </div>
          {/each}
        {:else}
          <div class="rien">
            <strong>Rien à reprendre pour l'instant.</strong>
            <p>Vos exercices apparaîtront ici dès que vous en aurez commencé un.</p>
            <button class="btn btn-principal" onclick={() => etat.ouvrirRubrique('exercices')}>Choisir un exercice <span class="fleche" aria-hidden="true">→</span></button>
          </div>
        {/if}
      </section>
      {#if documentsEleve.length}
        <!-- Factures, notes de crédit et rappels déjà établis (validés) par l'élève dans les exercices de facturation. -->
        <section class="carte liste-dossiers" aria-labelledby="titre-documents">
          <h2 id="titre-documents">Mes factures et documents</h2>
          {#each documentsEleve as d (d.cle)}
            <div class="ligne-dossier">
              <span class="nom"><strong>{d.titre}</strong><span class="discret petit">{d.exercice.titre}</span></span>
              <span class="origine"><span class="type exo">{d.type}</span></span>
              <span class="av petit">{d.montant ? `${d.montant} CHF` : ''}</span>
              <span class="modif discret petit">{d.statut}</span>
              <span class="ouvrir-dossier"><button class="btn" onclick={() => ouvrirDocument(d.session)}>Ouvrir<span class="sr-only"> {d.titre}</span></button></span>
            </div>
          {/each}
        </section>
      {/if}
      <p class="aussi">
        Vous changez d'ordinateur ?
        <button class="btn-lien" onclick={ouvrirCopie}>Reprendre ma copie…</button>
      </p>
    {:else if page === 'papier'}
      <!-- Énoncé sur papier (phase V2, écran V2.1 de la maquette). -->
      <section class="tete-page" aria-labelledby="titre-accueil">
        <h1 id="titre-accueil">Énoncé sur papier</h1>
        <p class="accroche">Recopiez les données de la feuille de votre enseignant. Ensuite, vous saisirez le bilan d'ouverture puis les écritures, avec les numéros de pièce de la feuille.</p>
      </section>
      <form class="carte papier" onsubmit={creerPapier} novalidate>
        <div class="corps-carte grille-papier">
          <div class="large">
            <label class="bloc" for="code-papier">Code de l'exercice <span class="discret petit">(facultatif)</span></label>
            <input id="code-papier" class="champ" bind:value={codePapier} autocomplete="off" placeholder="par ex. CYCLES-K7Q" aria-describedby="aide-code" />
            <p id="aide-code" class="discret petit aide">Écrit en haut de la feuille par votre enseignant. Il associe votre copie au bon corrigé.</p>
            {#if reconnu}
              <p class="message succes" role="status"><span>
                Exercice reconnu : <b>{reconnu.exercice.raisonSociale}</b>, {LIBELLES_ANNEE[reconnu.exercice.niveau]}, exercice {periode(reconnu.exercice.debut, reconnu.exercice.fin)}.
                {reconnu.variante === 'fourni' ? "Le bilan d'ouverture est déjà rempli : vous passerez directement au journal." : "Vous saisirez vous-même le bilan d'ouverture."}
              </span></p>
            {/if}
            {#if evaluationPapier}
              <div class="info evaluation-papier" role="status">
                <b>Évaluation.</b> Pendant l'évaluation, restez sur la page : chaque sortie est notée dans votre copie. La
                théorie, Apprendre et vos autres dossiers seront fermés jusqu'à la fin.
              </div>
            {/if}
          </div>
          {#if !reconnu}
            <div class="large">
              <label class="bloc" for="raison-papier">Nom de l'entreprise</label>
              <input id="raison-papier" class="champ" bind:value={raisonPapier} autocomplete="off" />
            </div>
            <div>
              <label class="bloc" for="forme-papier">Forme juridique</label>
              <select id="forme-papier" class="champ" bind:value={formePapier}>
                <option value="raison individuelle">Raison individuelle</option>
                <option value="Sàrl">Sàrl</option>
                <option value="SA">SA</option>
              </select>
            </div>
            <div>
              <label class="bloc" for="niveau-papier">Votre année</label>
              <select id="niveau-papier" class="champ" bind:value={niveauPapier} aria-describedby="aide-niveau">
                {#each ['CFC1', 'CFC2', 'MP'] as const as n}<option value={n}>{LIBELLES_ANNEE[n]}</option>{/each}
              </select>
              <p id="aide-niveau" class="discret petit aide">Les comptes proposés sont ceux du plan du cours de cette année.</p>
            </div>
            <div>
              <label class="bloc" for="debut-papier">Début de l'exercice</label>
              <input id="debut-papier" class="champ num" bind:value={debutPapier} placeholder="JJ.MM.AAAA" autocomplete="off" />
            </div>
            <div>
              <label class="bloc" for="fin-papier">Fin de l'exercice</label>
              <input id="fin-papier" class="champ num" bind:value={finPapier} placeholder="JJ.MM.AAAA" autocomplete="off" />
            </div>
          {/if}
        </div>
        <div class="corps-carte identite">
          <h2 class="sous-titre">Vos informations <span class="discret petit">pour votre copie</span></h2>
          <div class="grille">
            <div><label class="bloc" for="prenom-papier">Prénom</label><input id="prenom-papier" class="champ" bind:value={prenom} autocomplete="given-name" /></div>
            <div><label class="bloc" for="nom-papier">Nom</label><input id="nom-papier" class="champ" bind:value={nom} autocomplete="family-name" /></div>
            <div><label class="bloc" for="classe-papier">Classe</label><input id="classe-papier" class="champ" bind:value={classe} placeholder="par ex. 1CFC3" /></div>
          </div>
        </div>
        {#if erreursPapier.length}
          <div class="alerte" role="alert" style="margin:0 20px 16px"><ul>{#each erreursPapier as e}<li>{e}</li>{/each}</ul></div>
        {/if}
        <div class="actions">
          <button type="button" class="btn" onclick={() => etat.ouvrirRubrique('exercices')}>Annuler</button>
          <button type="submit" class="btn btn-principal btn-grand">Créer le dossier</button>
        </div>
      </form>
    {:else if page === 'theorie' && etat.coursBloque}
      <p class="message information" role="status">La théorie n'est pas disponible pendant une évaluation. Elle sera de nouveau ouverte quand vous aurez terminé l'évaluation.</p>
    {:else if page === 'theorie'}
      <!-- Théorie ouverte sans exercice : l'élève choisit son année. Fichier chargé à la demande. -->
      <Differe charger={() => import('./Theorie.svelte')} props={{ libre: true }} />
    {:else}
      <section class="tete-page tete-dossiers" aria-labelledby="titre-accueil">
        <div>
          <h1 id="titre-accueil">{page === 'evaluation' ? 'Évaluation' : 'Exercices'}</h1>
          {#if page === 'evaluation'}<p class="accroche">Ouvrez le fichier remis par votre enseignant. À la fin, vous rendez votre copie dans Google Classroom.</p>{/if}
        </div>
        {#if page === 'exercices'}<button class="btn" onclick={() => (fenetre = 'recu')}>J'ai reçu un exercice</button>{/if}
      </section>
      {#if exRecu && !exLien}
        {@render carteLien('Exercice reçu de votre enseignant', exRecu)}
      {/if}
      {#if exLien}
        {@render carteLien('Exercice donné par votre enseignant', exLien)}
      {:else if lienId}
        <div class="alerte" role="alert">Ce lien ne correspond à aucun exercice du logiciel. Demandez un nouveau lien à votre enseignant, ou choisissez l'exercice dans la liste.</div>
      {/if}
      {#if page === 'evaluation'}
        <div class="actions-evaluation">
          <button class="btn btn-principal btn-grand" onclick={ouvrirFichier}>Ouvrir le fichier de l'évaluation</button>
          <button class="btn btn-grand" onclick={() => etat.ouvrirRubrique('papier')}>Entrer le code d'un énoncé papier</button>
        </div>
        {#if evaluations.length}
          <section class="carte" aria-labelledby="titre-evaluations">
            <h2 id="titre-evaluations">Mes évaluations</h2>
            <div class="cartes-exo premiers">{#each evaluations as ex (ex.id)}{@render carteExercice(ex)}{/each}</div>
          </section>
        {/if}
      {:else}
        <div class="outils">
          {@render choixAnnee()}
          <input class="champ recherche" type="search" bind:value={recherche} placeholder="Rechercher : bilan, TVA, salaires" aria-label="Rechercher un exercice" />
        </div>
        {#if importesEntrainement.length && !rechercheActive}
          <section class="carte" aria-labelledby="titre-recus">
            <h2 id="titre-recus">Exercices reçus de votre enseignant</h2>
            <div class="cartes-exo premiers">{#each importesEntrainement as ex (ex.id)}{@render carteExercice(ex)}{/each}</div>
          </section>
        {/if}
        <section class="carte blocs" id="choisir-exercice" aria-label="Liste des exercices">
          {#key rechercheActive ? 'recherche' : annee}
            {#each rechercheActive ? resultats : groupes as g, i (g.cle)}
              <details id={`bloc-${g.cle}`} open={rechercheActive || (blocOuvert ? g.cle === blocOuvert : i === 0)}>
                <summary class="ligne-bloc">
                  {#if g.num}<span class="rang num" aria-hidden="true">{g.num}</span>{/if}
                  <strong class="nom">{g.titre}</strong><span class="nb">{pluriel(g.exercices.length, 'exercice')}</span><span class="chevron" aria-hidden="true">›</span>
                </summary>
                {#if g.cle === 'entreprise'}
                  <!-- Comment se passe la comptabilité dans une PME (01.12.2026) : le parcours réel, en cinq temps. -->
                  <div class="pratique">
                    <p>Au bureau, personne ne vous dicte les opérations : vous partez des pièces, vous les comptabilisez et vous contrôlez que tout concorde.</p>
                    <details>
                      <summary>Comment se passe la comptabilité dans une PME</summary>
                      <ol>
                        <li><strong>Les pièces arrivent</strong> : factures des fournisseurs, relevé de la banque, tickets de caisse, inventaires. Pas d'écriture sans pièce (art. 957a CO).</li>
                        <li><strong>On les trie</strong> : à comptabiliser, déjà comptabilisée, privée, à classer.</li>
                        <li><strong>On les comptabilise</strong> dans le logiciel : date, numéro de pièce, comptes, montant.</li>
                        <li><strong>On contrôle que tout concorde</strong> : le compte Banque avec le relevé, la caisse avec le comptage, les clients avec les factures ouvertes.</li>
                        <li><strong>On clôture</strong> : le logiciel établit le bilan et le compte de résultat ; on vérifie chaque poste avant de boucler.</li>
                      </ol>
                    </details>
                  </div>
                {/if}
                <div class="cartes-exo">{#each g.exercices as ex (ex.id)}{@render carteExercice(ex)}{/each}</div>
              </details>
            {:else}
              <p class="vide">Aucun exercice ne correspond à votre recherche. Essayez un autre mot.</p>
            {/each}
          {/key}
        </section>
      {/if}
    {/if}
  </main>
  <PiedSite />
</div>

{#snippet carteLien(titre: string, ex: Exercice)}
  <section class="carte lien" aria-labelledby="titre-lien">
    <h2 id="titre-lien">{titre}</h2>
    <div class="corps-carte">
      <div><strong>{ex.titre}</strong><br /><span class="discret petit">{etiquetteNiveau(ex)} · {LIBELLES_MODE[ex.mode]} · {contenuDe(ex)}</span></div>
      <button class="btn btn-principal" onclick={() => ouvrirDepart(ex)}>Ouvrir l'exercice <span class="fleche" aria-hidden="true">→</span></button>
    </div>
  </section>
{/snippet}

{#if exDepart}
  {@const ex = exDepart}
  {@const [nomEntreprise, sujet] = couper(ex.titre)}
  <Fenetre titre={nomEntreprise} fermer={fermerFenetres}>
    <form class="fenetre-depart" onsubmit={commencer} novalidate>
      <div class="resume">
        {#if sujet}<p>{sujet}</p>{/if}
        <p class="discret petit">{etiquetteNiveau(ex)} · {LIBELLES_MODE[ex.mode]} · {contenuDe(ex)}</p>
        {#if ex.sujets?.length}<p class="discret petit">{ex.sujets.join(' · ')}</p>{/if}
      </div>
      {#if modifierIdentite}
        <div class="grille">
          <div>
            <label class="bloc" for="prenom">Prénom</label>
            <input id="prenom" class="champ" bind:value={prenom} data-premier autocomplete="given-name" aria-invalid={erreurs.length > 0 && !prenom.trim()} aria-describedby={erreurs.length ? 'erreurs-identite' : undefined} />
          </div>
          <div>
            <label class="bloc" for="nom">Nom</label>
            <input id="nom" class="champ" bind:value={nom} autocomplete="family-name" aria-invalid={erreurs.length > 0 && !nom.trim()} aria-describedby={erreurs.length ? 'erreurs-identite' : undefined} />
          </div>
          <div>
            <label class="bloc" for="classe">Classe</label>
            <input id="classe" class="champ" bind:value={classe} placeholder="par ex. 1CFC3" aria-invalid={erreurs.length > 0 && !classe.trim()} aria-describedby={erreurs.length ? 'erreurs-identite' : undefined} />
          </div>
        </div>
        <p class="discret petit">Pour votre copie. Demandé une seule fois, reste dans ce navigateur.</p>
      {:else}
        <p>Votre copie sera au nom de <b>{prenom} {nom}</b>, {classe}. <button type="button" class="btn-lien" onclick={changerIdentite}>Modifier</button></p>
      {/if}
      {#if erreurs.length}
        <div class="alerte" id="erreurs-identite" role="alert"><ul>{#each erreurs as e}<li>{e}</li>{/each}</ul></div>
      {/if}
      {#if confirmer && eleveConnu}
        <div class="alerte confirmation" role="alert">
          Ce navigateur contient le travail de {eleveConnu.prenom} {eleveConnu.nom}. Si vous n'êtes pas cette personne, ce
          travail sera effacé pour laisser la place au vôtre. S'il doit être rendu, reprenez-le d'abord et cliquez sur
          « Exporter ma copie ».
          <div class="boutons-fenetre">
            <button type="submit" class="btn btn-danger">Effacer et commencer</button>
            <button type="button" class="btn" onclick={() => (confirmer = false)}>Annuler</button>
          </div>
        </div>
      {:else}
        <div class="boutons-fenetre">
          <button type="submit" class="btn btn-principal btn-grand" data-premier>{etat.sessionDe(ex.id) ? 'Reprendre' : 'Commencer'}</button>
          <button type="button" id="bouton-imprimer" class="btn btn-grand" aria-expanded={imprimerOuvert} aria-controls="panneau-impression" onclick={basculerImpression}>Imprimer l'énoncé</button>
          <button type="button" class="btn-lien" onclick={fermerFenetres}>Annuler</button>
        </div>
      {/if}
    </form>
    {#if imprimerOuvert}
      <!-- Énoncé à imprimer depuis la liste (demande de l'enseignant du 02.12.2026) ; corrigé seulement pour l'enseignant. -->
      {@const duCatalogue = exercicesDemo.includes(ex)}
      <section class="panneau-impression" id="panneau-impression" aria-labelledby="titre-impression">
        <div class="entete-impression">
          <h3 id="titre-impression" tabindex="-1">Imprimer l'énoncé</h3>
          <button type="button" class="btn btn-petit" onclick={fermerImpression}>Fermer</button>
        </div>
        <Differe charger={() => import('../composants/ImprimerExercice.svelte')} props={{ ex, avecCorrige: enseignant.deverrouille && duCatalogue, sansCode: !duCatalogue }} />
        {#if !enseignant.deverrouille}<p class="discret petit">Enseignants : le corrigé s'imprime dans l'espace enseignant, onglet « Dossiers ».</p>{/if}
      </section>
    {/if}
  </Fenetre>
{:else if fenetre === 'recu'}
  <Fenetre titre="J'ai reçu un exercice" fermer={fermerFenetres}>
    <div class="choix-recu">
      <p>Que vous a remis votre enseignant ?</p>
      <button class="carte-acces" data-premier onclick={ouvrirFichier}><strong>Un fichier</strong><span>Exercice, copie corrigée ou situation du simulateur, téléchargé depuis Google Classroom</span></button>
      <button class="carte-acces" onclick={() => { fermerFenetres(); etat.ouvrirRubrique('papier'); }}><strong>Une feuille avec un code</strong><span>Le code est imprimé en haut de l'énoncé</span></button>
      <button class="carte-acces" onclick={ouvrirCopie}><strong>Reprendre ma copie…</strong><span>Commencée sur un autre ordinateur, fichier {EXT_COPIE}</span></button>
      <div class="boutons-fenetre"><button class="btn-lien" onclick={fermerFenetres}>Annuler</button></div>
    </div>
  </Fenetre>
{:else if fenetre === 'demo'}
  <Fenetre titre="Une écriture en démonstration" fermer={fermerFenetres} large>
    <div class="fenetre-demo">
      <p>Une opération, deux comptes, et le bilan bouge sous vos yeux.</p>
      <DemoEcriture joue={demoJouee} />
      <div class="boutons-fenetre">
        <button class="btn btn-principal btn-grand" data-premier onclick={basculerDemo}>{demoJouee ? 'Rejouer la démonstration' : 'Valider cette écriture'}</button>
        <button class="btn-lien" onclick={fermerFenetres}>Fermer</button>
      </div>
    </div>
  </Fenetre>
{/if}

<style>
  .page { min-height: 100%; display: flex; flex-direction: column; }
  .contenu { flex: 1; width: 100%; max-width: 1120px; margin: 0 auto; padding: 40px 20px 56px; display: flex; flex-direction: column; gap: var(--e-5); }
  .contenu > * { margin-block: 0; }
  .tete-page h1 { font-size: var(--t-titre); line-height: 1.08; letter-spacing: var(--interlettrage-titre); text-wrap: balance; }
  .accroche { margin: 10px 0 0; font-size: var(--t-17); color: var(--c-texte-corps); max-width: 60ch; line-height: 1.5; }
  .fleche { display: inline-block; transition: transform 0.15s; }
  button:hover .fleche { transform: translateX(3px); }
  .petit { font-size: var(--t-13); }
  .messages-import { display: grid; gap: var(--e-3); }
  .surtitre-carte { margin: 0 0 var(--e-1); }
  .a-exporter { color: var(--c-alerte-texte); font-weight: 600; }

  /* Année de formation, sur l'accueil et sur la page des exercices. */
  .annees { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; width: fit-content; max-width: 100%; background: var(--c-segments); border-radius: 26px; }
  .annees button { font: inherit; font-size: var(--t-15); border: 0; background: none; border-radius: var(--r-pilule); min-height: 44px; padding: 0 var(--e-4); font-weight: 600; color: var(--c-texte); cursor: pointer; }
  .annees button:hover { background: var(--c-survol); }
  .annees button[aria-pressed='true'] { background: var(--c-action); color: var(--c-sur-action); }

  /* Accueil : un exercice à commencer ou à reprendre, et deux autres accès. */
  .depart { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: var(--e-5); }
  .vedette { background: var(--c-fond); padding: var(--e-5); display: flex; flex-direction: column; align-items: flex-start; gap: var(--e-2); }
  .vedette p { margin: 0; }
  .vedette h2 { font-size: var(--t-26); letter-spacing: var(--interlettrage-titre-petit); line-height: 1.2; }
  .vedette .btn { margin-top: var(--e-3); }
  .acces { display: grid; gap: var(--e-4); }
  .carte-acces {
    font: inherit; text-align: left; cursor: pointer; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: var(--e-4) var(--e-5);
    border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-5); background: var(--c-fond); color: var(--c-texte-2); min-height: var(--h-cible);
  }
  .carte-acces:hover { border-color: var(--c-encre); }
  .carte-acces strong { color: var(--c-encre); font-size: var(--t-17); }
  .a-essayer p { margin: 0 0 var(--e-1); }

  /* Blocs d'exercices : lignes de l'accueil et blocs dépliables de la page. */
  .ligne-bloc, .tete-blocs { display: flex; align-items: center; gap: var(--e-3); padding: var(--e-3) 20px; min-height: 60px; }
  .tete-blocs h2 { font-size: var(--t-20); }
  .ligne-bloc { font: inherit; width: 100%; border: 0; background: none; color: var(--c-encre); text-align: left; cursor: pointer; list-style: none; }
  .ligne-bloc::-webkit-details-marker { display: none; }
  .ligne-bloc:hover { background: var(--c-survol); }
  .ligne-bloc:focus-visible { outline-offset: -3px; }
  .blocs > * + * { border-top: 1px solid var(--c-bordure-3); }
  .blocs details { scroll-margin-top: 130px; }
  .nom { font-weight: 600; }
  .nb { margin-left: auto; font-size: var(--t-14); color: var(--c-texte-2); white-space: nowrap; }
  .rang { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 1.5px solid var(--c-encre); display: grid; place-items: center; font-size: var(--t-14); font-weight: 600; }
  .chevron { font-size: var(--t-20); color: var(--c-texte-2); transition: transform 0.15s; }
  details[open] > summary > .chevron { transform: rotate(90deg); }
  .outils { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--e-3); }
  .recherche { width: 320px; max-width: 100%; min-height: 44px; }
  .cartes-exo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 4px 20px 20px; }
  .cartes-exo.premiers { padding-top: 20px; }
  .exercice {
    font: inherit; text-align: left; display: flex; gap: 12px; align-items: center; padding: 14px 16px; border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-3);
    cursor: pointer; background: var(--c-fond); color: var(--c-texte); transition: border-color 0.12s;
  }
  .exercice:hover { border-color: var(--c-encre); }
  .exercice strong { color: var(--c-encre); }
  .infos { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .detail { display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; }
  .pratique { padding: 0 20px var(--e-3); color: var(--c-texte-corps); max-width: 75ch; }
  .pratique p { margin: 0 0 var(--e-2); }
  .pratique summary { cursor: pointer; font-weight: 600; min-height: 24px; }
  .pratique ol { margin: var(--e-2) 0 0; padding-left: var(--e-5); display: grid; gap: var(--e-2); }
  .actions-evaluation { display: flex; flex-wrap: wrap; gap: var(--e-3); }
  .lien { border-left: 4px solid var(--c-marque); }
  .lien .corps-carte { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--e-3); }
  .vide { padding: 18px 20px; color: var(--c-texte-2); margin: 0; text-align: left; }
  .rien { padding: var(--e-5); display: grid; gap: var(--e-2); justify-items: start; }
  .rien p { margin: 0 0 var(--e-2); }

  /* Fenêtres. */
  .fenetre-depart, .choix-recu, .fenetre-demo { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--e-4); margin-top: var(--e-1); }
  .fenetre-depart p, .choix-recu p, .fenetre-demo p { margin: 0; }
  .resume { display: grid; gap: 4px; }
  .boutons-fenetre { display: flex; flex-wrap: wrap; align-items: center; gap: var(--e-3); }
  .confirmation .boutons-fenetre { margin-top: var(--e-3); }
  .sous-titre { font-size: var(--t-15); margin: 0 0 12px; display: flex; gap: 8px; align-items: baseline; }
  .grille { display: grid; grid-template-columns: 1fr 1fr 150px; gap: 14px; }
  .identite { border-top: 1px solid var(--c-bordure-2); background: var(--c-zebra); }
  .actions { display: flex; justify-content: flex-end; gap: 14px; padding: 14px 20px; border-top: 1px solid var(--c-bordure-2); }
  .evaluation-papier { margin-top: var(--e-3); font-size: var(--t-14); }

  /* Mes dossiers, énoncé sur papier. */
  .type { display: inline-block; font-size: var(--t-12); font-weight: 700; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
  .type.dossier { background: var(--c-credit-pale); color: var(--c-credit-texte); border: 1px solid var(--c-credit-pale); }
  .type.exo { background: var(--c-debit-pale); color: var(--c-debit-texte); }
  .etat { font-size: var(--t-12); font-weight: bold; white-space: nowrap; }
  .etat.encours { color: var(--c-avert); }
  .etat.fini { color: var(--c-ok); }
  .tete-dossiers { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--e-4); flex-wrap: wrap; }
  .tete-dossiers .accroche { margin-top: var(--e-2); }
  .actions-dossiers { display: flex; gap: var(--e-2); flex-wrap: wrap; }
  .liste-dossiers .ligne-dossier { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.9fr) auto; gap: var(--e-3); align-items: center; padding: var(--e-3) var(--e-5); border-top: 1px solid var(--c-bordure-3); }
  .liste-dossiers .ligne-dossier.tete { border-top: 0; font-size: var(--t-13); font-weight: 600; color: var(--c-texte-2); background: var(--c-fond-tete); }
  .ligne-dossier .nom { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .ligne-dossier .nom strong { color: var(--c-encre); }
  .ligne-dossier .origine { display: flex; flex-wrap: wrap; gap: 4px; }
  .ligne-dossier .av { display: flex; flex-direction: column; gap: 4px; }
  .type.fichier { background: var(--c-fond-2); color: var(--c-texte-2); }
  .type.papier { background: var(--c-orange-doux); color: var(--c-credit-texte); }
  .grille-papier { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--e-4); }
  .grille-papier .large { grid-column: 1 / -1; }
  .grille-papier .aide { margin: 4px 0 0; }
  .grille-papier .message { margin: var(--e-3) 0 0; }
  .papier .actions { justify-content: flex-end; }
  .panneau-impression { margin: var(--e-4) 0 0; padding: var(--e-3) var(--e-4); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); background: var(--c-fond); display: grid; gap: var(--e-2); }
  .entete-impression { display: flex; justify-content: space-between; align-items: center; gap: var(--e-2); }
  .entete-impression h3 { margin: 0; font-size: var(--t-15); }
  .panneau-impression .petit { margin: 0; }
  .entete-impression h3:focus { outline: none; }
  .reprise-avancement { margin-top: 6px; display: flex; align-items: center; gap: 6px 10px; flex-wrap: wrap; }

  @media (max-width: 760px) {
    .depart, .cartes-exo { grid-template-columns: minmax(0, 1fr); }
    .liste-dossiers .ligne-dossier { grid-template-columns: minmax(0, 1fr) auto; gap: 6px var(--e-3); padding: var(--e-3) var(--e-4); }
    .liste-dossiers .ligne-dossier.tete { display: none; }
    .ligne-dossier .origine, .ligne-dossier .av, .ligne-dossier .modif { grid-column: 1; }
    .ligne-dossier .ouvrir-dossier { grid-column: 2; grid-row: 1 / span 4; align-self: center; }
    .grille-papier { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 640px) {
    .contenu { padding: 24px 16px 40px; }
    .annees { display: grid; grid-template-columns: 1fr 1fr; width: 100%; }
    .annees button { padding: 0 var(--e-2); font-size: var(--t-14); }
    .a-essayer .discret { display: block; }
    .vedette { padding: var(--e-4); }
    .vedette .btn { align-self: stretch; justify-content: center; }
    .vedette h2 { font-size: var(--t-20); }
    .carte-acces { padding: var(--e-3) var(--e-4); }
    .ligne-bloc, .tete-blocs { padding: var(--e-3) var(--e-4); }
    .cartes-exo { padding: 4px var(--e-3) var(--e-3); }
    .cartes-exo.premiers { padding-top: var(--e-3); }
    .recherche { width: 100%; }
    .grille { grid-template-columns: 1fr 1fr; }
  }
  @media (prefers-reduced-motion: reduce) {
    .fleche, .chevron, .exercice { transition: none; }
    button:hover .fleche { transform: none; }
  }
</style>
