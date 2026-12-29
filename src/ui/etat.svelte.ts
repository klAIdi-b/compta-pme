// État global de l'application (Svelte 5), sauvegardé automatiquement dans le navigateur.

import type { Dossier } from '../engine/dossier';
import type { FicheFacturation } from '../engine/facturation';
import type { FicheBudget } from '../engine/budget';
import type { Exercice } from '../engine/exercice';
import { actualiserDossier, avecCorrigeAJour, corrigeDepuisEcritures, creerDossier, estNouvelleVersionSimulation, fonctionsExercice, retourVisible, type EcritureCorrigee } from '../engine/exercice';
import { ajouterEcriture } from '../engine/journal';
import { ouvertureDepuisBilan, type Resultat } from '../engine/dossier';
import { reouvrir } from '../engine/closing';
import { plan as planParDefaut } from '../data/plan';
import { exercicesDemo } from '../data/demos';
import { ecrire, lire } from '../io/stockage';
import { chapitreDuLien } from './lien';
import { dialogue } from './dialogue.svelte';
import { sortiesSuivies } from './sorties';
import type { Retour } from '../io/retour';
import { noterEvenement, type EvenementHistorique, type ModeleEcriture } from '../engine/historique';
import { empreinteTravail, statutExport, type DernierExport } from '../io/fichiers';
import { dossierDeLEnonce } from '../engine/cloture';
import { normaliserCode } from '../engine/papier';
import { reunirSorties, suiviSorties, type SortiePage } from '../engine/sorties';
import type { Suivi } from '../engine/correction';
import { aMettreDeCote, ecranAffiche, genreSession, peutOuvrirAccueil, rubriqueMemorisee, vueEleve, type Ecran, type GenreSession } from './modes';

export type { PageAccueil, Rubrique, Espace } from './modes';
export { espaceDe } from './modes';
import type { PageAccueil, Rubrique } from './modes';

export type Vue =
  | 'tableau'
  | 'journal'
  | 'comptes'
  | 'grandlivre'
  | 'balance'
  | 'bilan'
  | 'resultat'
  | 'tva'
  | 'salaire'
  | 'repartition'
  | 'analyse'
  | 'degres'
  | 'flux'
  | 'seuil'
  | 'bilanOuverture'
  | 'tri'
  | 'margeBrute'
  | 'echelle'
  | 'facturation'
  | 'budget'
  | 'bouclement'
  | 'ouverture'
  | 'cloture'
  | 'theorie';

export interface Eleve {
  prenom: string;
  nom: string;
  classe: string;
}

export interface Session {
  eleve: Eleve;
  exercice: Exercice;
  dossier: Dossier;
  /** Exercices précédents, après réouverture. */
  archives: Dossier[];
  /** Tentatives par opération (retour gradué en entraînement). */
  suivi: Suivi;
  /** 'corrige' : l'enseignant saisit le corrigé d'un exercice dans le journal. */
  role: 'eleve' | 'corrige';
  /** Contenu des fiches de calcul, enregistré avec le travail de l'élève. */
  fiches: Fiches;
  /** Dernier export de la copie (rappel d'export). */
  dernierExport?: DernierExport | null;
  /** Date ISO de la dernière écriture enregistrée (accueil : « Reprendre où vous en étiez »). */
  derniereActivite?: string | null;
  /** Aperçu enseignant : l'exercice vu comme un élève ; le travail de l'élève est mis de côté puis restauré. */
  apercu?: boolean;
  /** Évaluation formative : l'élève a terminé ; la correction est affichée et la saisie verrouillée. */
  formativeTerminee?: boolean;
  /** Copie corrigée rendue par l'enseignant (phase V3) : note, statuts, commentaires. */
  retour?: Retour;
  /** Historique des modifications du journal (phase V4) : rien ne s'efface, il voyage dans la copie. */
  historique?: EvenementHistorique[];
  /** Modèles d'écritures de l'élève (phase V4). */
  modeles?: ModeleEcriture[];
  /** Évaluation : sorties de la page (02.12.2026), notées dans la copie. */
  sorties?: SortiePage[];
  /** Évaluation : sortie en cours (page fermée ou rechargée pendant une sortie : comptée à la réouverture). */
  absentDepuis?: { depart: string; cause: SortiePage['cause'] } | null;
  /** Évaluation : l'élève a commencé en plein écran ; le quitter compte comme une sortie. */
  pleinEcran?: boolean;
  /** Évaluation reprise d'une copie sans suivi des sorties (version précédente) : suivi partiel. */
  suiviPartiel?: boolean;
  /** Évaluation notée terminée par l'élève après l'export de sa copie : saisie verrouillée, cours et dossiers rouverts. */
  evaluationRendue?: boolean;
}

