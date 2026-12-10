<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { etat } from '../etat.svelte';
  import ChoixTheme from '../composants/ChoixTheme.svelte';
  import { lireProgression } from '../../io/apprendre';
  import { aRevoir, etatNotion } from '../../engine/revision';
  import { MODULES, parcoursModule } from '../../data/apprendre';
  import { estDossier, exercicesDemo } from '../../data/demos';
  import { ETAPES_CFC1, etapeCfc1, rangDansEtape } from '../../data/etapes-cfc1';
  import { classerExercices, estModuleFacturation, etiquetteNiveau, filiereDe, LIBELLES_FILIERE, LIBELLES_MODE, LIBELLES_PARCOURS, PARCOURS_CFC, parcoursDe, type Exercice, type Filiere, type Parcours } from '../../engine/exercice';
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
  import { programmeDe, LIBELLES_ETAT_CHAPITRE } from '../../data/programme';

  /** Page affichée : l'accueil, le choix d'un exercice ou l'évaluation (onglets du bandeau). */
  const page = $derived(etat.pageAccueil);
  /** Espace Facturation (maquette onglet-facturation.html, validée le 30.11.2026) : exercices du module seulement. */
  const espaceFacturation = $derived(page === 'facturation' || page === 'facturation-evaluation');
  const pageEvaluation = $derived(page === 'evaluation' || page === 'facturation-evaluation');
  /** Rubrique « Comme en entreprise » (01.12.2026) : exercices tels qu'au bureau, seulement ici. */
  const espaceEntreprise = $derived(page === 'entreprise');

  // ---- Travail en cours (reprise) ----
  /** Session au moment de l'ouverture de l'accueil : sert seulement à préremplir le formulaire. */
  const depart = etat.genre === 'travail' ? etat.session : (Object.values(etat.autres)[0] ?? null);
  const enCours = $derived(etat.genre === 'travail' ? etat.session : null);
  const av = $derived(enCours ? avancementSession(enCours) : null);
  const correction = $derived(enCours ? avecCorrection(enCours) : false);
  const exporte = $derived(enCours ? statutExport(dossierDeLEnonce(enCours.exercice, enCours.dossier, enCours.archives).dossier, $state.snapshot(enCours.fiches), enCours.dernierExport) : 'vide');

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
        choix = ex.id;
        montrer(typeDe(ex), ex);
      })
      .catch((e) => {
        erreurImport = e instanceof ErreurFichier ? e.message : "Ce lien n'a pas pu être lu.";
        montrer('entrainement');
      });
  }
  const tous = $derived([...importes, ...exercicesDemo]);
  let erreurImport = $state('');

  /** Simulateur d'entreprise : un groupe ouvre le fichier de situation remis par l'enseignant. */
  async function ouvrirSituation() {
    erreurImport = '';
    const [f] = await choisirFichiers(`${EXT_SITUATION},.json`);
    if (!f) return;
    try {
      simulationEleve.ouvrir(await lireSituation(f.texte));
    } catch (e) {
      erreurImport = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  async function ouvrirFichier() {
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
      choix = ex.id;
      // Copie en attente de son exercice : elle est reprise dès que l'exercice reçu est ouvert.
      if (copieEnAttente?.exerciceId === ex.id) {
        const c = copieEnAttente;
        copieEnAttente = null;
        infoImport = '';
        return void reprendreCopie(c, ex);
      }
      montrer(typeDe(ex), ex);
    } catch (e) {
      erreurImport = e instanceof ErreurFichier ? e.message : "Le fichier n'a pas pu être lu.";
    }
  }

  // ---- Reprise d'une copie exportée (postes partagés, audit du 24.11.2026) ----
  /** Copie d'un exercice reçu par fichier, en attente de ce fichier d'exercice. */
  let copieEnAttente = $state<Copie | null>(null);
  let infoImport = $state('');

  async function ouvrirCopie() {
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
      infoImport = `Cette copie concerne « ${c.exerciceTitre} », un exercice remis par fichier. Ouvrez d'abord ce fichier avec « Ouvrir un exercice reçu… » : votre copie sera reprise aussitôt.`;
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

  let filiere = $state<Filiere>(exLien ? filiereDe(exLien) : (etat.prefs.filiere ?? (depart ? filiereDe(depart.exercice) : 'CFC')));
  // « Comme en entreprise » : une formation sans exercice dans la rubrique n'est pas proposée (01.12.2026).
  $effect(() => {
    if (espaceEntreprise && !exercicesDemo.some((e) => e.entreprise && filiereDe(e) === filiere)) {
      const autre = (['CFC', 'MP'] as const).find((x) => exercicesDemo.some((e) => e.entreprise && filiereDe(e) === x));
      if (autre) filiere = autre;
    }
  });
  function choisirFiliere(f: Filiere) {
    filiere = f;
    etat.prefs.filiere = f;
  }
  /** Onglets de la liste (choix de l'enseignant le 18.11.2026) : l'évaluation regroupe formative et sommative. */
  type TypeListe = 'entrainement' | 'evaluation';
  const typeDe = (ex: Exercice): TypeListe => (ex.mode === 'entrainement' ? 'entrainement' : 'evaluation');
  /** La liste suit la page : entraînement sur « Exercices », formative et sommative sur « Évaluation ». */
  const typeListe = $derived<TypeListe>(pageEvaluation ? 'evaluation' : 'entrainement');
  /** Page de la liste ; un exercice du module Facturation (fichier, lien #ex=) s'ouvre dans l'espace Facturation. */
  const montrer = (t: TypeListe, ex?: Exercice) =>
    etat.ouvrirRubrique(ex && estModuleFacturation(ex)
      ? (t === 'evaluation' ? 'facturation-evaluation' : 'facturation')
      : t === 'evaluation' ? 'evaluation' : ex?.entreprise ? 'entreprise' : 'exercices');
  // Lien direct vers une évaluation, ou vers un exercice du module Facturation : la bonne page dès l'arrivée.
  if (exLien && etat.pageAccueil === 'exercices') {
    const ev = typeDe(exLien) === 'evaluation';
    etat.pageAccueil = estModuleFacturation(exLien) ? (ev ? 'facturation-evaluation' : 'facturation') : ev ? 'evaluation' : exLien.entreprise ? 'entreprise' : 'exercices';
  }
  let recherche = $state('');
  let voirExercices = $state(true);
  let voirDossiers = $state(true);

  const correspond = (ex: Exercice) => {
    const r = normaliser(recherche.trim());
    if (!r) return true;
    return normaliser([ex.titre, ex.raisonSociale, ...(ex.sujets ?? [])].join(' ')).includes(r);
  };
  const visible = (ex: Exercice) =>
    typeDe(ex) === typeListe && estModuleFacturation(ex) === espaceFacturation && !!ex.entreprise === espaceEntreprise && (estDossier(ex) ? voirDossiers : voirExercices) && correspond(ex);
  const importesVisibles = $derived(importes.filter((ex) => typeDe(ex) === typeListe && estModuleFacturation(ex) === espaceFacturation && !!ex.entreprise === espaceEntreprise));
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
  /** Exercice choisi, rappelé dans la barre « Commencer » toujours visible en bas de la liste. */
  const exChoisi = $derived(tous.find((x) => x.id === choix && estModuleFacturation(x) === espaceFacturation && !!x.entreprise === espaceEntreprise));
  const rechercheActive = $derived(recherche.trim().length > 0);
  /**
   * Parcours CFC depuis l'ORFO 23 (maquette `parcours-orfo23.html`, validée le 29.11.2026) : un onglet par année ;
   * ce qui dépasse le programme de l'année (manuel CREME) va dans « Pour aller plus loin », replié.
   */
  const departCfc = exLien ?? depart?.exercice;
  let parcoursChoisi = $state<Parcours>(departCfc && filiereDe(departCfc) === 'CFC' ? parcoursDe(departCfc) : 'cfc1');
  /**
   * Années proposées : toutes, sauf dans « Comme en entreprise » (01.12.2026), où seules les années qui ont des
   * exercices s'affichent ; l'année affichée est alors la première qui en a, si la dernière choisie n'en a pas.
   */
  const parcoursProposes = $derived(
    espaceEntreprise ? PARCOURS_CFC.filter((p) => exercicesDemo.some((ex) => ex.entreprise && filiereDe(ex) === 'CFC' && parcoursDe(ex) === p)) : PARCOURS_CFC,
  );
  const parcoursAffiche = $derived(parcoursProposes.includes(parcoursChoisi) ? parcoursChoisi : (parcoursProposes[0] ?? parcoursChoisi));
  /** Option Finances : la clôture courante est en 2ème CFC (CREME, vol. 3) ; il reste TVA, salaires et synthèses. */
  const TITRES_FINANCES: Record<number, string> = { 2: 'TVA', 3: 'Salaires et charges sociales', 4: 'Synthèse de plusieurs chapitres' };
  type Groupe = { cle: string; num: string; titre: string; detail: string; plusLoin: boolean; visibles: Exercice[] };
  const groupes = $derived.by((): Groupe[] => {
    const nb = (n: number) => `${n} ${n > 1 ? 'exercices' : 'exercice'}`;
    if (espaceFacturation) {
      return [1, 2, 3, 4]
        .map((e) => ({ cle: `fact|${e}`, num: String(e), titre: TITRES_ETAPES[e]!, detail: '2ème CFC · CREME, vol. 3, ch. 25', plusLoin: false, visibles: exercicesDemo.filter((x) => etapeFacturation(x) === e && visible(x)) }))
        .filter((g) => g.visibles.length > 0)
        .map((g) => ({ ...g, detail: `${g.detail} · ${nb(g.visibles.length)}` }));
    }
    if (filiere === 'MP') {
      return classerExercices(exercicesDemo)
        .filter((g) => g.filiere === 'MP')
        .map((g) => ({ cle: `MP|${g.difficulte}`, num: String(g.difficulte), titre: g.titre || `Niveau ${g.difficulte}`, detail: `Niveau ${g.difficulte}`, plusLoin: false, visibles: g.exercices.filter(visible) }))
        .filter((g) => g.visibles.length > 0)
        .map((g) => ({ ...g, detail: `${g.detail} · ${nb(g.visibles.length)}` }));
    }
    // Une recherche porte sur les trois années CFC.
    const parcours = rechercheActive ? PARCOURS_CFC : [parcoursAffiche];
    const out: Groupe[] = [];
    for (const p of parcours) {
      const exs = exercicesDemo.filter((ex) => filiereDe(ex) === 'CFC' && parcoursDe(ex) === p);
      if (p === 'finances') {
        for (const g of classerExercices(exs)) {
          out.push({ cle: `${p}|${g.difficulte}`, num: String(g.difficulte - 1), titre: TITRES_FINANCES[g.difficulte] ?? g.titre.replace(' (option Finances)', ''), detail: LIBELLES_PARCOURS[p], plusLoin: false, visibles: g.exercices.filter(visible) });
        }
      } else if (p === 'cfc1' && !rechercheActive) {
        // 1ère CFC : étapes numérotées dans l'ordre des cours (maquette `exercices-1cfc.html`, validée le 01.12.2026).
        const auProgramme = exs.filter((x) => !x.plusLoin && visible(x));
        ETAPES_CFC1.forEach((e, i) => {
          const visibles = auProgramme.filter((x) => etapeCfc1(x.id) === i + 1).sort((a, b) => rangDansEtape(a.id) - rangDansEtape(b.id));
          out.push({ cle: `${p}|${i + 1}`, num: String(i + 1), titre: e.titre, detail: LIBELLES_PARCOURS[p], plusLoin: false, visibles });
        });
        out.push({ cle: p, num: '', titre: 'Au programme', detail: LIBELLES_PARCOURS[p], plusLoin: false, visibles: auProgramme.filter((x) => etapeCfc1(x.id) === 0) });
        out.push({ cle: `${p}|loin`, num: '', titre: 'Pour aller plus loin', detail: `${LIBELLES_PARCOURS[p]} · au-delà du programme`, plusLoin: true, visibles: exs.filter((x) => x.plusLoin && visible(x)) });
      } else {
        out.push({ cle: p, num: '', titre: rechercheActive ? `${LIBELLES_PARCOURS[p]} · au programme` : 'Au programme', detail: LIBELLES_PARCOURS[p], plusLoin: false, visibles: exs.filter((x) => !x.plusLoin && visible(x)) });
        out.push({ cle: `${p}|loin`, num: '', titre: 'Pour aller plus loin', detail: `${LIBELLES_PARCOURS[p]} · au-delà du programme`, plusLoin: true, visibles: exs.filter((x) => x.plusLoin && visible(x)) });
      }
    }
    return out.filter((g) => g.visibles.length > 0).map((g) => ({ ...g, detail: `${g.detail} · ${nb(g.visibles.length)}` }));
  });

  function etatExercice(ex: Exercice): { texte: string; classe: string } {
    const s = etat.sessionDe(ex.id);
    const a = s ? avancementSession(s) : null;
    if (!s || !a) return { texte: '', classe: '' };
    const fini = avecCorrection(s) ? a.justes === a.total : a.saisies === a.total;
    return fini ? { texte: 'Terminé', classe: 'fini' } : { texte: `En cours · ${a.saisies} / ${a.total}`, classe: 'encours' };
  }

  // Autres exercices commencés dans ce navigateur (l'exercice actif a sa propre carte).
  const autres = $derived(Object.values(etat.autres).sort((a, b) => (b.derniereActivite ?? '').localeCompare(a.derniereActivite ?? '')));
  /** Page « Mes dossiers » : le travail actif et les autres exercices commencés, du plus récent au plus ancien. */
  const dossiers = $derived(etat.dossiersEleve);
  /** Origine d'un dossier : exercice ou dossier de pièces du logiciel, simulateur, ou fichier remis par l'enseignant. */
  function origineDe(ex: Exercice): { texte: string; classe: string } {
    if (ex.papier) return { texte: 'Énoncé sur papier', classe: 'papier' };
    if (ex.id.startsWith('simulation-')) return { texte: "Simulateur d'entreprise", classe: 'fichier' };
    if (exercicesDemo.some((e) => e.id === ex.id)) return estDossier(ex) ? { texte: 'Dossier de pièces', classe: 'dossier' } : { texte: 'Exercice du logiciel', classe: 'exo' };
    return { texte: "Fichier de l'enseignant", classe: 'fichier' };
  }
  /** Documents validés par l'élève dans les exercices du module Facturation (page « Mes documents »). */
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
  const eleveConnu = $derived(enCours?.eleve ?? autres[0]?.eleve ?? null);

  // ---- Élève et démarrage ----
  let prenom = $state(depart?.eleve.prenom ?? '');
  let nom = $state(depart?.eleve.nom ?? '');
  let classe = $state(depart?.eleve.classe ?? '');
  let choix = $state(exLien?.id ?? depart?.exercice.id ?? '');
  /** Panneau « Imprimer l'énoncé » de l'exercice choisi : il s'ouvre au-dessus de la barre, amené à l'écran. */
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

  /** Défilement doux, sauf si l'élève a demandé moins de mouvement. */
  const defilement = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  /**
   * « Commencer » sans les informations demandées (25.11.2026, remarque de l'enseignant) : l'élève est amené au
   * premier champ vide, sinon il croit que le bouton ne fonctionne pas. Même chose pour la confirmation d'un autre élève.
   */
  async function montrerCeQuiManque() {
    await tick();
    const champ = (['prenom', 'nom', 'classe'] as const).find((id) => !({ prenom, nom, classe }[id]).trim());
    if (champ) {
      formulaire?.querySelector('.identite')?.scrollIntoView({ behavior: defilement(), block: 'center' });
      document.getElementById(champ)?.focus({ preventScroll: true });
      return;
    }
    const cible = formulaire?.querySelector('.confirmation, .alerte');
    if (cible) cible.scrollIntoView({ behavior: defilement(), block: 'center' });
    else if (!choix) document.getElementById('choisir-exercice')?.scrollIntoView({ behavior: defilement(), block: 'start' });
  }

  function commencer(e: SubmitEvent) {
    e.preventDefault();
    const err: string[] = [];
    if (!prenom.trim()) err.push('Indiquez votre prénom.');
    if (!nom.trim()) err.push('Indiquez votre nom.');
    if (!classe.trim()) err.push('Indiquez votre classe (par exemple 1CFC3).');
    const ex = exChoisi;
    if (!ex) err.push('Choisissez un exercice dans la liste.');
    erreurs = err;
    if (err.length || !ex) {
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

  // ---- Votre année (maquette `accueil-reference.html`, validée le 29.11.2026) ----
  const ANNEES: Parcours[] = ['cfc1', 'cfc2', 'finances', 'mp'];
  const NOMS_ANNEES: Record<Parcours, string> = { cfc1: '1ère CFC', cfc2: '2ème CFC', finances: 'Option Finances', mp: 'Maturité professionnelle' };
  let annee = $state<Parcours>(etat.prefs.parcours ?? (departCfc ? (filiereDe(departCfc) === 'MP' ? 'mp' : parcoursDe(departCfc)) : etat.prefs.filiere === 'MP' ? 'mp' : 'cfc1'));
  /** L'année choisie règle aussi la liste des exercices (formation et onglet de l'année). */
  function choisirAnnee(p: Parcours) {
    annee = p;
    etat.prefs.parcours = p;
    choisirFiliere(p === 'mp' ? 'MP' : 'CFC');
    if (p !== 'mp') parcoursChoisi = p;
  }
  const programme = $derived(programmeDe(annee, exercicesDemo.filter((e) => !e.entreprise), progressionApprendre));
  /**
   * Carte « Votre progression » (charte du 10.12.2026) : notions d'Apprendre de l'année dont la maîtrise est prouvée
   * (« réussie une fois » ou « confirmée »), sur les notions du programme de l'année. Seule une maîtrise prouvée compte
   * (décision du 27.11.2026) : ni points, ni badge, ni classement, rien en ligne.
   */
  const notionsMaitrisees = $derived(
    MODULES.filter((mo) => parcoursModule(mo) === annee && ['reussieUneFois', 'confirmee'].includes(etatNotion(progressionApprendre[mo.id]))).length,
  );
  /** Prochaine étape : le premier chapitre de l'année qui a des notions et dont elles ne sont pas toutes maîtrisées. */
  const prochainChapitre = $derived(programme.chapitres.find((c) => c.notions.length > 0 && c.etat !== 'reussi' && c.etat !== 'confirme') ?? null);
  /** Sur téléphone, le programme montre trois chapitres ; « Tout voir » déplie la liste (maquette, écran 2). */
  let programmeOuvert = $state(false);
  const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  /** Une ligne du programme ouvre son chapitre de théorie (demande de l'enseignant du 29.11.2026). */
  function ouvrirChapitre(id: string) {
    etat.chapitreCible = id;
    etat.ouvrirRubrique('theorie');
  }
  function ouvrirEnseignant() {
    etat.apprendre = false;
    enseignant.ouvert = true;
  }

  // Portes d'entrée : l'exercice ou l'évaluation ouvre la liste, déjà filtrée, et la fait défiler à l'écran.
  // Entreprise fil rouge : les exercices de Cycles du Léman dans l'ordre, de la 1re à la 2e année.
  const FIL_ROUGE = [
    { id: 'demo-cfc1-cycles-du-leman', etape: 'Le premier trimestre : journal, bilan, bouclement' },
    { id: 'budget-cfc2-cycles-du-leman-journee', etape: 'Le budget de la Journée du vélo électrique' },
    { id: 'budget-cfc2-cycles-du-leman-trimestre', etape: 'Le budget du 2e trimestre et les comptes' },
  ]
    .map((x) => ({ ...x, ex: exercicesDemo.find((e) => e.id === x.id) }))
    .filter((x): x is { id: string; etape: string; ex: Exercice } => !!x.ex);
  // Exercice demandé depuis la théorie (« S'exercer sur ce chapitre ») : choisi dans la liste, comme le fil rouge.
  $effect(() => {
    const id = etat.exerciceCible;
    if (!id) return;
    untrack(() => {
      etat.exerciceCible = null;
      const ex = exercicesDemo.find((e) => e.id === id);
      if (ex) choisirFilRouge(ex);
    });
  });
  function choisirFilRouge(ex: Exercice) {
    choisirFiliere(filiereDe(ex));
    if (filiereDe(ex) === 'CFC') parcoursChoisi = parcoursDe(ex);
    montrer(typeDe(ex), ex);
    recherche = '';
    choix = ex.id;
    tick().then(() => formulaire?.querySelector('.identite')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  /** Démonstration du premier écran : l'écriture a été validée par l'élève. */
  let demoJouee = $state(false);
  /** Valide l'écriture de la démonstration ; sur téléphone, amène le bilan à l'écran pour que l'effet se voie. */
  async function validerDemo() {
    demoJouee = true;
    await tick();
    const demo = document.querySelector('.premier .demo');
    if (!demo) return;
    const r = demo.getBoundingClientRect();
    if (r.bottom > window.innerHeight) {
      const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      demo.scrollIntoView({ block: 'end', behavior: calme ? 'auto' : 'smooth' });
    }
  }
  /** Phrase d'accueil de l'élève qui revient : où il en est dans son exercice. */
  const resumeRetour = $derived.by(() => {
    if (!enCours || !av) return 'Votre travail vous attend là où vous l’avez laissé.';
    const pieces = `${av.saisies} pièce${av.saisies > 1 ? 's' : ''} sur ${av.total}`;
    const debut = `Vous avez saisi ${pieces} chez ${enCours.dossier.raisonSociale}.`;
    if (correction && av.aRevoir > 0) return `${debut} Il vous en reste ${av.aRevoir} à revoir avant de continuer.`;
    if (av.saisies === av.total) return `${debut} Il reste à établir les comptes et à exporter votre copie.`;
    return debut;
  });

  let formulaire = $state<HTMLFormElement | null>(null);
  /** Portes de l'accueil : la page des exercices ou celle de l'évaluation s'ouvre, en haut. */
  const allerAuChoix = (t: TypeListe) => montrer(t);
</script>

<div class="page">
  <BandeauRubriques actif={page} />
  <main class="contenu" class:contenu-accueil={page === 'accueil'}>
    {#if page === 'accueil'}
    <!-- Accueil (charte TaCompta, maquette identite-geist.html validée le 10.12.2026) : bandes alternées papier et blanc. -->
    {#snippet garantie(texte: string)}
      <li><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>{texte}</li>
    {/snippet}
    {#snippet coche()}
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" class="coche"><path d="M5 12l5 5L20 7" /></svg>
    {/snippet}
    {#if enCours}
      <!-- L'élève revient : une seule action, reprendre (direction B de la maquette accueil-engageant). -->
      <section class="premier retour" aria-labelledby="titre-accueil">
        <div class="hero-texte">
          <p class="surtitre-hero"><span class="etiquette etiquette-noire">CFC employé·e de commerce · Maturité professionnelle</span></p>
          <h1 id="titre-accueil">Bon retour, {enCours.eleve.prenom}.</h1>
          <p class="accroche">{resumeRetour}</p>
        </div>
        <div class="prochaine">
          <p class="surtitre-carte"><span class="etiquette etiquette-verte">Votre prochaine étape</span></p>
          <h2 id="titre-reprise">{enCours.exercice.titre}</h2>
          <div class="discret petit">{etiquetteNiveau(enCours.exercice)} · {LIBELLES_MODE[enCours.exercice.mode]}</div>
          {#if av}
            <div class="reprise-avancement">
              <BarreAvancement a={av} {correction} largeur={260} /> <span class="petit num">{av.saisies} / {av.total} pièces saisies</span>
            </div>
            {#if correction}
              <div class="legende">
                <span><span class="pastille juste"></span>{av.justes} {av.justes > 1 ? 'justes' : 'juste'}{#if av.avecSolution} (dont {av.avecSolution} avec la solution){/if}</span>
                <span><span class="pastille revoir"></span>{av.aRevoir} à revoir</span>
                <span><span class="pastille saisie"></span>{av.incompletes} incomplètes</span>
                <span>{av.nonSaisies} pas encore saisies</span>
              </div>
            {/if}
          {/if}
          <div class="discret petit meta-reprise">
            {#if enCours.derniereActivite}Dernière activité : {dateHeure(enCours.derniereActivite)} · {/if}
            {#if exporte === 'a-jour' && enCours.dernierExport}Copie exportée le {dateHeure(enCours.dernierExport.le)}
            {:else if exporte === 'modifie'}<span class="a-exporter">Modifiée depuis le dernier export</span>
            {:else if exporte === 'jamais'}<span class="a-exporter">Copie jamais exportée</span>{/if}
          </div>
          <button class="btn btn-principal btn-grand" onclick={() => etat.reprendre()}>Reprendre <span class="fleche" aria-hidden="true">→</span></button>
          {#if revisionsDues > 0}
            <p class="petit discret aussi-reviser">Aussi : <b>{pluriel(revisionsDues, 'notion')} à réviser</b> dans Apprendre · <button class="btn-lien" onclick={() => etat.ouvrirRubrique('apprendre')}>Réviser</button></p>
          {/if}
        </div>
      </section>
    {:else}
      <!-- Nouvel élève : le logiciel en action, et une première écriture en un clic (direction A). -->
      <section class="premier" aria-labelledby="titre-accueil">
        <div class="hero-texte">
          <p class="surtitre-hero"><span class="etiquette etiquette-noire">CFC employé·e de commerce · Maturité professionnelle</span></p>
          <h1 id="titre-accueil">{eleveConnu ? `Bon retour, ${eleveConnu.prenom}.` : 'Passez votre première écriture.'}</h1>
          <p class="accroche">
            {#if demoJouee}Voilà ce que vous ferez ici : des écritures, et leur effet sur les comptes. Votre travail reste dans ce navigateur.
            {:else}Une opération, deux comptes, et le bilan bouge sous vos yeux. Essayez : validez l'écriture ci-contre.{/if}
          </p>
          <div class="actions-hero">
            {#if demoJouee}
              <button class="btn btn-principal btn-grand" onclick={() => allerAuChoix('entrainement')}>Continuer avec une vraie entreprise&nbsp;<span class="fleche" aria-hidden="true">→</span></button>
              <button class="btn btn-grand btn-trait" onclick={() => (demoJouee = false)}>Rejouer la démonstration</button>
            {:else}
              <button class="btn btn-principal btn-grand" onclick={validerDemo}>Valider cette écriture</button>
              <button class="btn btn-grand btn-trait" onclick={() => allerAuChoix('entrainement')}>Choisir un exercice&nbsp;<span class="fleche" aria-hidden="true">→</span></button>
            {/if}
          </div>
          <ul class="garanties">
            {@render garantie('Plan comptable PME suisse')}
            {@render garantie('Correction à chaque écriture')}
            {@render garantie("Rien n'est envoyé en ligne")}
            {@render garantie('Fonctionne hors ligne')}
          </ul>
        </div>
        <DemoEcriture joue={demoJouee} />
      </section>
    {/if}

    {#if autres.length}
      <p class="renvoi-dossiers">
        {autres.length > 1 ? `Vous avez ${autres.length} autres dossiers en cours.` : 'Vous avez un autre dossier en cours.'}
        <button class="btn-lien" onclick={() => etat.ouvrirRubrique('dossiers')}>Mes dossiers</button>
      </p>
    {/if}

      <section class="bande votre-annee" aria-labelledby="titre-annee">
        <div class="tete-annee">
          <div>
            <h2 id="titre-annee" class="titre-section">Votre année</h2>
            <p class="sous-titre-section">Le programme, les exercices et votre progression, pour votre année de formation.</p>
          </div>
          <div class="annees" role="group" aria-label="Année de formation">
            {#each ANNEES as p (p)}
              <button type="button" aria-pressed={annee === p} onclick={() => choisirAnnee(p)}>{NOMS_ANNEES[p]}</button>
            {/each}
          </div>
        </div>
        <div class="annee">
          <section class="programme" aria-labelledby="titre-programme">
            <div class="tete-programme">
              <h3 id="titre-programme">Programme {annee === 'finances' ? "de l'option Finances" : annee === 'mp' ? 'de la maturité professionnelle' : `de la ${NOMS_ANNEES[annee]}`}</h3>
              <span class="compte-programme">{pluriel(programme.exercices, 'exercice')} · {pluriel(programme.notions, 'notion')}</span>
            </div>
            <ol class="chapitres" class:replie={!programmeOuvert && programme.chapitres.length > 3}>
              {#each programme.chapitres as c, i (c.id)}
                {@const maitrise = c.etat === 'reussi' || c.etat === 'confirme'}
                <li>
                  <button type="button" class="ligne-chapitre" onclick={() => ouvrirChapitre(c.id)}>
                    <span class="rang num" class:maitrise aria-hidden="true">{#if maitrise}{@render coche()}{:else}{i + 1}{/if}</span>
                    <span class="nom">{c.titre}</span>
                    {#if c.etat}<span class={`etat-ch ${c.etat}`}>{LIBELLES_ETAT_CHAPITRE[c.etat]}</span>{:else}<span></span>{/if}
                    <span class="nb">{c.exercices ? pluriel(c.exercices, 'exercice') : ''}</span>
                    <span class="fleche" aria-hidden="true">→</span>
                  </button>
                </li>
              {/each}
            </ol>
            {#if programme.chapitres.length > 3}
              <button type="button" class="btn-lien tout-voir" onclick={() => (programmeOuvert = !programmeOuvert)} aria-expanded={programmeOuvert}>
                {programmeOuvert ? 'Voir moins' : `Voir les ${programme.chapitres.length} chapitres`}
              </button>
            {/if}
          </section>
          <div class="colonne-annee">
            {#if revisionsDues > 0}
              <p class="revision"><b>{pluriel(revisionsDues, 'notion')} à réviser aujourd'hui</b><button class="btn-lien" onclick={() => etat.ouvrirRubrique('apprendre')}>Réviser</button></p>
            {/if}
            {#if programme.notions > 0}
              <!-- Seule une maîtrise prouvée par Apprendre compte (décision du 27.11.2026) : ni points, ni badge, ni classement. -->
              <section class="progression" aria-labelledby="titre-progression">
                <h3 id="titre-progression" class="petit-titre">Votre progression</h3>
                <p class="chiffre-ligne">
                  <span class="chiffre-progression grand-chiffre">{notionsMaitrisees}</span>
                  <span class="chiffre-libelle">{notionsMaitrisees > 1 ? 'notions maîtrisées' : 'notion maîtrisée'}<br />sur {programme.notions}</span>
                </p>
                <span class="rail" aria-hidden="true"><span style:width={`${(notionsMaitrisees / programme.notions) * 100}%`}></span></span>
                {#if prochainChapitre}
                  <p class="prochaine-notion">Prochaine étape : <button type="button" class="btn-lien" onclick={() => ouvrirChapitre(prochainChapitre.id)}>{prochainChapitre.titre}</button></p>
                {/if}
              </section>
            {/if}
            <section class="fil-rouge" aria-labelledby="titre-fil">
              <span class="etiquette etiquette-jaune">Fil rouge</span>
              <h3 id="titre-fil">Suivre une entreprise : Cycles du Léman</h3>
              <p class="sous-fil">Le même magasin de vélos, de la 1ère à la 2ème CFC</p>
              <ol class="etapes-fil">
                {#each FIL_ROUGE as x, i (x.id)}
                  {@const st = etatExercice(x.ex)}
                  <li class:fait={st.classe === 'fini'}>
                    <button type="button" class="etape-fil" class:choisi={choix === x.id} onclick={() => choisirFilRouge(x.ex)}>
                      <span class="num-fil num" class:fait={st.classe === 'fini'} aria-hidden="true">{#if st.classe === 'fini'}{@render coche()}{:else}{i + 1}{/if}</span>
                      <span class="texte-fil">{x.etape}<span class="petit">{NOMS_ANNEES[parcoursDe(x.ex)]}{st.texte ? ` · ${st.texte}` : ''}</span></span>
                      <span class="fleche" aria-hidden="true">→</span>
                    </button>
                  </li>
                {/each}
                <li>
                  <div class="etape-fil simulateur">
                    <span class="num-fil num" aria-hidden="true">{FIL_ROUGE.length + 1}</span>
                    <span class="texte-fil">Simulateur d'entreprise en groupe<span class="petit">Situation remise par l'enseignant : <button class="btn-lien" onclick={ouvrirSituation}>ouvrir la situation de mon groupe</button></span></span>
                  </div>
                </li>
              </ol>
            </section>
            {#if erreurImport}<div class="alerte" role="alert">{erreurImport}</div>{/if}
          </div>
        </div>
      </section>

      <div class="portes">
        <button class="porte principale" onclick={() => { if (eleveConnu) etat.ouvrirRubrique('dossiers'); else allerAuChoix('entrainement'); }}>
          <span class="porte-espace etiquette etiquette-contour">Comptabilité</span>
          <span class="porte-titre">Tenir une comptabilité</span>
          <span class="porte-texte">Journal, comptes, bilan et bouclement d'une entreprise, avec une correction à chaque écriture.</span>
          <span class="porte-action">{eleveConnu ? 'Mes dossiers' : `${pluriel(programme.exercices, 'exercice')} et dossiers de pièces`} <span class="fleche" aria-hidden="true">→</span></span>
        </button>
        <button class="porte" onclick={() => etat.ouvrirRubrique('apprendre')}>
          <span class="porte-espace etiquette etiquette-contour">Cours</span>
          <span class="porte-titre">Apprendre une notion</span>
          <span class="porte-texte">L'essentiel, un exemple travaillé et dix questions courtes.</span>
          <span class="porte-action">{programme.notionsReussies > 0 ? `Continuer le parcours · ${programme.notionsReussies} ${programme.notionsReussies > 1 ? 'notions réussies' : 'notion réussie'} sur ${programme.notions}` : `Ouvrir le cours · ${pluriel(programme.notions, 'notion')}`} <span class="fleche" aria-hidden="true">→</span></span>
        </button>
        <button class="porte" onclick={() => allerAuChoix('evaluation')}>
          <span class="porte-espace etiquette etiquette-contour">Comptabilité</span>
          <span class="porte-titre">Faire une évaluation</span>
          <span class="porte-texte">Ouvrez le fichier remis par votre enseignant, puis rendez votre copie dans Google Classroom.</span>
          <span class="porte-action">Ouvrir une évaluation <span class="fleche" aria-hidden="true">→</span></span>
        </button>
      </div>

      <section class="bande enseignants" aria-labelledby="titre-enseignants">
        <p class="surtitre-carte"><span class="etiquette etiquette-verte">Pour les enseignants</span></p>
        <h2 id="titre-enseignants" class="titre-section">De l'énoncé à la note, sans rien mettre en ligne.</h2>
        <p class="intro">Les copies circulent par fichiers et par Google Classroom. Aucun compte, aucune donnée d'élève sur un serveur.</p>
        <ol class="etapes-prof">
          <li><span class="rang num">1 · Préparer</span><b>Créer ou importer un énoncé</b><span>Éditeur d'exercice, import d'un énoncé PDF ou Word, variante réécrite pour l'évaluation notée.</span></li>
          <li><span class="rang num">2 · Distribuer</span><b>Lien, fichier ou papier</b><span>Un lien d'exercice, un fichier pour Google Classroom, ou un énoncé papier avec son code.</span></li>
          <li><span class="rang num">3 · Corriger</span><b>Toutes les copies d'un coup</b><span>Copies rejouées et contrôlées, barème et note au demi-point, copies identiques signalées.</span></li>
          <li><span class="rang num">4 · Suivre</span><b>La classe, notion par notion</b><span>Réussite par notion, élèves à reprendre, erreur la plus fréquente, défi de classe à projeter.</span></li>
        </ol>
        <button class="btn btn-principal btn-grand" onclick={ouvrirEnseignant}>Ouvrir l'espace des enseignants <span class="fleche" aria-hidden="true">→</span></button>
      </section>

      <footer class="bande pied-accueil">
        <div><b>Comptabilité suisse</b>Plan comptable PME, TVA 8,1 % · 2,6 % · 3,8 %, états financiers selon les art. 959a et 959b CO.</div>
        <div><b>Conforme au cours</b>Programme de l'ORFO 2023 et de la maturité professionnelle, d'après les plans d'études.</div>
        <div><b>Données protégées</b>Tout reste dans ce navigateur et dans vos fichiers (LPD, LIPAD). Fonctionne hors ligne.</div>
        <div><b>Aide</b><button class="btn-lien" onclick={() => (etat.guide = 'eleve')}>Lire le guide</button> · accessible (WCAG AA), sur ordinateur, tablette, téléphone et projecteur.<span class="reglage-theme"><ChoixTheme /></span></div>
      </footer>
    {:else if page === 'dossiers'}
      <!-- Comptabilité · Mes dossiers (phase V1) : tout ce que l'élève a commencé dans ce navigateur. -->
      <section class="tete-page tete-dossiers" aria-labelledby="titre-accueil">
        <div>
          <h1 id="titre-accueil">Mes dossiers</h1>
          <p class="accroche">Les comptabilités que vous tenez dans ce navigateur. Exportez votre copie pour la rendre ou pour continuer sur un autre ordinateur.</p>
        </div>
        <div class="actions-dossiers">
          <button class="btn btn-principal" onclick={() => allerAuChoix('entrainement')}>Nouveau dossier</button>
          <button class="btn" onclick={ouvrirFichier}>Ouvrir un fichier…</button>
        </div>
      </section>
      {#if infoImport}<div class="message information" role="status">{infoImport}</div>{/if}
      {#if erreurImport}<div class="alerte" role="alert">{erreurImport}</div>{/if}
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
          <p class="vide">Aucun dossier pour l'instant. Choisissez un exercice du logiciel, ou ouvrez le fichier remis par votre enseignant.</p>
        {/if}
      </section>
      <section class="carte" aria-labelledby="titre-nouveau">
        <h2 id="titre-nouveau" class="tete-simple">Nouveau dossier</h2>
        <div class="choix-nouveau">
          <button class="choix-dossier" onclick={() => allerAuChoix('entrainement')}>
            <strong>Exercice du logiciel</strong>
            <span class="discret petit">Choisir dans la liste des exercices et des dossiers de pièces de votre formation.</span>
          </button>
          <button class="choix-dossier" onclick={ouvrirFichier}>
            <strong>Fichier reçu de l'enseignant</strong>
            <span class="discret petit">Ouvrir le fichier {EXT_EXERCICE} du devoir Google Classroom.</span>
          </button>
          <button class="choix-dossier" onclick={() => etat.ouvrirRubrique('papier')}>
            <strong>Énoncé sur papier</strong>
            <span class="discret petit">Créer l'entreprise de la feuille, saisir son bilan d'ouverture puis les écritures.</span>
          </button>
        </div>
      </section>
      <p class="aussi">
        Vous avez rendu une copie et vous changez d'ordinateur ?
        <button class="btn-lien" onclick={ouvrirCopie}>Reprendre ma copie…</button>
      </p>
    {:else if page === 'facturation-documents'}
      <!-- Facturation · Mes documents : factures, notes de crédit et rappels déjà établis (validés) par l'élève. -->
      <section class="tete-page" aria-labelledby="titre-accueil">
        <h1 id="titre-accueil">Mes documents</h1>
        <p class="accroche">Les factures, notes de crédit et rappels que vous avez établis dans les exercices de facturation. Ouvrez l'exercice pour les revoir ou télécharger leur PDF.</p>
      </section>
      <section class="carte liste-dossiers" aria-label="Vos documents">
        {#if documentsEleve.length}
          {#each documentsEleve as d (d.cle)}
            <div class="ligne-dossier">
              <span class="nom"><strong>{d.titre}</strong><span class="discret petit">{d.exercice.titre}</span></span>
              <span class="origine"><span class="type exo">{d.type}</span></span>
              <span class="av petit">{d.montant ? `${d.montant} CHF` : ''}</span>
              <span class="modif discret petit">{d.statut}</span>
              <span class="ouvrir-dossier"><button class="btn" onclick={() => ouvrirDocument(d.session)}>Ouvrir<span class="sr-only"> {d.titre}</span></button></span>
            </div>
          {/each}
        {:else}
          <p class="vide">Aucun document pour l'instant. Établissez une facture dans un exercice de facturation, puis validez-la : elle apparaîtra ici.</p>
        {/if}
      </section>
    {:else if page === 'papier'}
      <!-- Comptabilité · Nouveau dossier, énoncé sur papier (phase V2, écran V2.1 de la maquette). -->
      <section class="tete-page" aria-labelledby="titre-accueil">
        <h1 id="titre-accueil">Nouveau dossier, énoncé sur papier</h1>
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
          <button type="button" class="btn" onclick={() => etat.ouvrirRubrique('dossiers')}>Annuler</button>
          <button type="submit" class="btn btn-principal btn-grand">Créer le dossier</button>
        </div>
      </form>
    {:else if page === 'theorie' && etat.coursBloque}
      <p class="message information" role="status">La théorie n'est pas disponible pendant une évaluation. Elle sera de nouveau ouverte quand vous aurez terminé l'évaluation.</p>
    {:else if page === 'theorie'}
      <!-- Théorie ouverte sans exercice : l'élève choisit son année. Fichier chargé à la demande. -->
      <Differe charger={() => import('./Theorie.svelte')} props={{ libre: true }} />
    {:else}
    <!-- Pages « Exercices » et « Évaluation » : le choix en trois étapes, seul sur sa page. -->
    <section class="hero tete-page" aria-labelledby="titre-accueil">
      <p class="surtitre">{espaceFacturation ? 'Facturation · ' : espaceEntreprise ? 'Comme en entreprise · ' : ''}{pageEvaluation ? 'Formative ou notée' : 'Entraînement, avec correction immédiate'}</p>
      <h1 id="titre-accueil">{pageEvaluation ? (espaceFacturation ? 'Évaluation de facturation' : 'Faire une évaluation') : espaceFacturation ? 'Exercices de facturation' : espaceEntreprise ? 'La comptabilité comme en entreprise' : 'Choisir un exercice'}</h1>
      <p class="accroche">
        {#if espaceEntreprise}Au bureau, personne ne vous dicte les opérations : vous partez des pièces (relevé de la banque, factures, inventaires), vous les comptabilisez et vous contrôlez que tout concorde. Ces exercices vous montrent ce travail. Votre travail s'enregistre dans ce navigateur.
        {:else if espaceFacturation && !pageEvaluation}Établir les factures, suivre les clients et les fournisseurs, tenir le stock, dans l'ordre du chapitre 25 du manuel CREME (2ème CFC). Votre travail s'enregistre dans ce navigateur.
        {:else if pageEvaluation}Ouvrez le fichier remis par votre enseignant, indiquez votre nom, puis commencez. À la fin, vous rendrez votre copie dans Google Classroom.
        {:else}Choisissez votre formation, puis une entreprise. Votre travail s'enregistre dans ce navigateur : vous pouvez vous arrêter et reprendre plus tard.{/if}
      </p>
    </section>
    {#if espaceEntreprise}
      <!-- Comment se passe la comptabilité dans une PME (01.12.2026) : le parcours réel, en cinq temps. -->
      <section class="carte pratique" aria-labelledby="titre-pratique">
        <h2 id="titre-pratique" class="tete-simple">Comment se passe la comptabilité dans une PME</h2>
        <ol class="corps-carte">
          <li><strong>Les pièces arrivent</strong> : factures des fournisseurs, relevé de la banque, tickets de caisse, inventaires. Pas d'écriture sans pièce (art. 957a CO).</li>
          <li><strong>On les trie</strong> : à comptabiliser, déjà comptabilisée, privée, à classer.</li>
          <li><strong>On les comptabilise</strong> dans le logiciel : date, numéro de pièce, comptes, montant.</li>
          <li><strong>On contrôle que tout concorde</strong> : le compte Banque avec le relevé, la caisse avec le comptage, les clients avec les factures ouvertes.</li>
          <li><strong>On clôture</strong> : le logiciel établit le bilan et le compte de résultat ; on vérifie chaque poste avant de boucler.</li>
        </ol>
      </section>
    {/if}
    {#if exRecu && !exLien && estModuleFacturation(exRecu) === espaceFacturation}
      <section class="carte lien" aria-labelledby="titre-lien">
        <h2 id="titre-lien" class="tete-simple">Exercice reçu de votre enseignant</h2>
        <div class="corps-carte">
          <strong>{exRecu.titre}</strong> <span class="discret petit">· {etiquetteNiveau(exRecu)} · {LIBELLES_MODE[exRecu.mode]} · {exRecu.parametres.tri?.length ? `${exRecu.parametres.tri.length} ${exRecu.parametres.genreTri === 'factures' ? 'factures à contrôler' : 'pièces à trier'}` : `${exRecu.operations.length} opérations`}</span>
          <p class="petit">Indiquez votre prénom, votre nom et votre classe plus bas, puis cliquez sur « {etat.sessionDe(exRecu.id) ? 'Reprendre' : 'Commencer'} ». L'exercice rejoindra « Mes dossiers » : vous le retrouverez là, même sans le lien.</p>
        </div>
      </section>
    {/if}
    {#if exLien && estModuleFacturation(exLien) === espaceFacturation}
      <section class="carte lien" aria-labelledby="titre-lien">
        <h2 id="titre-lien" class="tete-simple">Exercice donné par votre enseignant</h2>
        <div class="corps-carte">
          <strong>{exLien.titre}</strong> <span class="discret petit">· {etiquetteNiveau(exLien)}</span>
          <p class="petit">Indiquez votre prénom, votre nom et votre classe plus bas, puis cliquez sur « {etat.sessionDe(exLien.id) ? 'Reprendre' : 'Commencer'} ».</p>
        </div>
      </section>
    {:else if lienId && !exLien}
      <div class="alerte" role="alert">Ce lien ne correspond à aucun exercice du logiciel. Demandez un nouveau lien à votre enseignant, ou choisissez l'exercice dans la liste.</div>
    {/if}

    <form class="carte choisir" id="choisir-exercice" onsubmit={commencer} novalidate bind:this={formulaire}>
      <header class="tete-choisir">
        <h2>{pageEvaluation ? 'Votre évaluation' : eleveConnu ? 'Choisir un autre exercice' : 'Les exercices'}</h2>
        <ol class="etapes-choix" aria-label="Étapes">
          <li class:fait={!!filiere}>Formation</li>
          <li class:fait={!!exChoisi}>Exercice</li>
          <li class:fait={!!(prenom.trim() && nom.trim() && classe.trim())}>Vos informations</li>
        </ol>
      </header>

      <div class="corps-carte filtres">
        {#if !espaceFacturation}
        <div class="onglets" role="group" aria-label="Formation">
          {#each (['CFC', 'MP'] as const).filter((x) => !espaceEntreprise || exercicesDemo.some((e) => e.entreprise && filiereDe(e) === x)) as f}
            <button type="button" aria-pressed={filiere === f} onclick={() => choisirFiliere(f)}>{LIBELLES_FILIERE[f]}</button>
          {/each}
        </div>
        {/if}
        <input
          class="champ recherche"
          type="search"
          bind:value={recherche}
          placeholder="Rechercher : TVA, salaires, titres…"
          aria-label="Rechercher un exercice"
        />
        <span class="cases">
          <label class="case"><input type="checkbox" bind:checked={voirExercices} /> Exercices</label>
          <label class="case"><input type="checkbox" bind:checked={voirDossiers} /> Dossiers de pièces</label>
        </span>
      </div>

      {#snippet ligne(ex: Exercice)}
        {@const st = etatExercice(ex)}
        <label class="exercice" class:choisi={choix === ex.id}>
          <input class="radio" type="radio" name="exercice" value={ex.id} bind:group={choix} />
          <span class="infos">
            <span class="ligne-titre">
              <strong>{ex.titre}</strong>
              <span class={`type ${estDossier(ex) ? 'dossier' : 'exo'}`}>{estDossier(ex) ? 'Dossier de pièces' : 'Exercice'}</span>
              {#if !exercicesDemo.includes(ex)}<span class="type exo">{LIBELLES_MODE[ex.mode]}</span>{/if}
            </span>
            <span class="discret petit">
              {ex.parametres.tri?.length ? `${ex.parametres.tri.length} ${ex.parametres.genreTri === 'factures' ? 'factures à contrôler' : 'pièces à trier'}` : ex.operations.length ? `${ex.operations.length} ${estDossier(ex) ? 'pièces' : 'opérations'}` : 'Fiche sans journal'}{ex.sujets?.length ? ` · ${ex.sujets.join(' · ')}` : ''}
            </span>
          </span>
          {#if st.texte}<span class={`etat ${st.classe}`}>{st.texte}</span>{/if}
        </label>
      {/snippet}

      {#if importesVisibles.length}
        <div class="bloc-niveaux">
          <h3 class="recus">{typeListe === 'evaluation' ? 'Évaluations reçues de votre enseignant' : 'Exercices reçus de votre enseignant'}</h3>
          <div class="cartes-exo">{#each importesVisibles as ex (ex.id)}{@render ligne(ex)}{/each}</div>
        </div>
      {/if}

      <div class="bloc-niveaux">
        {#if filiere === 'CFC' && !rechercheActive && !espaceFacturation}
          <div class="onglets annees" role="group" aria-label="Année">
            {#each parcoursProposes as p}
              <button type="button" aria-pressed={parcoursAffiche === p} onclick={() => (parcoursChoisi = p)}>{LIBELLES_PARCOURS[p]}</button>
            {/each}
          </div>
        {/if}
        {#each groupes as g (g.cle)}
          <!-- Blocs repliés par défaut, dans tous les onglets et espaces (demande de l'enseignant du 01.12.2026) ; ouverts pendant une recherche. -->
          {@const ouvert = rechercheActive}
          <details class="niveau" class:plus-loin={g.plusLoin} open={ouvert}>
            <summary>
              {#if g.num}<span class="niveau-num">{g.num}</span>{/if}
              <strong>{g.titre}</strong>
              <span class="discret petit">{g.detail}</span>
            </summary>
            <div class="cartes-exo">{#each g.visibles as ex (ex.id)}{@render ligne(ex)}{/each}</div>
          </details>
        {:else}
          {#if typeListe === 'evaluation' && !importesVisibles.length}
            <p class="vide">
              Aucune évaluation pour l'instant. Votre enseignant vous remet un fichier d'évaluation : ouvrez-le avec
              « Ouvrir un exercice reçu… » ci-dessous.
            </p>
          {:else if typeListe === 'entrainement' || rechercheActive}
            <p class="vide">Aucun exercice ne correspond à votre recherche.</p>
          {/if}
        {/each}
      </div>

      <div class="corps-carte ouvrir">
        <button type="button" class="btn" onclick={ouvrirFichier}>Ouvrir un exercice reçu…</button>
        <span class="discret petit">Fichier {EXT_EXERCICE} remis par votre enseignant.</span>
      </div>
      <div class="corps-carte ouvrir">
        <button type="button" class="btn" onclick={ouvrirCopie}>Reprendre ma copie…</button>
        <span class="discret petit">Fichier {EXT_COPIE} enregistré avec « Exporter ma copie » : pour continuer sur un autre ordinateur.</span>
      </div>
      {#if infoImport}<div class="message information" role="status" style="margin:0 20px 16px">{infoImport}</div>{/if}
      {#if erreurImport}<div class="alerte" role="alert" style="margin:0 20px 16px">{erreurImport}</div>{/if}

      <div class="corps-carte identite">
        <h3 class="sous-titre">Vos informations <span class="discret petit">pour votre copie</span></h3>
        <div class="grille">
          <div>
            <label class="bloc" for="prenom">Prénom</label>
            <input id="prenom" class="champ" bind:value={prenom} autocomplete="given-name" aria-invalid={erreurs.length > 0 && !prenom.trim()} aria-describedby={erreurs.length ? 'erreurs-identite' : undefined} />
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
      </div>

      {#if erreurs.length}
        <div class="alerte" id="erreurs-identite" role="alert" style="margin:0 20px 16px">
          <ul>{#each erreurs as e}<li>{e}</li>{/each}</ul>
        </div>
      {/if}
      {#if confirmer && eleveConnu}
        <div class="alerte confirmation" role="alert" style="margin:0 20px 16px">
          Ce navigateur contient le travail de {eleveConnu.prenom} {eleveConnu.nom}. Si vous n'êtes pas cette personne, ce
          travail sera effacé pour laisser la place au vôtre. S'il doit être rendu, reprenez-le d'abord et cliquez sur
          « Exporter ma copie ».
          <div class="actions-confirmation">
            <button type="submit" class="btn btn-principal">Effacer et commencer</button>
            <button type="button" class="btn" onclick={() => (confirmer = false)}>Annuler</button>
          </div>
        </div>
      {:else}
        {#if imprimerOuvert && exChoisi}
          <!-- Énoncé à imprimer depuis la liste (demande de l'enseignant du 02.12.2026) ; corrigé seulement pour l'enseignant. -->
          {@const duCatalogue = exercicesDemo.includes(exChoisi)}
          <section class="panneau-impression" id="panneau-impression" aria-labelledby="titre-impression">
            <div class="entete-impression">
              <h3 id="titre-impression" tabindex="-1">Imprimer « {exChoisi.titre} »</h3>
              <button type="button" class="btn btn-petit" onclick={fermerImpression}>Fermer</button>
            </div>
            {#key exChoisi.id}<Differe charger={() => import('../composants/ImprimerExercice.svelte')} props={{ ex: exChoisi, avecCorrige: enseignant.deverrouille && duCatalogue, sansCode: !duCatalogue }} />{/key}
            {#if !enseignant.deverrouille}<p class="discret petit">Enseignants : le corrigé s'imprime dans l'espace enseignant, onglet « Dossiers ».</p>{/if}
          </section>
        {/if}
        <div class="actions">
          <span class="choisi-texte">
            {#if exChoisi}<span class="discret">Exercice choisi :</span> <b>{exChoisi.titre}</b>{:else}<span class="discret">Choisissez un exercice dans la liste.</span>{/if}
          </span>
          <span class="boutons-actions">
            <button type="button" id="bouton-imprimer" class="btn" disabled={!exChoisi} aria-expanded={imprimerOuvert && !!exChoisi} aria-controls="panneau-impression" onclick={basculerImpression}>Imprimer l'énoncé</button>
            <button type="submit" class="btn btn-principal btn-grand">{exChoisi && etat.sessionDe(exChoisi.id) ? 'Reprendre' : 'Commencer'}</button>
          </span>
        </div>
      {/if}
    </form>
    {/if}
    {#if page !== 'accueil'}
      <p class="pied-page discret petit">TaCompta · plan comptable PME suisse · aucune donnée envoyée en ligne.</p>
    {/if}
  </main>
</div>

<style>
  .page { min-height: 100%; }
  .contenu { max-width: 1120px; margin: 0 auto; padding: 40px 20px 56px; }
  .hero { margin-bottom: 28px; }
  .tete-page { margin-bottom: var(--e-5); }
  .tete-page h1 { font-size: var(--t-26); max-width: none; }
  .surtitre { margin: 0 0 10px; font-size: var(--t-13); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--c-credit-texte); }
  .hero h1 { font-size: var(--t-titre); font-weight: var(--graisse-titre); line-height: 1.04; letter-spacing: var(--interlettrage-titre); max-width: 18ch; }
  .fleche { display: inline-block; transition: transform 0.15s; }
  button:hover .fleche { transform: translateX(3px); }
  .accroche { margin: 14px 0 0; font-size: var(--t-17); color: var(--c-texte-2); max-width: 60ch; line-height: 1.55; }
  .carte + .carte, .carte + form, section + form, section + section { margin-top: 20px; }
  .tete-simple { padding: 16px 20px; border-bottom: 1px solid var(--c-bordure-3); }
  .lien { border-left: 4px solid var(--c-credit); margin-bottom: 20px; }
  .lien p { margin: 6px 0 0; }
  .choisir { overflow: visible; scroll-margin-top: 80px; }
  .tete-choisir { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 18px 20px; border-bottom: 1px solid var(--c-bordure-3); }
  .tete-choisir h2 { font-size: var(--t-20); }
  .etapes-choix { list-style: none; display: flex; gap: 8px; margin: 0; padding: 0; counter-reset: e; flex-wrap: wrap; }
  .etapes-choix li { counter-increment: e; font-size: var(--t-13); color: var(--c-texte-2); display: flex; align-items: center; gap: 6px; }
  .etapes-choix li::before { content: counter(e); width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: var(--t-12); font-weight: 700; background: var(--c-fond-2); color: var(--c-texte-2); }
  .etapes-choix li.fait { color: var(--c-ok); font-weight: 600; }
  .etapes-choix li.fait::before { content: '✓'; background: var(--c-ok-fond); color: var(--c-ok); }
  .etapes-choix li + li::after { content: none; }
  .filtres { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  .onglets { display: inline-flex; background: var(--c-segments); border-radius: var(--r-3); padding: 4px; gap: 2px; }
  .onglets button { font: inherit; border: 0; background: transparent; color: var(--c-texte-2); padding: 0 16px; min-height: 34px; cursor: pointer; border-radius: var(--r-2); font-weight: 500; }
  @media (pointer: coarse) { .onglets button { min-height: 44px; } }
  .onglets button[aria-pressed='true'] { background: var(--c-action); color: var(--c-sur-action); font-weight: 650; }
  .onglets.annees { display: flex; flex-wrap: wrap; margin: var(--e-3) 20px var(--e-2); width: fit-content; max-width: calc(100% - 40px); }
  details.niveau.plus-loin > summary { background: var(--c-bleu-doux); }
  details.niveau.plus-loin > summary strong { color: var(--c-structure); }
  .recherche { width: 240px; max-width: 100%; }
  .cases { display: inline-flex; gap: 14px; }
  .case { display: inline-flex; gap: 6px; align-items: center; font-size: var(--t-14); }
  .bloc-niveaux { border-top: 1px solid var(--c-bordure-2); }
  .recus { font-size: var(--t-15); color: var(--c-structure); margin: 0; padding: 14px 20px 0; }
  details.niveau + details.niveau { border-top: 1px solid var(--c-bordure-3); }
  details.niveau > summary { padding: 14px 20px; cursor: pointer; display: flex; gap: 12px; align-items: center; list-style: none; }
  details.niveau > summary::-webkit-details-marker { display: none; }
  details.niveau > summary::after { content: '›'; margin-left: 4px; font-size: var(--t-20); color: var(--c-texte-2); transition: transform 0.15s; }
  details.niveau[open] > summary::after { transform: rotate(90deg); }
  details.niveau > summary:hover { background: var(--c-zebra); }
  details.niveau > summary strong { color: var(--c-encre); flex: 1; font-size: var(--t-15); }
  .niveau-num { width: 28px; height: 28px; border-radius: var(--r-3); display: grid; place-items: center; font-weight: 700; font-size: var(--t-13); background: var(--c-bleu-doux); color: var(--c-structure); flex: none; }
  .cartes-exo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 6px 20px 20px; }
  .exercice {
    display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border: 1px solid var(--c-bordure-2); border-radius: var(--r-3);
    cursor: pointer; background: var(--c-fond); transition: border-color 0.12s, box-shadow 0.12s;
  }
  .exercice:hover { border-color: var(--c-bordure); box-shadow: var(--ombre-carte); }
  .exercice.choisi { border-color: var(--c-encre); box-shadow: 0 0 0 2px var(--c-encre); background: var(--c-fond); }
  .exercice .radio {
    appearance: none; width: 20px; height: 20px; margin: 2px 0 0; flex: none; border-radius: 50%;
    border: 2px solid var(--c-bordure); background: var(--c-fond); cursor: pointer;
  }
  .exercice .radio:checked { border-color: var(--c-encre); background: var(--c-encre); box-shadow: inset 0 0 0 3px var(--c-fond); }
  .exercice .radio:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
  .infos { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .ligne-titre { display: flex; flex-wrap: wrap; gap: 6px; align-items: baseline; }
  .ligne-titre strong { color: var(--c-encre); }
  .type { display: inline-block; font-size: var(--t-12); font-weight: 700; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
  .type.dossier { background: var(--c-credit-pale); color: var(--c-credit-texte); border: 1px solid var(--c-credit-pale); }
  .type.exo { background: var(--c-debit-pale); color: var(--c-debit-texte); }
  .etat { font-size: var(--t-12); font-weight: bold; white-space: nowrap; }
  .etat.encours { color: var(--c-avert); }
  .etat.fini { color: var(--c-ok); }
  .vide { padding: 18px 20px; color: var(--c-texte-2); margin: 0; }
  .petit { font-size: var(--t-13); }
  .ouvrir { display: flex; align-items: center; gap: 12px; border-top: 1px solid var(--c-bordure-2); flex-wrap: wrap; }
  .ouvrir + .ouvrir { border-top: none; padding-top: 0; }
  .identite { border-top: 1px solid var(--c-bordure-2); background: var(--c-zebra); }
  .sous-titre { font-size: var(--t-15); margin: 0 0 12px; display: flex; gap: 8px; align-items: baseline; }
  .grille { display: grid; grid-template-columns: 1fr 1fr 180px; gap: 14px; }
  .actions {
    position: sticky; bottom: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: 14px;
    padding: 14px 20px; background: var(--c-fond); border-top: 1px solid var(--c-bordure-2);
    border-radius: 0 0 var(--rayon) var(--rayon);
  }
  .choisi-texte { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .boutons-actions { display: flex; gap: var(--e-2); align-items: center; flex-wrap: wrap; justify-content: flex-end; }
  .panneau-impression { margin: 0 var(--e-4) var(--e-3); padding: var(--e-3) var(--e-4); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); background: var(--c-fond); display: grid; gap: var(--e-2); }
  .entete-impression { display: flex; justify-content: space-between; align-items: center; gap: var(--e-2); }
  .entete-impression h3 { margin: 0; font-size: var(--t-15); }
  .panneau-impression .petit { margin: 0; }
  .entete-impression h3:focus { outline: none; }
  @media (max-width: 640px) {
    .actions { flex-wrap: wrap; }
    .boutons-actions { width: 100%; }
    .boutons-actions .btn { flex: 1; justify-content: center; }
  }
  .actions-confirmation { display: flex; gap: 8px; margin-top: 10px; }
  .pied-page { text-align: center; margin: 28px 0 0; }
  /* Mes dossiers */
  .tete-dossiers { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--e-4); flex-wrap: wrap; }
  .tete-dossiers .accroche { margin-top: var(--e-2); }
  .actions-dossiers { display: flex; gap: var(--e-2); flex-wrap: wrap; }
  .tete-dossiers + .message, .tete-dossiers + .alerte { margin-bottom: var(--e-4); }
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
  .choix-nouveau { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--e-3); padding: var(--e-4) var(--e-5) var(--e-5); }
  .choix-dossier {
    font: inherit; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 4px; padding: var(--e-3) var(--e-4);
    border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); background: var(--c-fond); color: var(--c-texte); min-height: var(--h-cible);
  }
  .choix-dossier:hover { border-color: var(--c-bordure); background: var(--c-zebra); }
  .choix-dossier strong { color: var(--c-encre); }
  @media (max-width: 760px) {
    .liste-dossiers .ligne-dossier { grid-template-columns: minmax(0, 1fr) auto; gap: 6px var(--e-3); padding: var(--e-3) var(--e-4); }
    .liste-dossiers .ligne-dossier.tete { display: none; }
    .ligne-dossier .origine, .ligne-dossier .av, .ligne-dossier .modif { grid-column: 1; }
    .ligne-dossier .ouvrir-dossier { grid-column: 2; grid-row: 1 / span 4; align-self: center; }
    .choix-nouveau { grid-template-columns: 1fr; padding: var(--e-3) var(--e-4) var(--e-4); }
    .grille-papier { grid-template-columns: minmax(0, 1fr); }
    .actions-dossiers { width: 100%; }
    .actions-dossiers .btn { flex: 1; justify-content: center; }
  }
  @media (max-width: 760px) { .cartes-exo { grid-template-columns: 1fr; } }
  @media (max-width: 640px) {
    .choisi-texte { white-space: normal; }
    .grille { grid-template-columns: 1fr; }
    .contenu { padding: 28px 16px 40px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .fleche { transition: none; }
    button:hover .fleche { transform: none; }
  }
  /* « Comme en entreprise » : le parcours réel en cinq temps. */
  .pratique { margin-bottom: var(--e-4); }
  .pratique ol { margin: 0; padding-left: calc(var(--e-5) + var(--e-3)); display: grid; gap: var(--e-2); }
  .evaluation-papier { margin-top: var(--e-3); font-size: var(--t-14); }

  /* ===== Accueil (charte TaCompta, maquette identite-geist.html, validée le 10.12.2026) ===== */
  /* Tailles propres à l'accueil, au-delà de --t-titre (maquette : titre de 44 à 76 px, titres de section de 44 px,
     chiffre de progression de 110 px) ; le dernier pied de page touche le bas de l'écran. */
  .contenu-accueil {
    --t-accueil-titre: clamp(2.25rem, 1.05rem + 4.6vw, 4.5rem);
    --t-accueil-section: clamp(1.75rem, 1.1rem + 2.2vw, 2.75rem);
    --t-accueil-chiffre: clamp(4.5rem, 3rem + 4.4vw, 6.875rem);
    padding-bottom: 0;
  }
  /* Premier écran : le texte et une action à gauche, le logiciel en action (ou la reprise) à droite. */
  .premier { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: var(--e-7); align-items: center; padding: var(--e-5) 0 var(--e-7); }
  .premier.retour { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
  .premier h1 { font-size: var(--t-accueil-titre); line-height: 1.02; letter-spacing: -0.04em; max-width: 13ch; }
  .hero-texte { display: flex; flex-direction: column; align-items: flex-start; gap: var(--e-5); min-width: 0; animation: arrive 0.4s ease both; }
  .surtitre-hero, .surtitre-carte { margin: 0; }
  /* Étiquette noire du surtitre : elle passe à la ligne sur téléphone au lieu de déborder. */
  .surtitre-hero .etiquette { white-space: normal; font-size: var(--t-13); padding: 6px 12px; }
  .hero-texte .accroche { margin: 0; font-size: var(--t-20); color: var(--c-texte-corps); max-width: 30em; line-height: 1.5; }
  .actions-hero { display: flex; gap: var(--e-3); flex-wrap: wrap; }
  .contenu-accueil .btn-grand { min-height: 52px; padding: 0 26px; border-radius: var(--r-pilule); font-weight: 600; }
  /* Action secondaire : bouton au trait encre, comme « Choisir un exercice → » de la maquette. */
  .btn-trait { background: transparent; border: 1.5px solid var(--c-encre); color: var(--c-encre); }
  .btn-trait:hover:not([disabled]) { background: var(--c-fond); border-color: var(--c-encre); }
  /* Garanties sous les actions : des faits vérifiables, pas de publicité. */
  .garanties { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, max-content)); gap: 10px var(--e-5); font-size: var(--t-14); color: var(--c-texte-corps); }
  .garanties li { display: flex; align-items: center; gap: var(--e-2); }
  .garanties svg { color: var(--c-accent); }
  .garanties svg, .coche { flex: none; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .premier :global(.demo) { animation: arrive 0.45s ease 0.1s both; }
  /* Arrivée par un léger glissement, sans fondu : le texte reste lisible (contraste) dès la première image. */
  @keyframes arrive { from { transform: translateY(10px); } to { transform: none; } }

  /* Reprise de l'élève qui revient : carte au trait encre de 2 px (sans ombre décalée : on n'y saisit rien). */
  .prochaine { background: var(--c-fond); border: 2px solid var(--c-bord-manipulable); border-radius: var(--r-5); padding: var(--e-5); display: flex; flex-direction: column; gap: var(--e-2); min-width: 0; animation: arrive 0.45s ease 0.1s both; }
  .prochaine h2 { font-size: var(--t-26); letter-spacing: var(--interlettrage-titre-petit); line-height: 1.15; margin-top: var(--e-2); }
  .prochaine .btn { margin-top: var(--e-3); align-self: stretch; justify-content: center; }
  .reprise-avancement { margin-top: 6px; display: flex; align-items: center; gap: 6px 10px; flex-wrap: wrap; }
  .meta-reprise { margin-top: 2px; }
  .legende { display: flex; gap: 14px; font-size: var(--t-12); color: var(--c-texte-2); flex-wrap: wrap; }
  .pastille { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 4px; }
  .pastille.juste { background: var(--c-ok); }
  .pastille.revoir { background: var(--c-erreur); }
  .pastille.saisie { background: var(--c-bordure); }
  .a-exporter { color: var(--c-alerte-texte); font-weight: bold; }
  .aussi-reviser { margin: var(--e-3) 0 0; }
  .renvoi-dossiers { margin: 0 0 var(--e-5); color: var(--c-texte-2); }

  /* Bandes pleine largeur (« Votre année », enseignants, pied) : le fond et les filets se prolongent hors du conteneur
     par une ombre et une bordure-image, qui n'élargissent pas la page (débordement d'encre, pas de défilement). */
  .contenu-accueil .bande {
    margin: 0; padding-block: var(--e-7); background: var(--c-fond);
    box-shadow: 0 0 0 100vmax var(--c-fond); clip-path: inset(0 -100vmax);
    border-block: 1px solid var(--c-bordure-2);
    border-image: linear-gradient(var(--c-bordure-2), var(--c-bordure-2)) 1 / 1px 0 / 0 100vmax;
  }
  .titre-section { font-size: var(--t-accueil-section); font-weight: var(--graisse-titre); line-height: 1.02; letter-spacing: var(--interlettrage-titre); margin: 0; }
  .sous-titre-section { margin: 10px 0 0; font-size: var(--t-15); color: var(--c-texte-2); }

  /* Votre année : programme de l'année à gauche ; progression, fil rouge et révisions à droite. */
  .tete-annee { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--e-4); flex-wrap: wrap; }
  .annees { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--c-fond-page); border-radius: var(--r-pilule); }
  .annees button { font: inherit; font-size: var(--t-14); border: 0; background: none; border-radius: var(--r-pilule); min-height: 40px; padding: 0 var(--e-4); font-weight: 600; color: var(--c-texte); cursor: pointer; }
  .annees button:hover { background: var(--c-survol); }
  .annees button[aria-pressed='true'] { background: var(--c-action); color: var(--c-sur-action); }
  .annee { display: flex; flex-wrap: wrap; gap: 28px; margin-top: 28px; align-items: flex-start; }
  .contenu-accueil .annee > * { margin: 0; }
  .programme { flex: 999 1 560px; min-width: 0; border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-5); overflow: hidden; background: var(--c-fond); }
  .colonne-annee { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: var(--e-4); }
  .contenu-accueil .colonne-annee > * { margin: 0; }
  .tete-programme { display: flex; justify-content: space-between; align-items: baseline; gap: var(--e-2) var(--e-3); flex-wrap: wrap; padding: 14px 20px; background: var(--c-fond-page); }
  .tete-programme h3 { margin: 0; font-size: var(--t-15); font-weight: 650; letter-spacing: normal; }
  .compte-programme { font-family: var(--police-mono); font-size: var(--t-13); color: var(--c-texte-2); }
  .chapitres { list-style: none; margin: 0; padding: 0; }
  .chapitres li { border-top: 1px solid var(--c-bordure-3); }
  .ligne-chapitre {
    font: inherit; color: inherit; text-align: left; width: 100%; background: none; border: 0; cursor: pointer;
    display: grid; grid-template-columns: 32px minmax(0, 1fr) auto auto 20px; gap: var(--e-3); align-items: center; padding: 12px 20px; min-height: var(--h-cible);
  }
  .ligne-chapitre:hover { background: var(--c-survol); }
  .ligne-chapitre:hover .nom { text-decoration: underline; text-decoration-color: var(--c-accent); text-underline-offset: 3px; }
  .ligne-chapitre .fleche { font-weight: 650; }
  .chapitres .rang { width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--c-encre); display: grid; place-items: center; font-size: var(--t-13); font-weight: 600; }
  .chapitres .rang.maitrise { background: var(--c-marque); border-color: var(--c-marque); color: var(--c-sur-marque); }
  .chapitres .nom { font-weight: 600; font-size: var(--t-15); }
  .chapitres .nb { font-size: var(--t-13); color: var(--c-texte-2); text-align: right; white-space: nowrap; }
  /* États des notions : écrits en toutes lettres, la couleur ne fait que les souligner. */
  .etat-ch { font-size: var(--t-13); font-weight: 600; white-space: nowrap; color: var(--c-texte-2); }
  .etat-ch.enCours { color: var(--c-texte); }
  .etat-ch.reussi, .etat-ch.confirme { color: var(--c-succes); }
  .etat-ch.aRaviver { color: var(--c-alerte-texte); background: var(--c-avert-fond); padding: 2px 8px; border-radius: var(--r-pilule); }
  .tout-voir { display: none; }
  .revision { display: flex; align-items: center; justify-content: space-between; gap: var(--e-3); flex-wrap: wrap; padding: var(--e-3) var(--e-4); background: var(--c-avert-fond); border: 1px solid var(--c-avert-trait); border-radius: var(--r-4); font-size: var(--t-14); }
  .revision b { color: var(--c-alerte-texte); }

  /* Votre progression : notions maîtrisées (prouvées par Apprendre), grand chiffre menthe au contour encre. */
  .progression { background: var(--c-fond-page); border: 2px solid var(--c-bord-manipulable); border-radius: var(--r-5); padding: 22px; }
  .petit-titre { margin: 0; font-size: var(--t-13); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--c-texte-2); }
  .chiffre-ligne { display: flex; align-items: flex-end; gap: 10px; margin: var(--e-3) 0 0; }
  .grand-chiffre { font-size: var(--t-accueil-chiffre); }
  .chiffre-libelle { font-size: var(--t-20); font-weight: 600; line-height: 1.2; padding-bottom: 2px; }
  .rail { display: block; margin-top: var(--e-4); height: 10px; border-radius: var(--r-pilule); background: var(--c-bordure-3); overflow: hidden; }
  .rail > span { display: block; height: 100%; background: var(--c-accent); }
  .prochaine-notion { margin: var(--e-3) 0 0; font-size: var(--t-14); color: var(--c-texte-corps); }

  /* Fil rouge Cycles du Léman : carte vert pétrole, texte blanc, étiquette jaune. */
  .fil-rouge { --fil-texte-2: color-mix(in srgb, var(--c-sur-marque) 86%, var(--c-marque)); background: var(--c-marque); color: var(--c-sur-marque); border-radius: var(--r-5); padding: 22px; }
  .fil-rouge h3 { margin: 12px 0 0; color: var(--c-sur-marque); font-size: var(--t-20); line-height: 1.15; letter-spacing: var(--interlettrage-titre-petit); }
  .sous-fil { margin: 6px 0 0; font-size: var(--t-14); color: var(--fil-texte-2); }
  .etapes-fil { list-style: none; margin: var(--e-3) 0 0; padding: 0; display: grid; gap: 2px; }
  .etape-fil {
    font: inherit; text-align: left; width: 100%; display: grid; grid-template-columns: 28px minmax(0, 1fr) 16px; gap: 10px; align-items: start;
    padding: 8px; border: 1.5px solid transparent; border-radius: var(--r-3); background: none; color: var(--c-sur-marque); cursor: pointer;
  }
  button.etape-fil:hover { background: color-mix(in srgb, var(--c-sur-marque) 12%, transparent); }
  .etape-fil.choisi { border-color: var(--c-sur-marque); }
  .etape-fil.simulateur { cursor: default; grid-template-columns: 28px minmax(0, 1fr); }
  .etape-fil .fleche { margin-top: 3px; }
  .num-fil { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-size: var(--t-13); font-weight: 600; border: 2px solid var(--c-sur-marque); }
  .num-fil.fait { background: var(--c-sur-marque); color: var(--c-marque); }
  .texte-fil { display: flex; flex-direction: column; gap: 2px; font-weight: 600; line-height: 1.35; padding-top: 3px; }
  .texte-fil .petit { font-weight: 400; color: var(--fil-texte-2); }
  .fil-rouge .btn-lien { color: var(--c-sur-marque); text-decoration-color: var(--c-jaune); text-align: left; }
  /* Sur le vert, le contour de focus vert de la charte ne se verrait pas : il passe au jaune. */
  .fil-rouge :focus-visible { outline-color: var(--c-jaune); }

  /* Trois accès : cartes au filet, catégorie en étiquette au trait. */
  .portes { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; padding-block: var(--e-7); }
  .porte {
    font: inherit; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 10px; padding: var(--e-5);
    background: var(--c-fond); border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-5); color: var(--c-texte);
    transition: border-color 0.15s, transform 0.15s;
  }
  .porte:hover { border-color: var(--c-encre); transform: translateY(-2px); }
  .porte-espace { align-self: flex-start; }
  .porte-titre { font-size: var(--t-26); font-weight: var(--graisse-titre); color: var(--c-encre); letter-spacing: -0.025em; line-height: 1.15; }
  .porte-texte { color: var(--c-texte-corps); line-height: 1.5; font-size: var(--t-15); }
  .porte-action { margin-top: auto; padding-top: var(--e-2); font-weight: 600; font-size: var(--t-15); color: var(--c-encre); }

  /* Pour les enseignants : bande claire, étiquette verte, quatre étapes au filet. */
  .enseignants .titre-section { margin-top: 18px; max-width: 18em; }
  .enseignants .intro { margin: 14px 0 0; font-size: var(--t-17); color: var(--c-texte-corps); max-width: 40em; }
  .etapes-prof { list-style: none; margin: var(--e-6) 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  .etapes-prof li { border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-4); padding: 20px; }
  .etapes-prof .rang { font-size: var(--t-13); color: var(--c-accent); }
  .etapes-prof b { display: block; font-size: var(--t-17); margin: 10px 0 6px; color: var(--c-encre); }
  .etapes-prof span:not(.rang) { display: block; color: var(--c-texte-corps); font-size: var(--t-14); line-height: 1.5; }
  .enseignants > .btn { margin-top: 28px; }

  /* Pied de l'accueil : ce que le logiciel garantit, sur une bande sable. */
  .contenu-accueil .pied-accueil {
    background: var(--c-segments); box-shadow: 0 0 0 100vmax var(--c-segments); border-block: 0; border-image: none; padding-block: 40px;
    display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; font-size: var(--t-14); line-height: 1.5; color: var(--c-texte-corps);
  }
  .pied-accueil b { display: block; color: var(--c-encre); }
  .reglage-theme { display: block; margin-top: var(--e-3); }

  @media (max-width: 960px) {
    .premier, .premier.retour { grid-template-columns: minmax(0, 1fr); gap: var(--e-6); }
  }
  @media (max-width: 640px) {
    .premier, .premier.retour { gap: var(--e-5); padding: 0 0 var(--e-6); }
    .hero-texte { gap: var(--e-4); }
    .hero-texte .accroche { font-size: var(--t-17); }
    .garanties { grid-template-columns: repeat(2, minmax(0, 1fr)); font-size: var(--t-13); }
    .garanties li { align-items: flex-start; }
    .actions-hero { width: 100%; }
    .actions-hero .btn { flex: 1 1 100%; justify-content: center; }
    .prochaine { padding: var(--e-4); }
    .prochaine h2 { font-size: var(--t-20); }
    .reprise-avancement :global(.barre) { max-width: 100%; flex: 1 1 160px; }
    .contenu-accueil .bande, .portes { padding-block: var(--e-6); }
    .annee { margin-top: var(--e-5); gap: var(--e-5); }
    .annees { display: grid; grid-template-columns: 1fr 1fr; width: 100%; border-radius: var(--r-4); }
    .annees button { min-height: 44px; padding: 0 var(--e-2); border-radius: var(--r-2); }
    .chapitres.replie li:nth-child(n + 4) { display: none; }
    .tout-voir { display: block; margin: 0; padding: var(--e-3) var(--e-4); min-height: 44px; width: 100%; text-align: left; border-top: 1px solid var(--c-bordure-3); }
    .ligne-chapitre { grid-template-columns: 28px minmax(0, 1fr) auto 14px; padding: 10px var(--e-4); }
    .chapitres .rang { width: 28px; height: 28px; }
    .chapitres .nb { grid-column: 2; grid-row: 2; text-align: left; }
    .chapitres .nb:empty { display: none; }
    .tete-programme { padding: var(--e-3) var(--e-4); }
    .progression, .fil-rouge { padding: var(--e-4); }
    /* Sur téléphone, un enseignant veut surtout ouvrir son espace : le titre et le bouton suffisent. */
    .enseignants .intro, .etapes-prof { display: none; }
    .porte-texte { display: none; }
    .porte-titre { font-size: var(--t-20); }
    .portes { gap: var(--e-3); }
    .contenu-accueil .pied-accueil { gap: var(--e-3); padding-block: var(--e-6); }
  }
  @media (prefers-reduced-motion: reduce) {
    .hero-texte, .premier :global(.demo), .prochaine { animation: none; }
    .porte, .porte:hover { transition: none; transform: none; }
  }
</style>