export interface FicheSalaire {
  brut: number | null;
  lignes: { cle: number; libelle: string; taux: string; montant: number | null }[];
}

export interface Fiches {
  salaire?: FicheSalaire;
  repartition?: Record<string, number | null>;
  analyse?: Record<string, string>;
  degres?: Record<string, string>;
  flux?: Record<string, string>;
  seuil?: Record<string, string>;
  bilanOuverture?: Record<string, string>;
  /** Tri des pièces (« Comme en entreprise ») : `tri:<numéro>` → motif. */
  tri?: Record<string, string>;
  margeBrute?: Record<string, string>;
  facturation?: FicheFacturation;
  budget?: FicheBudget;
  formulaireTva?: Record<string, string>;
  echelle?: Record<string, string>;
}

interface Preferences {
  visiteVue: boolean;
  numerosComptes: boolean;
  /** Formation affichée à l'accueil (mémorisée). */
  filiere?: 'CFC' | 'MP';
  /** Année choisie dans « Votre année » sur l'accueil (refonte du 29.11.2026). */
  parcours?: 'cfc1' | 'cfc2' | 'finances' | 'mp';
  /** Journal : saisie rapide choisie par l'élève (phase V4), sinon saisie guidée. */
  saisieRapide?: boolean;
  /** Apparence (direction « Partie double », 08.12.2026) : absente ou 'auto' = comme l'appareil. */
  theme?: 'auto' | 'clair' | 'sombre';
  /** Menu latéral d'un dossier (11.12.2026) : absent ou 'auto' = en icônes entre 1440 et 1599 px. Lu par `lireMenu`. */
  menu?: 'auto' | 'replie' | 'deplie';
  /** Menu d'un dossier : rubriques sous « Plus » dépliées (24.12.2026). */
  menuPlus?: boolean;
}

interface Sauvegarde {
  session: Session | null;
  sessionMiseDeCote?: Session | null;
  /** Autres exercices commencés dans ce navigateur, par identifiant d'exercice. */
  autres?: Record<string, Session>;
  prefs: Preferences;
}

/** Sessions enregistrées avant l'ajout du suivi, du rôle et des fiches : valeurs par défaut. */
function completer(s: (Partial<Session> & Omit<Session, 'suivi' | 'role' | 'fiches'>) | null | undefined): Session | null {
  // Un exercice fourni dont le corrigé a changé reprend le corrigé à jour (le travail de l'élève est conservé).
  return s
    ? { ...s, exercice: avecCorrigeAJour(s.exercice, exercicesDemo), suivi: s.suivi ?? {}, role: s.role ?? 'eleve', fiches: s.fiches ?? {} }
    : null;
}

const VUES: Vue[] = ['tableau', 'journal', 'comptes', 'grandlivre', 'balance', 'bilan', 'resultat', 'tva', 'salaire', 'repartition', 'analyse', 'degres', 'flux', 'seuil', 'bilanOuverture', 'tri', 'margeBrute', 'echelle', 'facturation', 'budget', 'bouclement', 'ouverture', 'cloture', 'theorie'];

function vueDepuisAdresse(): Vue {
  const h = location.hash.replace('#', '') as Vue;
  return VUES.includes(h) ? h : 'tableau';
}

class Etat {
  session = $state<Session | null>(null);
  /** Travail de l'élève mis de côté pendant que l'enseignant saisit un corrigé ou regarde un aperçu. */
  sessionMiseDeCote = $state<Session | null>(null);
  /** Autres exercices commencés par l'élève dans ce navigateur (l'exercice actif est dans `session`). */
  autres = $state<Record<string, Session>>({});
  prefs = $state<Preferences>({ visiteVue: false, numerosComptes: true });
  vue = $state<Vue>(vueDepuisAdresse());
  visiteOuverte = $state(false);
  /** Guide d'utilisation ouvert (partie affichée), ou null. */
  guide = $state<null | 'eleve' | 'enseignant'>(null);
  /** Parcours « Apprendre » ouvert (écran à part, comme le guide). */
  apprendre = $state(false);
  stockageIndisponible = $state(false);
  /** Dernière sortie de la page notée, montrée à l'élève jusqu'à « J'ai compris » (non enregistrée). */
  derniereSortie = $state<SortiePage | null>(null);
  /** L'exercice a été enregistré par un autre onglet : le suivi des sorties de cet onglet n'écrit plus rien. */
  autreOnglet = $state(false);
  /** Accueil affiché par-dessus une session en cours (reprise ou choix d'un autre exercice). */
  accueilOuvert = $state(false);
  /** Page affichée par l'accueil : l'accueil lui-même, le choix d'un exercice ou l'ouverture d'une évaluation. */
  pageAccueil = $state<PageAccueil>('accueil');
  /** Opération à sélectionner à l'ouverture du journal (récapitulatif de l'avancement). */
  pieceCiblee = $state<string | null>(null);
  /** Dernière étape du parcours atteinte après le journal (non enregistrée) : le journal sait qu'il sert au bouclement. */
  etapeParcours = $state<Vue | null>(null);
  /** Année comptable archivée consultée (début ISO), en lecture seule (phase V5) ; null = année en cours. */
  anneeConsultee = $state<string | null>(null);
  /** Compte à montrer dans le grand livre (palette de commandes, phase V4). */
  compteCible = $state<string | null>(null);
  /** Chapitre de théorie à ouvrir (lien « Revoir la théorie » sous un indice). */
  chapitreCible = $state<string | null>(null);
  /** Exercice à choisir dans la liste, demandé depuis un chapitre de théorie (« S'exercer sur ce chapitre »). */
  exerciceCible = $state<string | null>(null);

  constructor() {
    const s = lire<Sauvegarde>();
    if (s) {
      this.session = completer(s.session);
      this.prefs = { ...this.prefs, ...s.prefs };
      this.sessionMiseDeCote = s.sessionMiseDeCote ?? null;
      this.autres = Object.fromEntries(Object.entries(s.autres ?? {}).map(([k, v]) => [k, completer(v)!]));
    }
    // Arrivée sur le site (sans rubrique dans l'adresse) avec un travail en cours : l'accueil propose de le reprendre.
    // Lien vers un exercice du logiciel (?exercice=) ou lien autonome qui contient l'exercice (#ex=, phase V3).
    const lienExercice = new URLSearchParams(location.search).has('exercice') || location.hash.startsWith('#ex=');
    if (this.genre === 'travail' && (lienExercice || !location.hash || location.hash === '#')) this.accueilOuvert = true;
    // Lien direct d'un enseignant : la page des exercices s'ouvre, l'exercice déjà choisi.
    if (lienExercice) this.pageAccueil = 'exercices';
    // Lien d'un module d'Apprendre vers un chapitre : la rubrique Théorie s'ouvre sur ce chapitre, le travail en cours est conservé.
    const lienChapitre = chapitreDuLien();
    if (lienChapitre) {
      this.chapitreCible = lienChapitre;
      this.pageAccueil = 'theorie';
      if (this.genre === 'travail') this.accueilOuvert = true;
      history.replaceState(null, '', location.pathname);
    }
    window.addEventListener('hashchange', () => (this.vue = vueDepuisAdresse()));
    // Bouton Retour du navigateur entre les rubriques de l'accueil (sans effet à l'intérieur d'un exercice).
    window.addEventListener('popstate', (e) => {
      if (!this.apprendre && this.session && !this.accueilOuvert) return;
      this.ouvrirRubrique(rubriqueMemorisee((e.state as { rubrique?: unknown } | null)?.rubrique), false);
    });
  }

  /** Genre de la session active (voir src/ui/modes.ts). */
  get genre(): GenreSession | null {
    return genreSession(this.session);
  }

  /** Écran à afficher ; `enseignantOuvert` vient de l'état de l'espace enseignant. */
  ecran(enseignantOuvert: boolean): Ecran {
    return ecranAffiche({ guide: this.guide !== null, apprendre: this.apprendre && !this.coursBloque, enseignantOuvert, session: this.session, accueilOuvert: this.accueilOuvert });
  }

  /** Dossier affiché : l'année en cours, ou l'année archivée consultée (phase V5). */
  get dossier(): Dossier {
    const s = this.session!;
    return (this.anneeConsultee && s.archives.find((a) => a.debut === this.anneeConsultee)) || s.dossier;
  }

  /** Une année clôturée est consultée : rien ne peut y être modifié. */
  get consultation(): boolean {
    return !!this.session && !!this.anneeConsultee && this.session.archives.some((a) => a.debut === this.anneeConsultee);
  }

  /** Clôture (phase V5) : l'année en cours est archivée, l'année suivante s'ouvre avec le bilan de clôture. */
  ouvrirAnneeSuivante(): Resultat<Dossier> {
    const s = this.session!;
    const r = reouvrir(s.dossier, s.exercice.parametres.modeBouclement);
    if (!r.ok) return r;
    s.archives = [...s.archives, s.dossier];
    s.dossier = r.valeur;
    s.derniereActivite = new Date().toISOString();
    this.anneeConsultee = null;
    return r;
  }

  /** Annule l'ouverture de l'année suivante tant qu'aucune écriture n'y a été passée : l'année précédente reprend. */
  annulerOuverture(): boolean {
    const s = this.session!;
    const precedente = s.archives.at(-1);
    if (!precedente || s.dossier.ecritures.some((e) => !e.automatique)) return false;
    s.archives = s.archives.slice(0, -1);
    s.dossier = precedente;
    this.anneeConsultee = null;
    return true;
  }

  get exercice(): Exercice {
    return this.session!.exercice;
  }

  /** Retour visible pour la session active (entraînement, ou évaluation formative terminée). */
  get retour(): boolean {
    const s = this.session;
    return !!s && retourVisible(s.exercice.mode, !!s.formativeTerminee);
  }

  /** Évaluation formative terminée : correction affichée, saisie verrouillée. */
  get verrouille(): boolean {
    const s = this.session;
    return !!s && ((s.exercice.mode === 'formative' && !!s.formativeTerminee) || (s.exercice.mode === 'evaluation' && !!s.evaluationRendue));
  }

  get fonctions() {
    return fonctionsExercice(this.session!.exercice);
  }

  aller(v: Vue) {
    this.vue = v;
    if (location.hash !== `#${v}`) history.pushState(null, '', `#${v}`);
  }

  majDossier(d: Dossier) {
    this.session!.dossier = d;
    this.session!.derniereActivite = new Date().toISOString();
  }

  /** Revient au travail en cours depuis l'accueil. */
  reprendre() {
    this.accueilOuvert = false;
    if (!location.hash || location.hash === '#') this.aller('tableau');
  }

  /** Ouvre le journal sur une opération donnée. */
  ouvrirOperation(numero: string) {
    this.pieceCiblee = numero;
    this.aller('journal');
  }

  /** Session neuve, sans toucher aux autres exercices (corrigé et aperçu passent par ici). */
  private nouvelleSession(eleve: Eleve, exercice: Exercice, role: Session['role']) {
    this.anneeConsultee = null;
    this.session = { eleve, exercice, dossier: creerDossier(exercice, planParDefaut), archives: [], suivi: {}, role, fiches: {} };
    this.accueilOuvert = false;
    this.aller(role === 'eleve' ? 'tableau' : 'journal');
  }

  /** Session d'un exercice : en cours (active ou mise en réserve) ou nulle. */
  sessionDe(exerciceId: string): Session | null {
    if (this.genre === 'travail' && this.session!.exercice.id === exerciceId) return this.session;
    return this.autres[exerciceId] ?? null;
  }

  /**
   * Ouvre un exercice pour l'élève. L'exercice actif est mis en réserve ; un exercice déjà commencé est repris là où
   * l'élève l'avait laissé, sinon une session neuve est créée.
   */
  commencer(eleve: Eleve, exercice: Exercice, role: Session['role'] = 'eleve') {
    if (role === 'eleve' && this.retenuParEvaluation(exercice.id, () => this.commencer(eleve, exercice, role))) return;
    this.anneeConsultee = null;
    if (role !== 'eleve') return this.nouvelleSession(eleve, exercice, role);
    const actif = this.session;
    if (actif && this.genre === 'travail') {
      if (actif.exercice.id === exercice.id) {
        actif.eleve = eleve;
        if (estNouvelleVersionSimulation(actif.exercice, exercice)) {
          actif.exercice = exercice;
          actif.dossier = actualiserDossier(actif.dossier, exercice);
        }
        return this.reprendre();
      }
      this.autres[actif.exercice.id] = actif;
    }
    const existante = this.autres[exercice.id];
    if (existante) {
      delete this.autres[exercice.id];
      this.session = estNouvelleVersionSimulation(existante.exercice, exercice)
        ? { ...existante, eleve, exercice, dossier: actualiserDossier(existante.dossier, exercice) }
        : { ...existante, eleve };
      this.accueilOuvert = false;
      this.aller('tableau');
      return;
    }
    this.session = { eleve, exercice, dossier: creerDossier(exercice, planParDefaut), archives: [], suivi: {}, role, fiches: {} };
    this.accueilOuvert = false;
    // L'élève découvre d'abord sa situation sur le tableau de bord ; l'enseignant va directement au journal.
    this.aller(role === 'eleve' ? 'tableau' : 'journal');
  }

  /**
   * Reprise d'une copie exportée (poste partagé, autre ordinateur). Le dossier a déjà été reconstruit et contrôlé par
   * `dossierDeCopie`. Le travail de ce navigateur sur le même exercice est remplacé ; l'exercice actif est mis en réserve.
   */
  reprendreCopie(
    eleve: Eleve,
    exercice: Exercice,
    dossier: Dossier,
    copie: { suivi: Suivi; fiches?: unknown; formativeTerminee?: boolean; exporteLe: string; sorties?: SortiePage[]; suiviPartiel?: boolean },
  ) {
    if (this.retenuParEvaluation(exercice.id, () => this.reprendreCopie(eleve, exercice, dossier, copie))) return;
    this.anneeConsultee = null;
    const actif = this.session;
    // Sorties de ce navigateur sur le même exercice : gardées avec celles de la copie (reprise d'un fichier plus ancien).
    const locale = actif?.exercice.id === exercice.id ? actif : this.autres[exercice.id];
    const sorties = reunirSorties(copie.sorties, locale?.role === 'eleve' ? locale.sorties : undefined);
    const partiel = suiviSorties(exercice.mode) && (copie.suiviPartiel || !copie.sorties);
    if (actif && this.genre === 'travail' && actif.exercice.id !== exercice.id) this.autres[actif.exercice.id] = actif;
    delete this.autres[exercice.id];
    const fiches = (copie.fiches && typeof copie.fiches === 'object' ? copie.fiches : {}) as Fiches;
    this.session = {
      eleve,
      exercice,
      dossier,
      archives: [],
      suivi: copie.suivi ?? {},
      role: 'eleve',
      fiches,
      // Le fichier repris est lui-même la dernière copie exportée.
      dernierExport: { le: copie.exporteLe, empreinte: empreinteTravail(dossier, fiches) },
      derniereActivite: new Date().toISOString(),
      formativeTerminee: exercice.mode === 'formative' && copie.formativeTerminee ? true : undefined,
      // Les sorties déjà notées suivent la copie reprise sur un autre ordinateur.
      ...(sorties ? { sorties } : {}),
      ...(partiel ? { suiviPartiel: true } : {}),
      // Évaluation déjà rendue dans ce navigateur : reprendre la copie ne rouvre pas la saisie.
      ...(exercice.mode === 'evaluation' && locale?.role === 'eleve' && locale.evaluationRendue ? { evaluationRendue: true } : {}),
    };
    this.accueilOuvert = false;
    this.aller('tableau');
  }

  /**
   * Dossiers de l'élève dans ce navigateur (page « Mes dossiers ») : le travail actif et les autres exercices
   * commencés, du plus récent au plus ancien. Un aperçu ou un corrigé de l'enseignant n'en fait pas partie.
   */
  get dossiersEleve(): Session[] {
    const actif = this.genre === 'travail' ? [this.session!] : [];
    return [...actif, ...Object.values(this.autres)].sort((a, b) => (b.derniereActivite ?? '').localeCompare(a.derniereActivite ?? ''));
  }

  /** Ouvre un dossier de la liste : le travail actif est repris, un autre exercice commencé est remis au premier plan. */
  ouvrirDossier(s: Session) {
    this.commencer(s.eleve, s.exercice);
  }

  /**
   * Énoncé papier (phase V2) : dossier créé par l'élève à partir de la feuille. Le travail actif est mis en réserve ;
   * l'élève saisit d'abord le bilan d'ouverture, sauf s'il a été fourni par le code de l'exercice.
   */
  commencerPapier(eleve: Eleve, exercice: Exercice) {
    if (this.retenuParEvaluation(exercice.id, () => this.commencerPapier(eleve, exercice))) return;
    // Énoncé papier en évaluation déjà rendu dans ce navigateur : le même code ne crée pas un nouveau dossier.
    const code = normaliserCode(exercice.papier?.code ?? '');
    const rendue = code && exercice.mode === 'evaluation'
      ? [this.session, ...Object.values(this.autres)].find((x) => x?.evaluationRendue && normaliserCode(x.exercice.papier?.code ?? '') === code)
      : undefined;
    if (rendue) {
      void dialogue.informer('Évaluation déjà rendue', ['Vous avez déjà terminé cette évaluation dans ce navigateur : votre copie ne peut plus être modifiée.']);
      return;
    }
    const actif = this.session;
    if (actif && this.genre === 'travail') this.autres[actif.exercice.id] = actif;
    this.session = { eleve, exercice, dossier: creerDossier(exercice, planParDefaut), archives: [], suivi: {}, role: 'eleve', fiches: {}, derniereActivite: new Date().toISOString() };
    this.accueilOuvert = false;
    this.aller(Object.keys(exercice.ouvertureActif).length ? 'journal' : 'ouverture');
  }

  /** Bilan d'ouverture saisi par l'élève (énoncé papier) : gardé dans l'exercice du dossier et dans le dossier. */
  majOuverture(actif: Record<string, number>, passif: Record<string, number>) {
    const s = this.session!;
    s.exercice = { ...s.exercice, ouvertureActif: actif, ouverturePassif: passif };
    s.dossier = { ...s.dossier, ouverture: ouvertureDepuisBilan(actif, passif) };
    s.derniereActivite = new Date().toISOString();
  }

  /** Historique du journal : un événement de plus (création, modification, extourne, suppression). */
  noterHistorique(ev: EvenementHistorique) {
    if (!this.session) return;
    this.session.historique = noterEvenement(this.session.historique, ev);
  }

  ajouterModele(mo: ModeleEcriture) {
    if (!this.session) return;
    this.session.modeles = [...(this.session.modeles ?? []).filter((x) => x.nom !== mo.nom), mo];
  }

  retirerModele(i: number) {
    if (!this.session?.modeles) return;
    this.session.modeles = this.session.modeles.filter((_, k) => k !== i);
  }

  /** Copie corrigée rendue par l'enseignant : attachée au dossier de cet exercice (actif ou mis en réserve). */
  attacherRetour(r: Retour): boolean {
    const s = this.sessionDe(r.copie.exerciceId);
    if (!s) return false;
    s.retour = r;
    return true;
  }

  /** Bouton « Commencer la saisie » : ouvre le journal, avec la visite guidée la première fois. */
  commencerSaisie() {
    this.aller('journal');
    if (!this.prefs.visiteVue && vueEleve(this.genre)) this.visiteOuverte = true;
  }

  majSuivi(s: Suivi) {
    this.session!.suivi = s;
  }

  recommencer() {
    const s = this.session!;
    // Évaluation notée rendue : la copie est fermée, rien ne s'efface.
    if (s.exercice.mode === 'evaluation' && s.evaluationRendue) return;
    s.formativeTerminee = false;
    s.absentDepuis = null;
    s.dossier = creerDossier(s.exercice, s.dossier.plan);
    s.archives = [];
    s.suivi = {};
    s.fiches = {};
  }

  /** L'enseignant saisit le corrigé dans le journal ; les écritures existantes du corrigé sont reprises. */
  ouvrirCorrige(ex: Exercice) {
    this.sessionMiseDeCote = aMettreDeCote(this.session, this.sessionMiseDeCote);
    this.nouvelleSession({ prenom: 'Enseignant', nom: '', classe: '' }, { ...ex, corrige: [] }, 'corrige');
    let d = this.session!.dossier;
    (ex.corrige ?? []).forEach((c, i) => {
      const op = ex.operations.find((o) => o.numero === c.piece);
      const r = ajouterEcriture(d, {
        id: `E${i + 1}`,
        date: op?.date ?? d.debut,
        piece: c.piece,
        libelle: op ? op.texte.slice(0, 60) : `Pièce ${c.piece}`,
        lignes: c.lignes,
      });
      if (r.ok) d = r.valeur;
    });
    this.session!.dossier = d;
  }

  /** Aperçu enseignant : ouvre l'exercice comme un élève, sans toucher au travail en cours dans ce navigateur. */
  ouvrirApercu(ex: Exercice) {
    this.sessionMiseDeCote = aMettreDeCote(this.session, this.sessionMiseDeCote);
    this.nouvelleSession({ prenom: 'Aperçu', nom: 'enseignant', classe: '—' }, ex, 'eleve');
    this.session!.apercu = true;
  }

  /** Donne un nom aux entraînements commencés sans s'identifier (30.12.2026) ; ceux qui en ont un ne changent pas. */
  nommer(eleve: Eleve) {
    for (const s of [this.session, ...Object.values(this.autres)]) if (s && s.role === 'eleve' && !s.apercu && !s.eleve.prenom.trim()) s.eleve = { ...eleve };
  }

  /** Clic sur le nom du site ou « Changer d'exercice » : page d'accueil, le travail en cours est conservé. */
  allerAccueil() {
    this.guide = null;
    this.apprendre = false;
    this.pageAccueil = 'accueil';
    if (peutOuvrirAccueil(this.genre)) this.accueilOuvert = true;
  }

  /**
   * Pendant une évaluation en cours (notée ou formative non terminée), la théorie et Apprendre sont fermés (décision de
   * l'enseignant du 02.12.2026). Le guide d'utilisation reste ouvert.
   */
  get coursBloque(): boolean {
    return sortiesSuivies(this.session, this.genre);
  }

  /**
   * Pendant une évaluation en cours, la théorie, Apprendre et les autres dossiers sont fermés (décisions de l'enseignant
   * du 02.12.2026). Renvoie `true` si l'action est retenue ; l'élève est prévenu et peut terminer une évaluation notée
   * dont la copie est exportée, puis l'action reprend (`ensuite`). `exerciceId` : exercice visé (le même reste ouvert).
   */
  retenuParEvaluation(exerciceId: string | null, ensuite: () => void): boolean {
    const s = this.session;
    if (!s || !this.coursBloque || (exerciceId !== null && exerciceId === s.exercice.id)) return false;
    void this.proposerFinEvaluation(s, ensuite);
    return true;
  }

  private async proposerFinEvaluation(s: Session, ensuite: () => void) {
    const ferme = 'Pendant une évaluation, la théorie, Apprendre et vos autres dossiers sont fermés.';
    if (s.exercice.mode === 'formative') {
      await dialogue.informer('Évaluation en cours', [ferme, 'Ils rouvriront quand vous aurez cliqué sur « Terminer et voir la correction » (« Votre mission »).']);
      return;
    }
    const terminer = await dialogue.demander({
      titre: 'Évaluation en cours',
      texte: [
        ferme,
        'Vous avez fini ? Exportez votre copie, rendez-la dans Google Classroom, puis terminez l’évaluation : votre copie ne pourra plus être modifiée.',
      ],
      confirmer: 'Terminer l’évaluation',
      annuler: 'Continuer l’évaluation',
    });
    if (!terminer || this.session !== s) return;
    const { dossier } = dossierDeLEnonce(s.exercice, s.dossier, s.archives);
    const sortieApresExport = !!s.dernierExport && (s.sorties ?? []).some((x) => x.depart > s.dernierExport!.le);
    if (statutExport(dossier, $state.snapshot(s.fiches), s.dernierExport) !== 'a-jour' || sortieApresExport) {
      await dialogue.informer('Exportez d’abord votre copie', [
        'Votre copie n’a pas été exportée depuis votre dernière modification ou votre dernière sortie de la page.',
        'Utilisez « Exporter ma copie » dans le menu, rendez le fichier dans Google Classroom, puis terminez l’évaluation.',
      ]);
      return;
    }
    s.evaluationRendue = true;
    s.absentDepuis = null;
    ensuite();
  }

  /** Onglets du bandeau (Accueil, Apprendre, Exercices, Évaluation) ; `historique` : mémoriser pour le bouton Retour. */
  ouvrirRubrique(r: Rubrique, historique = true) {
    if ((r === 'apprendre' || r === 'theorie') && this.retenuParEvaluation(null, () => this.ouvrirRubrique(r, historique))) return;
    const avant: Rubrique = this.apprendre ? 'apprendre' : this.pageAccueil;
    this.guide = null;
    this.apprendre = r === 'apprendre';
    if (r !== 'apprendre') {
      this.pageAccueil = r;
      if (peutOuvrirAccueil(this.genre)) this.accueilOuvert = true;
    }
    if (historique && r !== avant) history.pushState({ rubrique: r }, '');
    window.scrollTo(0, 0);
  }

  /** Ferme l'aperçu et restaure le travail mis de côté. */
  fermerApercu() {
    this.session = this.sessionMiseDeCote;
    this.sessionMiseDeCote = null;
    this.aller('tableau');
  }

  /** Termine la saisie du corrigé ; renvoie le corrigé (ou null si abandon) et restaure le travail de l'élève. */
  fermerCorrige(garder: boolean): { exerciceId: string; corrige: EcritureCorrigee[] } | null {
    const s = this.session!;
    const res = garder ? { exerciceId: s.exercice.id, corrige: corrigeDepuisEcritures(s.dossier) } : null;
    this.session = this.sessionMiseDeCote;
    this.sessionMiseDeCote = null;
    this.aller('tableau');
    return res;
  }

  /** Efface tout le travail d'élève de ce navigateur (autre élève sur le même ordinateur). */
  quitter() {
    this.session = null;
    this.autres = {};
    this.aller('tableau');
  }

  sauver() {
    const ok = ecrire(
      $state.snapshot({ session: this.session, sessionMiseDeCote: this.sessionMiseDeCote, autres: this.autres, prefs: this.prefs }),
    );
    this.stockageIndisponible = !ok;
  }
}

export const etat = new Etat();

$effect.root(() => {
  $effect(() => {
    etat.sauver();
  });
  // Apparence choisie par l'élève : attribut lu par theme.css. Sans choix, clair (décision du 11.12.2026) ; le mode
  // suit l'appareil seulement sur le choix « Comme l'appareil » ('auto').
  $effect(() => {
    const t = etat.prefs.theme;
    if (typeof document === 'undefined') return;
    if (t === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t === 'sombre' ? 'sombre' : 'clair';
  });
});
