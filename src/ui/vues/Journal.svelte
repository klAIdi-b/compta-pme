<script lang="ts">
  import { estPapier, prochainePiece } from '../../engine/papier';
  import { decrireModification, evenement, historiqueDePiece, modeleDepuis, type ModeleEcriture } from '../../engine/historique';
  import { filtrerEcritures, totalEcritures } from '../../engine/recherche-journal';
  import { dateHeure } from '../format';
  import { dialogue } from '../dialogue.svelte';
  import { tick } from 'svelte';
  import { etat } from '../etat.svelte';
  import { vueEleve } from '../modes';
  import { comptesDisponibles } from '../../engine/dossier';
  import { ajouterEcriture, estExtournee, extourner, modifierEcriture, nouvelId, supprimerEcriture } from '../../engine/journal';
  import { avancementSession } from '../avancement';
  import { contexteCorrection, corrigeAttendu, diagnostiquer, ecrituresRetenues, enregistrerTentative, solutionDisponible, indiceNiveau2, INDICES, type Diagnostic } from '../../engine/correction';
  import { erreurTypique } from '../../engine/erreurs-typiques';
  import { questionInversion, raisonnementEcriture } from '../../engine/raisonnement';
  import { SOMMAIRE } from '../../data/theorie-index';
  import type { Dossier, Ecriture } from '../../engine/dossier';
  import { etapesBouclementJustes, bouclementCorrige, corrigeBouclement, diagnostiquerBouclement, piecesHorsEnonce, PIECE_BOUCLEMENT } from '../../engine/correction-bouclement';
  import { operationsSaisies } from '../../engine/exercice';
  import { annee, lireDate } from '../../engine/dates';
  import type { Centimes } from '../../engine/money';
  import { m, dt } from '../format';
  import ChampCompte from '../composants/ChampCompte.svelte';
  import ChampMontant from '../composants/ChampMontant.svelte';
  import PieceVue from '../composants/PieceVue.svelte';
  import BilanVivant from '../composants/BilanVivant.svelte';
  import LigneEquilibre from '../composants/LigneEquilibre.svelte';
  import TexteMontants from '../composants/TexteMontants.svelte';
  import { chapitrePourComptes } from '../../data/theorie-index';
  import { comptesDeLEtape, etapesBouclement, etapesSaisies } from '../../engine/guide-bouclement';
  import { etatTuile, MOTS_TUILE, nomTuile, resumeTuiles, ZONE_BILAN_COLONNE, ZONE_PIECE_COTE } from '../disposition';

  type LigneSaisie = { cle: number; debit: string | null; credit: string | null; montant: Centimes | null };

  let compteur = 0;
  const nouvelleLigne = (): LigneSaisie => ({ cle: ++compteur, debit: null, credit: null, montant: null });

  const d = $derived(etat.dossier);
  const ex = $derived(etat.exercice);
  const comptes = $derived(comptesDisponibles(d));
  const intitules = $derived(new Map(d.plan.map((c) => [c.numero, c.intitule])));
  const saisies = $derived(operationsSaisies(d));
  const operations = $derived(d.debut === ex.debut ? ex.operations : []);

  // ---- Retour gradué (entraînement) ----
  const corrigeParPiece = $derived(new Map((ex.corrige ?? []).map((c) => [c.piece, c])));
  const avecBouclement = $derived(bouclementCorrige(ex));
  const retour = $derived(
    etat.retour &&
      vueEleve(etat.genre) &&
      (corrigeParPiece.size > 0 || avecBouclement) &&
      operations.length > 0,
  );
  /** Pièces passées par le logiciel (simulateur, comptabilité mixte) : ni corrigées ni modifiables. */
  const piecesAutomatiques = $derived(new Set((ex.ecrituresAutomatiques ?? []).map((a) => a.piece)));
  /** Clé de suivi : le numéro d'opération, ou « Bouclement » pour les écritures de bouclement. */
  function cle(piece: string): string {
    return avecBouclement && !operations.some((o) => o.numero === piece) && !piecesAutomatiques.has(piece) ? PIECE_BOUCLEMENT : piece;
  }
  /** Numéros de pièce saisis qui ne sont ni une opération de l'énoncé ni une écriture de bouclement : à signaler à l'élève. */
  const horsEnonce = $derived(vueEleve(etat.genre) ? piecesHorsEnonce(d, ex) : []);
  function solutionDe(k: string) {
    if (k === PIECE_BOUCLEMENT) return corrigeBouclement(d, ex);
    const c = corrigeParPiece.get(k);
    return c ? corrigeAttendu(d.ecritures, c, contexteCorrection(ex)) : c;
  }
  /** Modification d'une écriture validée : toujours possible pour l'élève (choix de l'enseignant le 18.11.2026). */
  const modifAutorisee = $derived(vueEleve(etat.genre) && !etat.verrouille && !etat.consultation);
  /** Une écriture liée à une extourne ne se modifie pas (le moteur le refuse). */
  const modifiable = (e: Ecriture) => modifAutorisee && !e.automatique && !e.extourneDe && !estExtournee(d, e.id);
  const suivi = $derived(etat.session!.suivi);

  // ---- Accompagnement des écritures de bouclement (B1, B2…) ----
  const etapes = $derived(
    ex.parametres.modeBouclement === 'compteDeResultat' && !ex.parametres.bouclementAutomatique ? etapesBouclement(d.formeJuridique) : [],
  );
  const etapeCourante = $derived(etapes.find((e) => e.piece === piece.trim().toUpperCase()));
  const etapesFaites = $derived(etapesSaisies(d));
  /** Aides seulement en entraînement, comme le retour gradué. */
  const aidesPermises = $derived(ex.mode === 'entrainement' && vueEleve(etat.genre));
  /** Évaluation formative terminée : la solution de chaque opération fausse est consultable sans nouvel essai. */
  const solutionsOuvertes = $derived(etat.verrouille && ex.mode === 'formative');
  /** Premières écritures du bouclement déjà justes, quand il en reste : « incomplet » ne veut pas dire faux. */
  const bouclementEnRoute = $derived(retour && suivi[PIECE_BOUCLEMENT]?.dernier === 'incomplete' ? etapesBouclementJustes(d, ex) : 0);
  const niveauAide = $derived(etapeCourante ? (suivi[PIECE_BOUCLEMENT]?.aides?.[etapeCourante.piece] ?? 0) : 0);
  function demanderAide(niveau: number) {
    if (!etapeCourante) return;
    const ancien = suivi[PIECE_BOUCLEMENT] ?? { essais: 0, solutionVue: false, dernier: 'manquante' as Diagnostic };
    const aides = { ...(ancien.aides ?? {}), [etapeCourante.piece]: Math.max(niveau, ancien.aides?.[etapeCourante.piece] ?? 0) };
    etat.majSuivi({ ...suivi, [PIECE_BOUCLEMENT]: { ...ancien, aides } });
  }

  function evaluer(dossier: Dossier, piece: string, compter: boolean) {
    if (!retour) return;
    const p = cle(piece);
    let diag: Diagnostic | null;
    if (p === PIECE_BOUCLEMENT) diag = diagnostiquerBouclement(dossier, ex);
    else {
      const c = corrigeParPiece.get(p);
      diag = c ? diagnostiquer(dossier.ecritures, c, contexteCorrection(ex)) : null;
    }
    if (!diag) return;
    if (compter) etat.majSuivi(enregistrerTentative(suivi, p, diag));
    else {
      const ancien = suivi[p] ?? { essais: 0, solutionVue: false, dernier: diag };
      etat.majSuivi({ ...suivi, [p]: { ...ancien, dernier: diag } });
    }
  }

  function statut(p: string): Diagnostic | null {
    return retour ? (suivi[p]?.dernier ?? null) : null;
  }

  /** Avec correction, seules les opérations justes comptent comme validées (30.12.2026) ; sinon, toute écriture enregistrée. */
  const avance = $derived(retour ? avancementSession(etat.session!) : null);
  const nbValidees = $derived(avance ? avance.justes : d.ecritures.filter((e) => !e.automatique).length);
  const nbARevoir = $derived(avance ? avance.aRevoir + avance.incompletes : 0);

  /** Question posée quand l'écriture est simplement inversée ; disparaît une fois la solution vue. */
  function questionDe(kc: string) {
    if (kc === PIECE_BOUCLEMENT || suivi[kc]?.solutionVue) return null;
    return questionInversion(d.plan, ecrituresRetenues(d.ecritures).filter((e) => cle(e.piece) === kc).flatMap((e) => e.lignes));
  }

  /** Juste, mais après « Voir la solution » : statut distinct, en mots et non par la couleur seule (audit du 24.11.2026). */
  const avecSolution = (p: string) => statut(p) === 'juste' && !!suivi[p]?.solutionVue;
  const libelleStatut = (x: Diagnostic | null, p?: string) =>
    x === 'juste' ? (p && avecSolution(p) ? 'Juste avec la solution' : 'Juste') : x === 'incomplete' ? 'Incomplète' : x && x !== 'manquante' ? 'À revoir' : '';
  const classeStatut = (x: Diagnostic | null, p?: string) =>
    x === 'juste' ? (p && avecSolution(p) ? 'juste-solution' : 'juste') : x === 'incomplete' ? 'neutre' : x && x !== 'manquante' ? 'revoir' : '';

  /** Chapitre de théorie lié à une opération, d'après les comptes de son corrigé. */
  /** Raccourcis clavier : affichés d'emblée tant qu'aucune écriture n'est validée, puis repliés. */
  let aideClavierOuverte = $state(false);

  function chapitreDe(k: string) {
    const c = solutionDe(k);
    if (!c) return null;
    const comptes = c.lignes.flatMap((l) => [l.debit, l.credit]).filter((x): x is string => !!x);
    return chapitrePourComptes(comptes, ex.niveau);
  }
  /** Erreur typique reconnue pour une opération (explication et chapitre à revoir), hors bouclement. */
  function erreurTypiqueDe(k: string) {
    if (k === PIECE_BOUCLEMENT) return null;
    const c = solutionDe(k);
    if (!c) return null;
    const lignes = ecrituresRetenues(d.ecritures).filter((e) => cle(e.piece) === k).flatMap((e) => e.lignes);
    const r = erreurTypique(lignes, c.lignes);
    const ch = r ? SOMMAIRE.find((x) => x.id === r.chapitre) : undefined;
    return r && ch ? { ...r, titre: ch.titre } : null;
  }
  function revoirTheorie(id: string) {
    etat.chapitreCible = id;
    etat.aller('theorie');
  }

  function voirSolution(p: string) {
    const ancien = suivi[p];
    if (ancien) etat.majSuivi({ ...suivi, [p]: { ...ancien, solutionVue: true } });
  }

  /**
   * Solution masquée pendant que l'élève corrige l'opération (second audit, 26.11.2026) : dès qu'une ligne de cette
   * pièce est saisie dans la grille, la solution se cache, pour qu'il la retrouve de mémoire au lieu de la recopier.
   * « Revoir la solution » la rouvre jusqu'à la validation suivante ; chaque fois est compté dans le suivi.
   */
  let solutionRevue = $state<string | null>(null);
  function solutionMasquee(kc: string): boolean {
    return kc !== PIECE_BOUCLEMENT && cle(piece) === kc && utiles.length > 0 && solutionRevue !== kc && !(maintenue && !retouchee);
  }
  function revoirSolution(kc: string) {
    solutionRevue = kc;
    const ancien = suivi[kc];
    if (ancien) etat.majSuivi({ ...suivi, [kc]: { ...ancien, revues: (ancien.revues ?? 0) + 1 } });
  }
  /** Indice du 2e niveau : la forme de l'écriture attendue, après une deuxième tentative fausse. */
  function indice2(kc: string): string | null {
    if (kc === PIECE_BOUCLEMENT) return null;
    const s = suivi[kc];
    const c = corrigeParPiece.get(kc);
    return s && c && s.essais >= 2 && !s.solutionVue ? indiceNiveau2(c) : null;
  }

  // ---- Saisie professionnelle (phase V4, maquette validée le 27.11.2026) ----
  /** Saisie rapide : permise par l'exercice, choisie par l'élève, jamais sur un écran étroit (elle demande un clavier). */
  const rapidePermise = $derived(ex.parametres.saisieRapide !== false && vueEleve(etat.genre));
  let large = $state(typeof window === 'undefined' || window.matchMedia('(min-width: 821px)').matches);
  $effect(() => {
    const mq = window.matchMedia('(min-width: 821px)');
    const maj = () => (large = mq.matches);
    mq.addEventListener('change', maj);
    return () => mq.removeEventListener('change', maj);
  });
  const rapide = $derived(rapidePermise && large && !!etat.prefs.saisieRapide);
  const modelesPermis = $derived(ex.parametres.modeles !== false && vueEleve(etat.genre) && !etat.verrouille);
  /** Recherche et filtres des écritures validées. */
  let recherche = $state('');
  let filtreCompte = $state('');
  let filtreDu = $state('');
  let filtreAu = $state('');
  const filtreActif = $derived(!!(recherche.trim() || filtreCompte || filtreDu || filtreAu));
  /** Pièce dont l'historique est déplié. */
  let historiqueOuvert = $state<string | null>(null);
  /** Modèles : liste à insérer ouverte, formulaire d'enregistrement ouvert. */
  let modelesOuverts = $state(false);
  /** Modèles : outil de la saisie rapide ; en saisie guidée, seulement si l'exercice n'offre pas la rapide (maquette du 30.12.2026). */
  const modelesVisibles = $derived(modelesPermis && large && (rapide || !rapidePermise));
  let nouveauModele = $state<{ nom: string; montant: boolean; libelle: boolean } | null>(null);
  let defilementJournal = $state<HTMLDivElement | undefined>();

  function noter(type: Parameters<typeof evenement>[0], e: Pick<Ecriture, 'id' | 'piece' | 'lignes'>, extra: Parameters<typeof evenement>[3] = {}) {
    if (etat.genre !== 'travail') return;
    etat.noterHistorique(evenement(type, e, new Date(), extra));
  }

  let editionId = $state<string | null>(null);
  /**
   * Entraînement : après une écriture à revoir, la grille reste sur elle (24.12.2026). Avant, elle passait à l'opération
   * suivante, et l'élève qui retapait la bonne écriture l'enregistrait sous le mauvais numéro.
   */
  let maintenue = $state(false);
  let voirPiece = $state(true);
  /** Dernière pièce validée : son verdict s'affiche sous la saisie jusqu'à la validation suivante. */
  let verdict = $state<{ cle: string; piece: string } | null>(null);
  /** Écriture dont les actions secondaires (extourner, supprimer) sont dépliées. */
  let actionsOuvertes = $state<string | null>(null);

  function prochaineOperation() {
    return operations.find((o) => !saisies.has(o.numero));
  }

  /** Énoncé papier (phase V2) : pas d'opérations dans le logiciel, l'élève saisit les numéros de pièce de la feuille. */
  const papier = $derived(estPapier(ex));
  /** Numéro proposé pour la prochaine pièce d'un énoncé papier : le plus grand numéro saisi, plus un. */
  const piecePapier = () => prochainePiece(d.ecritures.filter((e) => !e.automatique).map((e) => e.piece));
  const op0 = prochaineOperation();
  let date = $state(op0 ? dt(op0.date) : '');
  let piece = $state(op0?.numero ?? (estPapier(etat.exercice) ? prochainePiece(etat.dossier.ecritures.map((e) => e.piece)) : ''));
  /** Énoncé papier : un numéro de pièce déjà saisi est signalé (sans bloquer : une pièce peut avoir deux écritures). */
  const pieceDejaSaisie = $derived(
    papier && !editionId && piece.trim() !== '' && d.ecritures.some((e) => !e.automatique && !e.extourneDe && e.piece === piece.trim()),
  );
  let libelle = $state('');
  let lignes = $state<LigneSaisie[]>([nouvelleLigne()]);
  let erreurs = $state<string[]>([]);
  let grille: HTMLElement | undefined = $state();

  const utiles = $derived(lignes.filter((l) => l.debit || l.credit || l.montant !== null));
  const totalDebit = $derived(utiles.reduce((s, l) => s + (l.debit ? (l.montant ?? 0) : 0), 0));
  const totalCredit = $derived(utiles.reduce((s, l) => s + (l.credit ? (l.montant ?? 0) : 0), 0));
  const ecart = $derived(totalDebit - totalCredit);
  const incomplete = $derived(utiles.some((l) => (!l.debit && !l.credit) || l.montant === null));
  const equilibree = $derived(utiles.length > 0 && !incomplete && ecart === 0 && totalDebit > 0);
  /** L'écriture maintenue dans la grille a-t-elle été retouchée ? Tant que non, sa solution peut se lire. */
  const retouchee = $derived.by(() => {
    const e = editionId ? d.ecritures.find((x) => x.id === editionId) : undefined;
    const contenu = (ls: { debit: string | null; credit: string | null; montant: Centimes | null }[]) => JSON.stringify(ls.map((l) => [l.debit, l.credit, l.montant]));
    return !!e && contenu(utiles) !== contenu(e.lignes);
  });

  /** Écriture à revoir laissée telle quelle : « Enregistrer » (ou un double clic sur « Valider ») ne compte pas un essai de plus. */
  const inchangee = $derived.by(() => {
    const e = maintenue && !retouchee ? d.ecritures.find((x) => x.id === editionId) : undefined;
    return !!e && e.piece === piece.trim() && e.libelle === libelle.trim() && dt(e.date) === date.trim();
  });
  /**
   * Libellé facultatif en entraînement (décision de l'enseignant du 30.12.2026) : laissé vide, il devient « Opération 1 ».
   * En évaluation, il reste obligatoire et il est réclamé avant « Valider », pas après.
   */
  const libelleFacultatif = $derived(ex.mode === 'entrainement' && vueEleve(etat.genre));
  const prete = $derived(equilibree && (libelleFacultatif || libelle.trim() !== '') && !inchangee);
  function libelleParDefaut(p: string): string {
    const o = operations.find((x) => x.numero === p);
    if (o) return `${o.piece ? 'Pièce' : 'Opération'} ${p}`;
    return /^B\d+$/i.test(p) ? `Bouclement ${p.toUpperCase()}` : `Pièce ${p}`;
  }
  const operationCourante = $derived(operations.find((o) => o.numero === piece.trim()));

  // Ouverture depuis le récapitulatif de l'avancement : sélectionne l'opération demandée.
  $effect(() => {
    const cible = etat.pieceCiblee;
    if (cible) {
      etat.pieceCiblee = null;
      choisirOperation(cible);
    }
  });

  function choisirOperation(numero: string) {
    const o = operations.find((x) => x.numero === numero);
    if (!o) {
      // Écritures de bouclement (B1, B2…) : pièce proposée, datée de la fin de l'exercice.
      if (/^B\d+$/.test(numero)) {
        piece = numero;
        date = dt(d.fin);
        erreurs = [];
        tick().then(() => allerASaisie());
      }
      return;
    }
    // Opération déjà saisie : son écriture revient dans la grille pour être modifiée.
    const existante = derniereParPiece.get(cle(o.numero));
    const e = existante ? d.ecritures.find((x) => x.id === existante) : undefined;
    if (e && modifiable(e)) {
      modifier(e);
      return;
    }
    piece = o.numero;
    date = dt(o.date);
    erreurs = [];
    tick().then(() => allerASaisie());
  }

  function reinitialiser() {
    editionId = null;
    maintenue = false;
    solutionRevue = null;
    // Pendant le bouclement, la grille propose l'étape suivante (B2 après B1…).
    const etape = etapeCourante;
    const suivante = etape ? etapes.slice(etapes.indexOf(etape) + 1).find((e) => !etapesFaites.has(e.piece)) : undefined;
    const o = suivante ? undefined : prochaineOperation();
    piece = suivante?.piece ?? o?.numero ?? (papier || rapide ? piecePapier() : '');
    date = suivante ? dt(d.fin) : o ? dt(o.date) : date;
    libelle = '';
    lignes = [nouvelleLigne()];
    erreurs = [];
  }

  /**
   * Téléphone, entraînement : la date et la pièce, déjà remplies, tiennent sur une ligne avec « Modifier » (maquette
   * `saisie-allegee.html`, 30.12.2026). L'ordinateur garde toujours la grille complète d'un logiciel comptable.
   */
  let enteteOuverte = $state(false);
  const enteteRepliee = $derived(
    !large && !papier && libelleFacultatif && !enteteOuverte && !pieceDejaSaisie && !erreurs.length && !!piece.trim() && lireDate(date, annee(d.debut)) !== null,
  );

  /** Début de la saisie : le libellé ; s'il est replié (téléphone), l'opération, sans ouvrir le clavier. */
  function allerASaisie(sansDefiler = false) {
    const cible = enteteRepliee ? document.getElementById('operation-courante') : document.getElementById('saisie-libelle');
    cible?.focus({ preventScroll: sansDefiler });
  }

  let zoneVerdict = $state<HTMLDivElement | undefined>();
  /** Après une validation, le verdict doit être lu sans défiler : on le ramène en haut de la zone visible si besoin. */
  function montrerVerdict() {
    const el = zoneVerdict;
    if (!el || !el.firstElementChild) return;
    const r = el.getBoundingClientRect();
    const haut = el.closest('main')?.getBoundingClientRect().top ?? 0;
    if (r.top < haut || r.top > window.innerHeight - 80) el.scrollIntoView({ block: 'start' });
  }

  async function valider() {
    const iso = lireDate(date, annee(d.debut));
    if (!iso) {
      erreurs = ['Indiquez une date valide au format JJ.MM.AAAA.'];
      return;
    }
    const p = piece.trim();
    const contenu = {
      date: iso,
      piece: p,
      libelle: libelle.trim() || (libelleFacultatif && p ? libelleParDefaut(p) : ''),
      lignes: utiles.map((l) => ({ debit: l.debit, credit: l.credit, montant: l.montant ?? 0 })),
    };
    const ancienne = editionId ? d.ecritures.find((e) => e.id === editionId) : undefined;
    const r = editionId ? modifierEcriture(d, editionId, contenu) : ajouterEcriture(d, { id: nouvelId(d), ...contenu });
    if (!r.ok) {
      erreurs = r.erreurs;
      return;
    }
    etat.majDossier(r.valeur);
    if (ancienne && ancienne.piece !== p) evaluer(r.valeur, ancienne.piece, false);
    evaluer(r.valeur, p, true);
    const enregistree = editionId ? r.valeur.ecritures.find((x) => x.id === editionId) : r.valeur.ecritures.at(-1);
    if (enregistree) {
      noter(ancienne ? 'modifiee' : 'creee', enregistree, {
        ...(ancienne ? { avant: ancienne.lignes, ...(ancienne.piece !== p ? { pieceAvant: ancienne.piece } : {}) } : {}),
        ...(retour ? { statut: statut(cle(p)) } : {}),
      });
    }
    // Les écritures attendues du bouclement dépendent des comptes : on met son état à jour.
    if (cle(p) !== PIECE_BOUCLEMENT && etat.session!.suivi[PIECE_BOUCLEMENT]) evaluer(etat.dossier, PIECE_BOUCLEMENT, false);
    // Saisie rapide : le verdict s'affiche sur la ligne de la pièce, dans le journal au-dessus de la grille.
    verdict = rapide ? null : { cle: cle(p), piece: p };
    reinitialiser();
    const st = statut(cle(p));
    if (!rapide && enregistree && cle(p) !== PIECE_BOUCLEMENT && st && st !== 'juste' && st !== 'manquante' && modifiable(enregistree)) {
      reprendreEcriture(enregistree);
      maintenue = true;
    }
    await tick();
    if (rapide) {
      defilementJournal?.scrollTo({ top: defilementJournal.scrollHeight });
      document.getElementById('saisie-date')?.focus({ preventScroll: true });
    } else {
      allerASaisie(true);
      montrerVerdict();
    }
  }

  /** « Passer à la suivante » : l'opération reste à revoir (sa tuile le dit), la grille propose la suivante. */
  async function passerALaSuivante() {
    verdict = null;
    reinitialiser();
    await tick();
    allerASaisie();
  }

  function champs(): HTMLElement[] {
    return grille ? [...grille.querySelectorAll<HTMLElement>('[data-champ]')] : [];
  }

  async function touche(e: KeyboardEvent) {
    const cible = e.target as HTMLElement;
    const tr = cible.closest<HTMLElement>('[data-ligne]');
    const i = tr ? Number(tr.dataset.ligne) : -1;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm' && modelesVisibles) {
      e.preventDefault();
      modelesOuverts = !modelesOuverts;
      return;
    }
    if (e.key === 'Enter' && !e.defaultPrevented) {
      e.preventDefault();
      if (prete) return valider();
      if (equilibree) return void allerASaisie();
      const l = lignes[i];
      const ligneComplete = l && (l.debit || l.credit) && l.montant !== null;
      if (ligneComplete && i === lignes.length - 1) {
        lignes.push(rapide && ecart !== 0 ? { ...nouvelleLigne(), montant: Math.abs(ecart) } : nouvelleLigne());
        await tick();
        document.getElementById(`debit-${lignes[lignes.length - 1]!.cle}`)?.focus();
      } else {
        const tous = champs();
        tous[tous.indexOf(cible) + 1]?.focus();
      }
    } else if (e.key === 'Escape' && !e.defaultPrevented && i >= 0) {
      e.preventDefault();
      retirerLigne(i);
    }
  }

  /** Nouvelle ligne pour une écriture composée ; le curseur va dans son compte au débit. */
  async function ajouterLigne() {
    lignes.push(nouvelleLigne());
    await tick();
    document.getElementById(`debit-${lignes[lignes.length - 1]!.cle}`)?.focus();
  }

  function retirerLigne(i: number) {
    if (lignes.length > 1) lignes.splice(i, 1);
    else lignes = [nouvelleLigne()];
  }

  async function demanderExtourne(id: string) {
    const e = d.ecritures.find((x) => x.id === id);
    if (!e) return;
    const ok = await dialogue.demander({
      titre: `Extourner la pièce ${e.piece} « ${e.libelle} » ?`,
      texte: ["Une écriture inverse sera ajoutée au journal. L'écriture d'origine reste visible."],
      confirmer: "Extourner l'écriture",
    });
    if (!ok) return;
    const r = extourner(d, id, e.date);
    if (!r.ok) return void dialogue.informer("L'écriture n'a pas pu être extournée", r.erreurs);
    if (verdict?.cle === cle(e.piece)) verdict = null;
    actionsOuvertes = null;
    etat.majDossier(r.valeur);
    evaluer(r.valeur, e.piece, false);
    noter('extournee', e);
  }

  /** Suppression d'une écriture (et de son extourne éventuelle) ; les tentatives déjà comptées restent comptées. */
  async function demanderSuppression(id: string) {
    const e = d.ecritures.find((x) => x.id === id);
    if (!e) return;
    const avecExtourne = !e.extourneDe && estExtournee(d, id);
    const ok = await dialogue.demander({
      titre: `Supprimer ${e.extourneDe ? "l'extourne de " : ''}la pièce ${e.piece} « ${e.libelle} » ?`,
      texte: [...(avecExtourne ? ['Son extourne sera supprimée aussi.'] : []), "Vous pourrez ensuite saisir à nouveau l'opération."],
      confirmer: e.extourneDe ? "Supprimer l'extourne" : "Supprimer l'écriture",
      danger: true,
    });
    if (!ok) return;
    const r = supprimerEcriture(d, id);
    if (!r.ok) return void dialogue.informer("L'écriture n'a pas pu être supprimée", r.erreurs);
    if (editionId === id) reinitialiser();
    if (verdict?.cle === cle(e.piece)) verdict = null;
    actionsOuvertes = null;
    etat.majDossier(r.valeur);
    evaluer(r.valeur, e.piece, false);
    noter('supprimee', e);
    // La grille propose aussitôt la pièce supprimée, pour la saisir à nouveau (si l'élève n'a rien commencé).
    if (!e.extourneDe && utiles.length === 0 && !libelle.trim()) {
      piece = e.piece;
      date = dt(e.date);
      tick().then(() => allerASaisie());
    }
  }

  /** Dupliquer : l'écriture revient dans la grille, avec le numéro de pièce suivant, à vérifier et compléter. */
  async function dupliquer(e: Ecriture) {
    editionId = null;
    maintenue = false;
    actionsOuvertes = null;
    date = dt(e.date);
    piece = prochaineOperation()?.numero ?? piecePapier();
    libelle = e.libelle;
    lignes = e.lignes.map((l) => ({ cle: ++compteur, debit: l.debit, credit: l.credit, montant: l.montant }));
    erreurs = [];
    await tick();
    allerASaisie();
  }

  /** Modèle d'écriture : remet ses comptes (et son montant, son libellé s'ils ont été gardés) dans la grille. */
  async function insererModele(mo: ModeleEcriture) {
    modelesOuverts = false;
    if (!maintenue) editionId = null;
    if (mo.libelle) libelle = mo.libelle;
    lignes = mo.lignes.map((l) => ({ cle: ++compteur, debit: l.debit, credit: l.credit, montant: l.montant }));
    await tick();
    allerASaisie();
  }

  function enregistrerModele() {
    if (!nouveauModele?.nom.trim() || utiles.length === 0) return;
    const ecr = { libelle, lignes: utiles.map((l) => ({ debit: l.debit, credit: l.credit, montant: l.montant ?? 0 })) };
    etat.ajouterModele(modeleDepuis(ecr, nouveauModele.nom, nouveauModele.montant, nouveauModele.libelle));
    nouveauModele = null;
  }

  /** Remet une écriture validée dans la grille. */
  function reprendreEcriture(e: Ecriture) {
    editionId = e.id;
    date = dt(e.date);
    piece = e.piece;
    libelle = e.libelle;
    lignes = e.lignes.map((l) => ({ cle: ++compteur, debit: l.debit, credit: l.credit, montant: l.montant }));
    erreurs = [];
  }

  async function modifier(e: Ecriture) {
    maintenue = false;
    reprendreEcriture(e);
    await tick();
    document.querySelector('.saisie')?.scrollIntoView({ block: 'nearest' });
    allerASaisie();
  }

  const derniereParPiece = $derived.by(() => {
    const r = new Map<string, string>();
    for (const e of ecrituresTriees) if (!e.extourneDe && !estExtournee(d, e.id)) r.set(cle(e.piece), e.id);
    return r;
  });

  const nomCompte = (n: string | null) => (n ? `${intitules.get(n) ?? ''} (${n})` : '');

  const ecrituresTriees = $derived(
    d.ecritures.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date < b.e.date ? -1 : a.e.date > b.e.date ? 1 : a.i - b.i)).map((x) => x.e),
  );

  const ecrituresAffichees = $derived(
    filtreActif
      ? filtrerEcritures(ecrituresTriees, d.plan, {
          texte: recherche,
          compte: filtreCompte || null,
          du: filtreDu ? lireDate(filtreDu, annee(d.debut)) : null,
          au: filtreAu ? lireDate(filtreAu, annee(d.debut)) : null,
        })
      : ecrituresTriees,
  );
  const comptesDuJournal = $derived(
    [...new Set(d.ecritures.flatMap((e) => e.lignes.flatMap((l) => [l.debit, l.credit])).filter((n): n is string => !!n))].sort(),
  );


  // ---- Disposition (11.12.2026, maquette `exercice-disposition.html`, proposition A) ----
  /** Tuiles d'opérations : état lu par la forme et par un mot ; sans retour (évaluation), ni juste ni faux. */
  const tuiles = $derived(
    operations.map((o) => ({
      o,
      etat: etatTuile({ saisie: saisies.has(o.numero), retour, diagnostic: statut(o.numero), solutionVue: !!suivi[o.numero]?.solutionVue }),
    })),
  );
  const indexCourant = $derived(tuiles.findIndex((t) => t.o.numero === piece.trim()));
  const statutBouclement = $derived(retour && avecBouclement ? statut(PIECE_BOUCLEMENT) : null);
  const resume = $derived(
    resumeTuiles(tuiles.map((t) => t.etat)) +
      (statutBouclement && statutBouclement !== 'manquante' ? ` · Bouclement : ${libelleStatut(statutBouclement).toLowerCase()}` : ''),
  );
  const ligneCourante = $derived(
    indexCourant >= 0
      ? `${tuiles[indexCourant]!.o.piece ? 'Pièce' : 'Opération'} ${tuiles[indexCourant]!.o.numero} sur ${operations.length}`
      : `${operations.length} opération${operations.length > 1 ? 's' : ''}`,
  );
  /** Téléphone : tuiles repliées au départ ; « Énoncé complet » replié partout. */
  let opsOuvertes = $state(false);
  let enonceOuvert = $state(false);
  /** Une seule tabulation pour la liste des tuiles ; les flèches, Début et Fin passent d'une tuile à l'autre. */
  let focusTuile = $state(-1);
  let listeTuiles = $state<HTMLUListElement | undefined>();
  const arret = $derived(
    focusTuile >= 0 && focusTuile < tuiles.length ? focusTuile : indexCourant >= 0 ? indexCourant : Math.max(0, tuiles.findIndex((t) => t.etat === 'afaire')),
  );
  $effect(() => {
    void indexCourant;
    focusTuile = -1;
  });
  function toucheTuiles(e: KeyboardEvent) {
    const n = tuiles.length;
    if (!n) return;
    let i = arret;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = Math.min(n - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = Math.max(0, i - 1);
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = n - 1;
    else return;
    e.preventDefault();
    focusTuile = i;
    listeTuiles?.querySelectorAll<HTMLButtonElement>('button.tuile')[i]?.focus();
  }
  const motMajuscule = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const situation = $derived((ex.situation ?? '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean));

  /** Largeur de la zone du journal (mesurée, pas la largeur de l'écran) : bilan en colonne, pièce à côté de la grille. */
  let largeurZone = $state(0);
  const bilanAffiche = $derived(vueEleve(etat.genre) && !rapide);
  /** Exercice avec pièces (« Comme en entreprise ») : la pièce prend la place à côté de la grille, le bilan reste replié dessous. */
  const avecPieces = $derived(operations.some((o) => !!o.piece));
  const colonneBilan = $derived(bilanAffiche && !avecPieces && largeurZone >= ZONE_BILAN_COLONNE);
  const pieceCote = $derived(largeurZone >= ZONE_PIECE_COTE);
  /** Colonne de saisie étroite : colonnes de la grille resserrées pour garder le libellé lisible. */
  const compacte = $derived(largeurZone > 0 && (colonneBilan ? largeurZone - 316 : pieceCote && avecPieces ? largeurZone - 430 : largeurZone) < 900);

  function ecartTexte(x: Centimes) {
    return x > 0 ? `il manque ${m(x)} au crédit` : `il manque ${m(-x)} au débit`;
  }

  /** Pourquoi l'écriture ne peut pas encore être validée (le bouton est alors grisé). */
  const raison = $derived.by(() => {
    if (prete) return '';
    if (inchangee) return "Corrigez l'écriture, puis enregistrez la modification.";
    if (equilibree) return "Il manque le libellé : décrivez l'opération en quelques mots.";
    if (utiles.length === 0) return 'Choisissez les comptes et indiquez le montant.';
    const n = (l: LigneSaisie) => (lignes.length > 1 ? ` de la ligne ${lignes.indexOf(l) + 1}` : '');
    const sansCompte = utiles.find((l) => !l.debit && !l.credit);
    if (sansCompte) return `Choisissez le compte${n(sansCompte)}.`;
    const sansMontant = utiles.find((l) => l.montant === null);
    if (sansMontant) return `Indiquez le montant${n(sansMontant)} (exemple : 1'250.50).`;
    return `Écriture non équilibrée : ${ecartTexte(ecart)}.${lignes.length === 1 ? ' Ajoutez une ligne pour une écriture composée.' : ''}`;
  });
</script>

{#snippet picto(genre: 'succes' | 'erreur' | 'avert' | 'information')}
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    {#if genre === 'avert'}<path d="M10 3l8 14H2z" /><path d="M10 8v4M10 14.5v.5" />
    {:else}<circle cx="10" cy="10" r="8" />
      {#if genre === 'succes'}<path d="M6 10.5l2.7 2.7L14 7.5" />{:else if genre === 'erreur'}<path d="M7 7l6 6M13 7l-6 6" />{:else}<path d="M10 9v5M10 6v.5" />{/if}
    {/if}
  </svg>
{/snippet}

<!-- Solution d'une opération (ou écritures de bouclement attendues), une fois demandée par l'élève. -->
{#snippet solutionDetail(kc: string)}
  {@const solution = suivi[kc]?.solutionVue ? solutionDe(kc) : null}
  {#if solution && solutionMasquee(kc)}
    <p class="solution-masquee">
      Solution masquée pendant votre correction : retrouvez l'écriture de mémoire.
      <button class="btn-lien solution" onclick={() => revoirSolution(kc)}>Revoir la solution</button>
    </p>
  {:else if solution}
    <div class="solution-detail">
      <b>{kc === PIECE_BOUCLEMENT ? 'Écritures de bouclement attendues, d\'après vos comptes :' : `Solution de l'opération ${kc} :`}</b>
      <table>
        <tbody>
          {#each solution.lignes as l}
            <tr>
              <td>{l.debit ? 'Débit ' + nomCompte(l.debit) : ''}</td>
              <td>{l.credit ? 'Crédit ' + nomCompte(l.credit) : ''}</td>
              <td class="montant">{m(l.montant)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
      <!-- Raisonnement en trois questions (audit du 24.11.2026) : comprendre la solution, pas seulement la recopier. -->
      {#if kc !== PIECE_BOUCLEMENT}
        {@const etapes = raisonnementEcriture(d.plan, solution.lignes)}
        {#if etapes}
          <p class="raisonnement-titre">Le raisonnement : quels comptes, de quel type, augmentent-ils ou diminuent-ils ?</p>
          <ol class="raisonnement">{#each etapes as e}<li>{e}</li>{/each}</ol>
        {/if}
      {/if}
    </div>
  {/if}
{/snippet}

<!-- Liens d'aide d'une opération à revoir : solution, théorie. -->
{#snippet liensAide(kc: string, st: Diagnostic)}
  {@const s = suivi[kc]}
  {@const typique = st === 'compte' || st === 'compte_classe' || st === 'erronee' ? erreurTypiqueDe(kc) : null}
  {#if (solutionsOuvertes || solutionDisponible(s)) && !s?.solutionVue}
    <button class="btn-lien solution" onclick={() => voirSolution(kc)}>Voir la solution</button>
  {/if}
  {#if typique}
    <button class="btn-lien solution" onclick={() => revoirTheorie(typique.chapitre)}>Revoir la théorie : {typique.titre}</button>
  {:else}
    {#each [chapitreDe(kc)].filter((x) => x !== null) as ch (ch.id)}
      <button class="btn-lien solution" onclick={() => revoirTheorie(ch.id)}>Revoir la théorie : {ch.titre}</button>
    {/each}
  {/if}
{/snippet}

<!-- Bandeau des opérations (proposition A du 10.12.2026, retenue le 11.12.2026) : tuiles numérotées au-dessus du verdict
     et de la saisie, qui remplacent la colonne « Énoncé · opérations » ; le texte des opérations est dans « Énoncé
     complet ». Une seule tabulation pour les tuiles (flèches entre elles). Sur téléphone, replié en une ligne. -->
{#snippet marqueTuile(e: string)}
  {#if e === 'juste' || e === 'solution'}<span class="marque" aria-hidden="true">✓</span>
  {:else if e === 'revoir' || e === 'incomplete'}<span class="marque" aria-hidden="true"><span>!</span></span>
  {:else if e === 'saisie'}<span class="marque" aria-hidden="true"></span>{/if}
{/snippet}
{#snippet boutonEnonce(classe: string)}
  <button type="button" class={`btn btn-petit btn-discret ouvre-enonce ${classe}`} aria-expanded={enonceOuvert} aria-controls={enonceOuvert ? 'enonce-complet' : undefined} onclick={() => (enonceOuvert = !enonceOuvert)}>
    {enonceOuvert ? "Masquer l'énoncé complet" : 'Énoncé complet'}
  </button>
{/snippet}
{#snippet bandeauOperations()}
  <section class="carte bandeau-ops enonce" aria-labelledby="titre-operations" data-visite="enonce">
    {#if operations.length === 0}
      <h2 id="titre-operations" class="titre-ops">Opérations</h2>
      <p class="vide-ops">Aucune opération dans l'énoncé pour cet exercice.</p>
    {:else}
      <div class="tete-ops">
        <h2 id="titre-operations" class="titre-ops">Opérations</h2>
        <span class="resume">{resume}</span>
        {@render boutonEnonce('enonce-large')}
      </div>
      <button type="button" class="ouvre-ops" aria-expanded={opsOuvertes} aria-controls="contenu-operations" onclick={() => (opsOuvertes = !opsOuvertes)}>
        <span><span class="ligne-courante">{ligneCourante}</span><span class="resume">{resume}</span></span>
        <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <div class="contenu-ops" id="contenu-operations" class:ferme={!opsOuvertes}>
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <ul class="tuiles" aria-label="Opérations de l'énoncé" bind:this={listeTuiles} onkeydown={toucheTuiles}>
          {#each tuiles as t, i (t.o.numero)}
            <li>
              <button
                type="button"
                class={`tuile ${t.etat}`}
                aria-label={nomTuile(t.o.numero, t.etat, i === indexCourant, t.o.piece ? 'Pièce' : 'Opération')}
                aria-current={i === indexCourant ? 'step' : undefined}
                tabindex={i === arret ? 0 : -1}
                onfocus={() => (focusTuile = i)}
                onclick={() => choisirOperation(t.o.numero)}
              ><span class="numero">{t.o.numero}</span>{@render marqueTuile(t.etat)}</button>
            </li>
          {/each}
        </ul>
        {@render boutonEnonce('enonce-telephone')}
      </div>
      <!-- Rendu seulement une fois ouvert : le texte des opérations ne double pas celui de la saisie dans la page. -->
      {#if enonceOuvert}
      <div class="enonce-complet" id="enonce-complet" role="region" aria-label="Énoncé complet">
        {#each situation as para}<p class="situation"><TexteMontants texte={para} /></p>{/each}
        <ol>
          {#each tuiles as t, i (t.o.numero)}
            <li class:courante={i === indexCourant}>
              <button type="button" onclick={() => choisirOperation(t.o.numero)}>
                <span class="no">{t.o.numero}</span>
                <span class="texte"><TexteMontants texte={t.o.texte} /></span>
                {#if i === indexCourant || t.etat !== 'afaire'}
                  <span class={`etat-op ${t.etat}`}>{i === indexCourant ? 'En cours' : ''}{i === indexCourant && t.etat !== 'afaire' ? ' · ' : ''}{t.etat !== 'afaire' ? (i === indexCourant ? MOTS_TUILE[t.etat] : motMajuscule(MOTS_TUILE[t.etat])) : ''}</span>
                {/if}
              </button>
            </li>
          {/each}
          {#if retour && avecBouclement}
            <li class="bouclement">
              <span class="no"></span>
              <span class="texte">Écritures de bouclement</span>
              {#if statutBouclement && statutBouclement !== 'manquante'}
                <span class={`etat-op statut ${classeStatut(statutBouclement)}`}>{libelleStatut(statutBouclement)}</span>
              {/if}
            </li>
          {/if}
        </ol>
      </div>
      {/if}
    {/if}
  </section>
{/snippet}

<div class="titre tete-journal">
  <h1>Journal</h1>
  <!-- Le bandeau des opérations et l'en-tête donnent déjà l'avancement : ici, seulement pour les lecteurs d'écran. -->
  <span class="sous" class:sr-only={operations.length > 0 && !rapide && !papier}>
    {nbValidees} écriture{nbValidees > 1 ? 's' : ''} {retour ? 'validée' : 'enregistrée'}{nbValidees > 1 ? 's' : ''}
    {#if avance}{#if nbARevoir}· {nbARevoir} à revoir{/if} · {operations.length} opération{operations.length > 1 ? 's' : ''} en tout
    {:else if operations.length}· {saisies.size} opération{saisies.size > 1 ? 's' : ''} sur {operations.length} saisie{saisies.size > 1 ? 's' : ''}{/if}
  </span>
  {#if rapidePermise}
    <div class="interrupteur" role="group" aria-label="Façon de saisir">
      <button class="seg" aria-pressed={!rapide} onclick={() => (etat.prefs.saisieRapide = false)}>Saisie guidée</button>
      <button class="seg" aria-pressed={rapide} onclick={() => (etat.prefs.saisieRapide = true)}>Saisie rapide</button>
    </div>
  {/if}
</div>

{#if papier}
  <p class="message information bandeau-papier">
    Énoncé sur papier : le logiciel ne corrige pas pendant la saisie. Saisissez chaque opération de la feuille avec son
    numéro de pièce ; votre enseignant corrigera votre copie exportée.
  </p>
{/if}
<div class="zone-journal" class:avec-colonne={colonneBilan} class:piece-cote={pieceCote} class:compacte class:zone-large={largeurZone >= 1000} bind:clientWidth={largeurZone}>
  <div class="colonne-principale" class:rapide>
    {#if !papier}{@render bandeauOperations()}{/if}
    <!-- Verdict de la dernière écriture validée, au-dessus de la saisie (25.11.2026, audit) : après « Valider », il est
         ramené à l'écran s'il n'y est pas ; l'énoncé de l'opération suivante et la grille viennent juste dessous. -->
    <div class="verdict" bind:this={zoneVerdict} role="status" aria-live="polite" aria-atomic="true">
      {#if verdict}
        {@const kc = verdict.cle}
        {@const st = statut(kc)}
        {@const eV = d.ecritures.find((x) => x.id === derniereParPiece.get(kc))}
        {@const nomV = kc === PIECE_BOUCLEMENT ? 'Écritures de bouclement' : `${operations.find((o) => o.numero === kc)?.piece ? 'Pièce' : 'Opération'} ${kc}`}
        {#if !retour || !st || st === 'manquante'}
          {#if eV}
            <div class="message information">{@render picto('information')}<div><b>Écriture <span class="num">{verdict.piece}</span> enregistrée.</b></div></div>
          {/if}
        {:else if st === 'juste' && avecSolution(kc)}
          {@const suite = prochaineOperation()}
          <div class="message information">
            {@render picto('information')}
            <div><b>Juste avec la solution.</b> {nomV} : écriture correcte, passée après avoir vu la solution.{#if suite}{' '}Essayez l'opération <span class="num">{suite.numero}</span> sans l'ouvrir.{/if}</div>
          </div>
        {:else if st === 'juste'}
          {@const suite = prochaineOperation()}
          <div class="message succes">
            {@render picto('succes')}
            <div><b>Juste.</b> {nomV} : écriture correcte.{#if suite}{' '}Passez à l'opération <span class="num">{suite.numero}</span>.{/if}</div>
          </div>
        {:else if kc === PIECE_BOUCLEMENT && bouclementEnRoute}
          <div class="message succes">
            {@render picto('succes')}
            <div><b>Juste.</b> Bouclement, étape {bouclementEnRoute} sur {etapes.length} ({etapes[bouclementEnRoute - 1]?.piece}) : écriture correcte. Passez à <span class="num">{etapes[bouclementEnRoute]?.piece}</span>.</div>
          </div>
        {:else if st === 'incomplete'}
          <div class="message avert">
            {@render picto('avert')}
            <div>
              <b>{nomV} : incomplète.</b><p>{INDICES.incomplete}</p>
              <div class="actions-message">
                {#if eV && modifiable(eV)}<button class="btn btn-petit" onclick={() => modifier(eV)}>Compléter l'écriture</button>{/if}
                {#if maintenue && prochaineOperation()}<button class="btn btn-petit btn-discret" onclick={passerALaSuivante}>Passer à la suivante</button>{/if}
                {@render liensAide(kc, st)}
              </div>
              {@render solutionDetail(kc)}
            </div>
          </div>
        {:else}
          {@const typique = st === 'compte' || st === 'compte_classe' || st === 'erronee' ? erreurTypiqueDe(kc) : null}
          <div class="message erreur">
            {@render picto('erreur')}
            <div>
              <b>{nomV} : à revoir.</b>
              <p>{INDICES[st]}{kc === PIECE_BOUCLEMENT ? ' (Écritures de bouclement prises ensemble.)' : ''}</p>
              {#if indice2(kc)}<p><b>Indice :</b> {indice2(kc)}</p>{/if}
              {#if st === 'inversee'}
                {@const qi = questionDe(kc)}
                {#if qi}
                  <p class="pourquoi-verdict">{qi.question}</p>
                  {#key `${kc}-${suivi[kc]?.essais ?? 0}`}<details class="reponse-inversion"><summary>Vérifier ma réponse</summary><p>{qi.reponse}</p></details>{/key}
                {/if}
              {/if}
              {#if typique}<p class="pourquoi-verdict"><b>Pourquoi ?</b> {typique.explication}</p>{/if}
              <div class="actions-message">
                {#if eV && modifiable(eV)}<button class="btn btn-petit" onclick={() => modifier(eV)}>Corriger l'écriture</button>{/if}
                {#if maintenue && prochaineOperation()}<button class="btn btn-petit btn-discret" onclick={passerALaSuivante}>Passer à la suivante</button>{/if}
                {@render liensAide(kc, st)}
              </div>
              {@render solutionDetail(kc)}
            </div>
          </div>
        {/if}
      {/if}
    </div>

    {#if etat.consultation}
      <section class="carte formative-fin" aria-label="Exercice clôturé">
        <h2>Exercice {d.debut.slice(0, 4)} clôturé</h2>
        <p class="corps-carte">Cet exercice est clôturé : son journal se consulte, mais plus rien ne peut y être saisi ni modifié.</p>
      </section>
    {:else if etat.verrouille && ex.mode === 'evaluation'}
      <section class="carte formative-fin" aria-label="Évaluation terminée">
        <h2>Évaluation terminée</h2>
        <p class="corps-carte">La saisie est fermée : votre copie a été rendue et ne peut plus être modifiée. Votre enseignant la corrige.</p>
      </section>
    {:else if etat.verrouille}
      <section class="carte formative-fin" aria-label="Évaluation formative terminée">
        <h2>Évaluation formative terminée</h2>
        <p class="corps-carte">
          La saisie est fermée. Chaque opération indique ci-dessous si elle est juste ou à revoir ; pour une opération à
          revoir, « Voir la solution » affiche l'écriture attendue. Votre note indicative figure sur le tableau de bord.
        </p>
      </section>
    {:else}
    <section class="carte saisie manipulable" aria-label="Nouvelle écriture" data-visite="saisie">
      <h2 class:sr-only={!editionId && !!(operationCourante || etapeCourante)}>{editionId ? `Modification de la pièce ${piece}` : 'Nouvelle écriture'}</h2>
      {#if etapeCourante}
        {@const rang = etapes.indexOf(etapeCourante) + 1}
        <div class="operation-courante etape-bouclement">
          <div><b>Bouclement, étape {rang} sur {etapes.length} ({etapeCourante.piece}).</b> {etapeCourante.consigne}</div>
          <details class="sens-b">
            <summary>À quoi sert cette écriture ?</summary>
            <p>{etapeCourante.but}</p>
          </details>
          <ol class="etapes-b" aria-label="Étapes du bouclement : cliquez pour passer à une étape">
            {#each etapes as e (e.piece)}
              <li>
                <button
                  type="button"
                  class:faite={etapesFaites.has(e.piece)}
                  class:active={e === etapeCourante}
                  aria-current={e === etapeCourante ? 'step' : undefined}
                  onclick={() => choisirOperation(e.piece)}
                >
                  <span class="coche" aria-hidden="true">{etapesFaites.has(e.piece) ? '✓' : ''}</span>{e.piece} {e.titre}{#if etapesFaites.has(e.piece)}<span class="sr-only"> (saisie)</span>{/if}
                </button>
              </li>
            {/each}
          </ol>
          {#if aidesPermises}
            {#if niveauAide >= 1}
              <div class="aide-b"><b>La règle :</b> {etapeCourante.regle}</div>
            {/if}
            {#if niveauAide >= 2}
              {@const comptesB = comptesDeLEtape(d, etapeCourante.piece)}
              <div class="aide-b">
                {#if comptesB.length}
                  <b>Comptes concernés :</b> {comptesB.map((c) => c.intitule).join(', ')}.
                  Les montants se trouvent dans vos comptes.
                  <button class="btn-lien" onclick={() => etat.aller('balance')}>Voir les soldes dans la balance</button>
                {:else}
                  <b>Comptes concernés :</b> aucun compte de charges ou de produits n'a de solde pour l'instant. Saisissez
                  d'abord les opérations de l'énoncé.
                {/if}
              </div>
            {/if}
            {#if niveauAide === 0}
              <button class="btn-lien aide-lien" onclick={() => demanderAide(1)}>Besoin d'aide ?</button>
            {:else if niveauAide === 1}
              <button class="btn-lien aide-lien" onclick={() => demanderAide(2)}>Quels comptes sont concernés ?</button>
            {/if}
          {/if}
        </div>
      {:else if operationCourante}
        <div class="operation-courante" id="operation-courante" tabindex="-1" data-visite="operation">
          <span class="etiquette etiquette-jaune">{operationCourante.piece ? 'Pièce' : 'Opération'} <span class="num">{operationCourante.numero}</span><span class="sr-only">.</span></span>
          <span class="texte-operation"><TexteMontants texte={operationCourante.texte} /></span>
          {#if operationCourante.piece}
            <button class="btn-lien bascule-piece" onclick={() => (voirPiece = !voirPiece)}>
              {voirPiece ? 'Masquer la pièce' : 'Afficher la pièce'}
            </button>
          {/if}
        </div>
      {/if}
      <div class="plan-saisie" class:avec-piece={!!(operationCourante?.piece && voirPiece)}>
      {#if operationCourante?.piece && voirPiece}
        <!-- Zone qui défile : atteignable au clavier (règle WCAG scrollable-region-focusable). -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="zone-piece" tabindex="0" role="region" aria-label="Pièce comptable"><PieceVue piece={operationCourante.piece} /></div>
      {/if}
      <div class="grille-saisie">
      {#if enteteRepliee}
        <p class="entete-repliee">
          <span><span class="num">{date}</span> · {operationCourante?.piece || etapeCourante ? 'pièce' : 'opération'} <span class="num">{piece}</span>{#if libelle.trim() && libelle.trim() !== libelleParDefaut(piece.trim())}{' · '}{libelle.trim()}{/if}</span>
          <button type="button" class="btn-lien" onclick={async () => { enteteOuverte = true; await tick(); document.getElementById('saisie-date')?.focus(); }}>Modifier</button>
        </p>
      {/if}
      <table data-visite="grille">
        <thead>
          <tr>
            <th class="c-date">Date</th>
            <th class="c-piece">Pièce</th>
            <th>Libellé</th>
            <th class="c-compte cote-debit">Compte au débit</th>
            <th class="c-compte cote-credit">Compte au crédit</th>
            <th class="montant c-montant">Montant CHF</th>
            <th style="width:30px"><span class="sr-only">Retirer</span></th>
          </tr>
        </thead>
        <!-- Les touches proviennent des champs de saisie et remontent jusqu'ici (délégation). -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <tbody bind:this={grille} onkeydown={touche}>
          {#each lignes as l, i (l.cle)}
            <tr data-ligne={i}>
              {#if i === 0}
                <td data-etiquette="Date" class:replie={enteteRepliee}><input id="saisie-date" class="champ chiffres" aria-label="Date" placeholder="JJ.MM.AAAA" autocomplete="off" data-champ bind:value={date} /></td>
                <td data-etiquette="Pièce" class:replie={enteteRepliee}><input id="saisie-piece" class="champ num" aria-label="Pièce" autocomplete="off" data-champ bind:value={piece} /></td>
                <td data-etiquette={libelleFacultatif ? 'Libellé (facultatif)' : 'Libellé'} class="t-libelle" class:replie={enteteRepliee}><input id="saisie-libelle" class="champ" aria-label="Libellé" placeholder={libelleFacultatif && large ? 'Facultatif' : undefined} autocomplete="off" data-champ bind:value={libelle} /></td>
              {:else}
                <td></td><td></td><td></td>
              {/if}
              <td data-etiquette="Compte au débit" class="t-compte saisie-debit"><ChampCompte id={`debit-${l.cle}`} libelle={`Compte au débit, ligne ${i + 1}`} {comptes} bind:valeur={l.debit} /></td>
              <td data-etiquette="Compte au crédit" class="t-compte saisie-credit"><ChampCompte id={`credit-${l.cle}`} libelle={`Compte au crédit, ligne ${i + 1}`} {comptes} bind:valeur={l.credit} aligne="droite" /></td>
              <td data-etiquette="Montant CHF" class="t-montant"><ChampMontant id={`montant-${l.cle}`} libelle={`Montant, ligne ${i + 1}`} bind:valeur={l.montant} /></td>
              <td>
                {#if lignes.length > 1}
                  <button class="retirer" title="Retirer la ligne" aria-label={`Retirer la ligne ${i + 1}`} onclick={() => retirerLigne(i)}>×</button>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <div class="ajout-ligne">
        <button type="button" class="btn-ajout" onclick={ajouterLigne}><span aria-hidden="true">+</span> Ajouter une ligne</button>
        <span class="discret aide-composee">Écriture composée : une ligne par compte, au débit ou au crédit.</span>
        {#if modelesVisibles}
          <span class="modeles">
            <button type="button" class="btn-ajout" aria-expanded={modelesOuverts} onclick={() => (modelesOuverts = !modelesOuverts)}>Insérer un modèle</button>
            {#if utiles.length}<button type="button" class="btn-ajout" onclick={() => (nouveauModele = { nom: libelle.trim(), montant: true, libelle: false })}>Enregistrer comme modèle</button>{/if}
          </span>
        {/if}
      </div>
      {#if modelesOuverts && modelesVisibles}
        <div class="liste-modeles" role="region" aria-label="Vos modèles d'écritures">
          {#each etat.session?.modeles ?? [] as mo, i (i)}
            <div class="modele">
              <span><b>{mo.nom}</b> <span class="discret">{mo.lignes.map((l) => [l.debit ? intitules.get(l.debit) : '', l.credit ? intitules.get(l.credit) : ''].filter(Boolean).join(' / ')).join(' ; ')}</span>{#if mo.lignes.some((l) => l.montant !== null)}<span class="discret"> · </span><span class="discret num">{m(mo.lignes.reduce((t, l) => t + (l.debit ? (l.montant ?? 0) : 0), 0))}</span>{/if}</span>
              <span class="boutons-modele">
                <button class="btn btn-petit" onclick={() => insererModele(mo)}>Insérer</button>
                <button class="btn-lien" aria-label={`Supprimer le modèle ${mo.nom}`} onclick={() => etat.retirerModele(i)}>Supprimer</button>
              </span>
            </div>
          {:else}
            <p class="discret petit">Aucun modèle pour l'instant. Saisissez une écriture qui revient, puis « Enregistrer comme modèle ». Le logiciel n'en propose aucun.</p>
          {/each}
        </div>
      {/if}
      {#if nouveauModele && modelesVisibles}
        <form class="form-modele" onsubmit={(ev) => { ev.preventDefault(); enregistrerModele(); }}>
          <label><span class="discret petit">Nom du modèle</span><input class="champ" bind:value={nouveauModele.nom} aria-label="Nom du modèle" /></label>
          <label class="case"><input type="checkbox" bind:checked={nouveauModele.montant} /> Garder le montant</label>
          <label class="case"><input type="checkbox" bind:checked={nouveauModele.libelle} /> Garder le libellé</label>
          <button class="btn" type="button" onclick={() => (nouveauModele = null)}>Annuler</button>
          <button class="btn btn-principal" type="submit" disabled={!nouveauModele.nom.trim()}>Enregistrer le modèle</button>
        </form>
      {/if}

      <div class="equilibre" class:simple={lignes.length === 1 && !rapide} data-visite="equilibre">
        <!-- Ligne d'équilibre (direction « Partie double », 08.12.2026) : débit à gauche, crédit à droite, la part qui
             manque en pointillé. Le texte de #raison-validation reste la source pour les lecteurs d'écran. -->
        <!-- Écriture simple : les deux côtés sont égaux par construction, la ligne d'équilibre n'apprend rien (30.12.2026). -->
        {#if lignes.length > 1 || rapide}
        <div class="plateaux">
          <LigneEquilibre gauche="Total au débit" droite="Total au crédit" montantGauche={totalDebit} montantDroite={totalCredit}>
            {#snippet verdict()}
              <span class="verdict-eq" aria-hidden="true">
                {#if equilibree}
                  <span class="eq-ok">{@render picto('succes')}Écriture équilibrée</span>
                {:else if utiles.length && !incomplete && ecart !== 0}
                  <span class="eq-manque">{@render picto('information')}<span>Il manque <b class="num" class:au-debit={ecart < 0}>{m(Math.abs(ecart))}</b> {ecart > 0 ? 'au crédit' : 'au débit'}</span></span>
                {/if}
              </span>
            {/snippet}
          </LigneEquilibre>
        </div>
        {/if}
        <div class="boutons">
          {#if utiles.length || lignes.length > 1 || editionId}<button class="btn-lien" onclick={() => { reinitialiser(); void tick().then(() => allerASaisie(true)); }}>{editionId ? 'Annuler la modification' : 'Effacer la saisie'}</button>{/if}
          <button class="btn btn-principal btn-valider" disabled={!prete} aria-describedby="raison-validation" onclick={valider}>{editionId ? 'Enregistrer la modification' : "Valider l'écriture"}<span class="fleche" aria-hidden="true">→</span></button>
        </div>
        <div class="etat-equilibre" aria-live="polite" id="raison-validation">
          {#if prete}
            <span class="sr-only">L'écriture est équilibrée, vous pouvez la valider.</span>
          {:else}
            <!-- « Il manque… au crédit » est déjà écrit sur la ligne d'équilibre dès la deuxième ligne. -->
            <span class="raison-texte" class:sr-only={(lignes.length > 1 || rapide) && utiles.length > 0 && !incomplete && ecart !== 0}>{raison}</span>
          {/if}
        </div>
      </div>
      {#if pieceDejaSaisie}
        <p class="message avert piece-deja" role="status">
          La pièce {piece.trim()} existe déjà dans le journal. Vérifiez le numéro sur la feuille, ou validez quand même s'il s'agit d'une seconde écriture de la même pièce.
        </p>
      {/if}
      {#if erreurs.length}
        <div class="alerte erreurs" role="alert">
          <b>L'écriture n'a pas été validée :</b>
          <ul>{#each erreurs as e}<li>{e}</li>{/each}</ul>
        </div>
      {/if}
      <details class="aide-clavier" bind:open={aideClavierOuverte}>
        <summary>Raccourcis clavier</summary>
        <kbd>Tab</kbd> champ suivant · <kbd>Entrée</kbd> ligne suivante, puis validation quand l'écriture est équilibrée ·
        <kbd>Échap</kbd> retire la ligne · compte : cliquez dans le champ ou tapez une partie du nom, puis <kbd>Tab</kbd> ou <kbd>Entrée</kbd> choisit le compte en surbrillance
      </details>
      </div>
      </div>
    </section>
    {/if}

    {#if bilanAffiche && !colonneBilan}<div class="bilan-sous-saisie"><BilanVivant /></div>{/if}

    {#if horsEnonce.length}
      <div class="message avert hors-enonce" role="status">
        {@render picto('avert')}
        <div>
          <b>{horsEnonce.length > 1 ? `Pièces ${horsEnonce.join(', ')} : ces numéros ne correspondent` : `Pièce ${horsEnonce[0]} : ce numéro ne correspond`} à aucune opération de l'énoncé.</b>
          <p>{horsEnonce.length > 1 ? 'Ces écritures sont' : 'Cette écriture est'} dans vos comptes, mais {horsEnonce.length > 1 ? 'elles ne sont rattachées' : "elle n'est rattachée"} à aucune opération. Vérifiez le numéro de pièce et corrigez-le.</p>
        </div>
      </div>
    {/if}

    <section class="carte ecritures-validees" aria-label="Écritures validées">
      <h2>Écritures validées{#if filtreActif}<span class="trouvees"> · {ecrituresAffichees.length} écriture{ecrituresAffichees.length > 1 ? 's' : ''} trouvée{ecrituresAffichees.length > 1 ? 's' : ''} · total <span class="num">{m(totalEcritures(ecrituresAffichees))}</span></span>{/if}</h2>
      {#if d.ecritures.length > 0}
        <div class="filtres-journal" role="search" aria-label="Filtres du journal">
          <input class="champ recherche-journal" type="search" bind:value={recherche} placeholder="Rechercher : libellé, compte, montant, pièce" aria-label="Rechercher dans le journal" />
          <select class="champ" bind:value={filtreCompte} aria-label="Filtrer par compte">
            <option value="">Tous les comptes</option>
            {#each comptesDuJournal as n}<option value={n}>{intitules.get(n) ?? n}</option>{/each}
          </select>
          <input class="champ chiffres date-filtre" bind:value={filtreDu} placeholder="du JJ.MM" aria-label="Du (date)" />
          <input class="champ chiffres date-filtre" bind:value={filtreAu} placeholder="au JJ.MM" aria-label="Au (date)" />
          {#if filtreActif}<button class="btn-lien" onclick={() => { recherche = ''; filtreCompte = ''; filtreDu = ''; filtreAu = ''; }}>Effacer les filtres</button>{/if}
        </div>
      {/if}
      {#if d.ecritures.length === 0}
        <p class="vide">
          Aucune écriture pour l'instant.
          {#if operations[0]}Commencez par saisir l'opération {operations[0].numero}.{:else if papier}Commencez par la première opération de la feuille.{/if}
        </p>
      {:else}
        <div class="defilement" bind:this={defilementJournal}><table class="journal">
          <thead>
            <tr>
              <th class="j-date">Date</th>
              <th class="j-piece">Pièce</th>
              <th class="j-libelle">Libellé</th>
              <th class="j-compte col-debit">Débit</th>
              <th class="j-compte col-credit">Crédit</th>
              <th class="montant j-montant">Montant</th>
              {#if retour}<th class="j-correction">Correction</th>{/if}
              <th class="j-actions"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {#each ecrituresAffichees as e, k (e.id)}
              {@const extournee = estExtournee(d, e.id)}
              {#each e.lignes as l, j}
                <tr
                  class:zebre={k % 2 === 1}
                  class:annulee={extournee || !!e.extourneDe}
                  class:modifiable={modifiable(e)}
                  class:premiere={j === 0}
                  title={modifiable(e) ? 'Double-cliquez pour modifier cette écriture' : undefined}
                  ondblclick={() => modifiable(e) && modifier(e)}
                >
                  {#if j === 0}
                    <td class="chiffres t-date">{dt(e.date)}</td>
                    <td class="num t-piece"><span class="etiq-mobile">Pièce </span>{e.piece}</td>
                    <td class="t-libelle">
                      <span class:barre={extournee}>{e.libelle}</span>
                      {#if extournee}<span class="mention">extournée</span>{/if}
                      {#if e.automatique}<span class="mention" title="Écriture passée par le logiciel : elle n'est ni corrigée ni modifiable.">automatique</span>{/if}
                    </td>
                  {:else}
                    <td></td><td></td><td></td>
                  {/if}
                  <td class="col-debit t-compte">{#if l.debit}<span class="etiq-mobile">Débit </span>{intitules.get(l.debit)}<span class="int num">{l.debit}</span>{/if}</td>
                  <td class="col-credit t-compte">{#if l.credit}<span class="etiq-mobile">Crédit </span>{intitules.get(l.credit)}<span class="int num">{l.credit}</span>{/if}</td>
                  <td class="montant t-montant">{m(l.montant)}</td>
                  {#if retour}
                    <td class="t-correction">
                      {#if j === 0 && !extournee && !e.extourneDe && !e.automatique}
                        <span class={`statut ${classeStatut(statut(cle(e.piece)), cle(e.piece))}`}>{libelleStatut(statut(cle(e.piece)), cle(e.piece))}</span>
                      {/if}
                    </td>
                  {/if}
                  <td class="actions">
                    {#if j === 0}
                      {#if !etat.verrouille && !etat.consultation && !e.automatique}
                      <div class="boutons-ecriture">
                        {#if !extournee && !e.extourneDe && modifAutorisee}<button class="action-ecr" aria-label={`Modifier la pièce ${e.piece}`} onclick={() => modifier(e)}>Modifier</button>{/if}
                        <button
                          class="action-ecr plus"
                          aria-expanded={actionsOuvertes === e.id}
                          aria-label={`Autres actions pour la pièce ${e.piece}${e.extourneDe ? ' (extourne)' : ''}`}
                          title="Autres actions : extourner, supprimer"
                          onclick={() => (actionsOuvertes = actionsOuvertes === e.id ? null : e.id)}
                        ><span aria-hidden="true">⋯</span></button>
                        {#if actionsOuvertes === e.id}
                          {#if !extournee && !e.extourneDe}
                            <button class="action-ecr large" aria-label={`Extourner la pièce ${e.piece}`} onclick={() => demanderExtourne(e.id)}>Extourner</button>
                          {/if}
                          <button class="action-ecr large supprimer" aria-label={`Supprimer la pièce ${e.piece}${e.extourneDe ? ' (extourne)' : ''}`} onclick={() => demanderSuppression(e.id)}>Supprimer</button>
                          {#if !e.extourneDe}<button class="action-ecr large" aria-label={`Dupliquer la pièce ${e.piece}`} onclick={() => dupliquer(e)}>Dupliquer</button>{/if}
                          {#if historiqueDePiece(etat.session?.historique, e.piece).length}
                            <button class="action-ecr large" aria-label={`Historique de la pièce ${e.piece}`} onclick={() => { historiqueOuvert = historiqueOuvert === e.piece ? null : e.piece; actionsOuvertes = null; }}>Historique</button>
                          {/if}
                        {/if}
                      </div>
                      {/if}
                    {/if}
                  </td>
                </tr>
              {/each}
              {#if historiqueOuvert === e.piece && !e.extourneDe}
                <tr class="ligne-historique">
                  <td colspan={retour ? 8 : 7}>
                    <div class="historique">
                      <b>Historique · pièce <span class="num">{e.piece}</span></b>
                      <ol>
                        {#each historiqueDePiece(etat.session?.historique, e.piece) as h}
                          <li>
                            <span class="quand num">{dateHeure(h.le)}</span>
                            <span>
                              <b>{h.type === 'creee' ? 'Créée' : h.type === 'modifiee' ? 'Modifiée' : h.type === 'extournee' ? 'Extournée' : 'Supprimée'}</b>
                              {#if h.type === 'modifiee' && h.avant && h.lignes} · {decrireModification(h.avant, h.lignes, (n) => intitules.get(n) ?? n, m)}{h.pieceAvant ? ` (pièce ${h.pieceAvant} → ${h.piece})` : ''}{/if}
                              {#if h.type === 'creee' && h.lignes} · {h.lignes.map((l) => [l.debit ? intitules.get(l.debit) : '', l.credit ? intitules.get(l.credit) : ''].filter(Boolean).join(' / ')).join(' ; ')} <span class="num">{m(h.lignes.reduce((t, l) => t + (l.debit ? l.montant : 0), 0))}</span>{/if}
                            </span>
                            {#if h.statut && h.statut !== 'manquante'}<span class={`statut ${classeStatut(h.statut)}`}>{libelleStatut(h.statut)}</span>{/if}
                          </li>
                        {/each}
                      </ol>
                    </div>
                  </td>
                </tr>
              {/if}
              {@const kc = cle(e.piece)}
              {@const st = statut(kc)}
              {#if retour && derniereParPiece.get(kc) === e.id && st && st !== 'juste' && st !== 'manquante' && verdict?.cle !== kc}
                {@const typique = st === 'compte' || st === 'compte_classe' || st === 'erronee' ? erreurTypiqueDe(kc) : null}
                <tr class="ligne-retour" class:zebre={k % 2 === 1}>
                  <td class="vide-mobile"></td><td class="vide-mobile"></td>
                  <td colspan="6" class="t-retour">
                    {#if st === 'incomplete'}
                      <div class="retour neutre">{kc === PIECE_BOUCLEMENT && bouclementEnRoute ? `Juste jusqu'ici. Il reste ${etapes[bouclementEnRoute]?.piece ?? "la suite"} à passer.` : INDICES.incomplete} {@render liensAide(kc, st)}</div>
                      {@render solutionDetail(kc)}
                    {:else}
                      <div class="retour">
                        <b>Indice :</b> {INDICES[st]}
                        {#if indice2(kc)}{indice2(kc)}{/if}
                        {kc === PIECE_BOUCLEMENT ? '(Écritures de bouclement prises ensemble.) ' : ''}
                        {modifAutorisee
                          ? "Modifiez l'écriture (bouton Modifier ou double-clic sur la ligne), ou supprimez-la."
                          : "Supprimez l'écriture (ou extournez-la), puis saisissez à nouveau l'opération."}
                        {#if !typique}{@render liensAide(kc, st)}{/if}
                      </div>
                      {#if typique}
                        <div class="retour pourquoi">
                          <b>Pourquoi ?</b> {typique.explication}
                          {@render liensAide(kc, st)}
                        </div>
                      {/if}
                      {@render solutionDetail(kc)}
                    {/if}
                  </td>
                </tr>
              {/if}
            {/each}
          </tbody>
        </table></div>
      {/if}
    </section>
  </div>

  {#if colonneBilan}<div class="colonne-bilan"><BilanVivant colonne /></div>{/if}
</div>

<style>
  /* Zone du journal : une colonne ; le bilan en direct passe à droite quand la zone est assez large (mesurée). */
  .zone-journal { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
  .zone-journal.avec-colonne { grid-template-columns: minmax(0, 1fr) 300px; }
  .colonne-bilan { position: sticky; top: 0; min-width: 0; }
  .bilan-sous-saisie { margin-top: 16px; }
  .bilan-sous-saisie :global(.bilan-vivant) { margin-bottom: 0; }
  .zone-journal.compacte .c-date { width: 118px; }
  .zone-journal.compacte .c-piece { width: 44px; }
  .zone-journal.compacte .c-compte { width: 150px; }
  .zone-journal.compacte .c-montant { width: 92px; }

  /* Bandeau des opérations : tuiles numérotées (vrais boutons), état par la forme et un mot. */
  .bandeau-ops { padding: 10px 16px; margin-bottom: 12px; }
  .tete-ops { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; }
  .titre-ops { font-size: var(--t-15); margin: 0; letter-spacing: var(--interlettrage-titre-petit); }
  .resume { font-size: var(--t-13); color: var(--c-texte-2); }
  .tete-ops .ouvre-enonce { margin-left: auto; }
  .vide-ops { margin: 6px 0 0; color: var(--c-texte-2); font-size: var(--t-14); }
  .ouvre-ops { display: none; }
  .enonce-telephone { display: none; }
  .tuiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 52px)); gap: 10px 6px; list-style: none; padding: 0; margin: 10px 0 2px; }
  .tuile {
    position: relative; display: grid; place-items: center; width: 100%; height: 34px; padding: 0; cursor: pointer;
    font: inherit; font-family: var(--police-mono); font-variant-numeric: tabular-nums; font-weight: 600; font-size: var(--t-14);
    border-radius: var(--r-1); border: 1.5px solid var(--c-bordure); background: var(--c-fond); color: var(--c-encre);
  }
  @media (pointer: coarse) { .tuile { height: 44px; } }
  .tuile:hover { background: var(--c-fond-2); }
  .tuile .marque {
    position: absolute; top: -6px; right: -6px; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center;
    font-family: var(--police); font-size: 11px; font-weight: 800; line-height: 1; border: 1.5px solid var(--c-fond);
  }
  .tuile.juste { border: 2px solid var(--c-succes); background: var(--c-succes-fond); }
  .tuile.juste .marque { background: var(--c-succes); color: var(--c-fond); }
  .tuile.solution { border: 2px dashed var(--c-succes); }
  .tuile.solution .marque { background: var(--c-fond); color: var(--c-succes); border: 1.5px solid var(--c-succes); border-radius: 4px; }
  .tuile.revoir { border: 2px solid var(--c-erreur); background: var(--c-erreur-fond); }
  .tuile.revoir .marque, .tuile.incomplete .marque { border-radius: 3px; transform: rotate(45deg); width: 16px; height: 16px; }
  .tuile.revoir .marque { background: var(--c-erreur); color: var(--c-fond); }
  .tuile.revoir .marque > span, .tuile.incomplete .marque > span { transform: rotate(-45deg); }
  .tuile.incomplete { border: 2px dashed var(--c-avert-trait); background: var(--c-avert-fond); }
  .tuile.incomplete .marque { background: var(--c-avert-trait); color: var(--c-sur-jaune); }
  .tuile.saisie { border: 2px solid var(--c-encre); background: var(--c-fond-2); }
  .tuile.saisie .marque { background: var(--c-encre); width: 10px; height: 10px; top: -4px; right: -4px; }
  .tuile[aria-current='step'] {
    background: var(--c-marque); border: 2px solid var(--c-marque); color: var(--c-sur-marque);
    box-shadow: 0 0 0 2px var(--c-fond), 0 0 0 4px var(--c-encre);
  }
  .tuile[aria-current='step']::after {
    content: ''; position: absolute; bottom: -10px; left: 50%; margin-left: -5px; border: 5px solid transparent; border-top-color: var(--c-encre);
  }
  .tuile[aria-current='step'] .marque { display: none; }
  .enonce-complet { margin-top: 12px; border-top: 1px solid var(--c-bordure-3); padding-top: 10px; }
  .situation { font-size: var(--t-14); color: var(--c-texte-corps); margin: 0 0 8px; max-width: 75ch; }
  .enonce-complet ol { list-style: none; margin: 0; padding: 0; }
  .zone-large .enonce-complet ol { columns: 2; column-gap: 20px; }
  .enonce-complet li { break-inside: avoid; border-bottom: 1px solid var(--c-bordure-3); }
  .enonce-complet li button {
    display: grid; grid-template-columns: 40px 1fr; gap: 2px 10px; width: 100%; text-align: left; font: inherit; font-size: var(--t-14);
    color: inherit; background: none; border: 0; padding: 7px 4px; cursor: pointer;
  }
  .enonce-complet li button:hover { background: var(--c-zebra); }
  .enonce-complet li.courante button { background: var(--c-selection); }
  .enonce-complet li.bouclement { display: grid; grid-template-columns: 40px 1fr; gap: 2px 10px; padding: 7px 4px; font-size: var(--t-14); font-style: italic; }
  .enonce-complet li.courante .no { background: var(--c-marque); border-color: var(--c-marque); color: var(--c-sur-marque); }
  .etat-op { grid-column: 2; font-size: var(--t-12); font-weight: 600; color: var(--c-texte-2); justify-self: start; }
  .etat-op.juste { color: var(--c-succes); }
  .etat-op.revoir { color: var(--c-erreur); }
  .etat-op.incomplete { color: var(--c-avert); }
  .bandeau-papier { margin: 0 0 var(--e-4); }
  .piece-deja { margin: var(--e-2) 0 0; }
  .colonne-principale { min-width: 0; display: flex; flex-direction: column; }
  /* Saisie rapide : le journal au-dessus, la grille de saisie dessous, comme dans un logiciel comptable. */
  .colonne-principale.rapide .ecritures-validees { order: -1; margin-top: 0; margin-bottom: 16px; }
  .colonne-principale.rapide .ecritures-validees .defilement { max-height: 52vh; overflow-y: auto; }
  .colonne-principale.rapide :global(.message.hors-enonce) { order: -2; }
  .colonne-principale.rapide .bandeau-ops { order: -3; }
  /* Tête du journal sur une ligne (24.12.2026) : « Valider » doit se voir sans défiler sur un portable. */
  .tete-journal { align-items: center; justify-content: flex-start; gap: 6px 16px; margin-bottom: var(--e-3); }
  .tete-journal .interrupteur { margin-left: auto; }
  .interrupteur { display: inline-flex; gap: var(--e-1); padding: 3px; background: var(--c-segments); border-radius: var(--r-pilule); }
  .seg { font: inherit; font-size: var(--t-14); font-weight: 600; padding: 0 var(--e-4); min-height: 32px; border: 0; border-radius: var(--r-pilule); background: transparent; color: var(--c-encre); cursor: pointer; }
  .seg[aria-pressed='true'] { background: var(--c-action); color: var(--c-sur-action); border-color: var(--c-action); }
  @media (max-width: 820px) { .interrupteur { display: none; } }
  .filtres-journal { display: flex; gap: var(--e-2); flex-wrap: wrap; align-items: center; padding: 0 16px 12px; }
  .filtres-journal .champ { width: auto; }
  .filtres-journal .recherche-journal { flex: 1 1 220px; min-width: 0; }
  .filtres-journal select.champ { max-width: 240px; }
  .date-filtre { width: 100px; }
  .trouvees { font-weight: normal; font-size: var(--t-13); color: var(--c-texte-2); }
  .entete-repliee { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0; padding: 4px 18px 0; color: var(--c-texte-2); font-size: var(--t-14); }
  .entete-repliee > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #operation-courante:focus { outline: none; }
  .reponse-inversion { margin-top: 4px; }
  .reponse-inversion summary { cursor: pointer; font-weight: 600; min-height: 24px; text-decoration: underline; text-underline-offset: 3px; }
  .modeles { display: inline-flex; gap: var(--e-2); margin-left: auto; flex-wrap: wrap; }
  .liste-modeles, .form-modele { margin: var(--e-2) 0; padding: var(--e-3); border: 1px solid var(--c-bordure-2); border-radius: var(--r-3); background: var(--c-fond-tete); }
  .modele { display: flex; justify-content: space-between; gap: var(--e-3); align-items: center; padding: 4px 0; flex-wrap: wrap; }
  .boutons-modele { display: inline-flex; gap: var(--e-2); align-items: center; }
  .form-modele { display: flex; gap: var(--e-3); align-items: flex-end; flex-wrap: wrap; }
  .form-modele label { display: flex; flex-direction: column; gap: 2px; }
  .form-modele label.case { flex-direction: row; align-items: center; gap: 6px; }
  .ligne-historique td { background: var(--c-info-fond); }
  .historique ol { list-style: none; margin: 6px 0 0; padding: 0; }
  .historique li { display: flex; gap: var(--e-3); align-items: baseline; flex-wrap: wrap; padding: 3px 0; font-size: var(--t-13); }
  .historique .quand { color: var(--c-texte-2); min-width: 130px; }
  .saisie td { padding: 5px 6px; border-bottom: none; }
  .saisie tbody tr:hover td { background: none; }
  /* Énoncé de l'opération (maquette) : étiquette jaune penchée, puis le texte en grand, à l'encre. */
  .operation-courante { padding: 12px 22px 10px; background: var(--c-fond); border-bottom: 1px solid var(--c-bordure-3); line-height: 1.45; }
  .operation-courante > .etiquette { margin-right: 10px; vertical-align: 2px; }
  .texte-operation { font-size: var(--t-17); font-weight: 600; letter-spacing: -0.01em; color: var(--c-encre); }
  .operation-courante.etape-bouclement { background: var(--c-zebra); }
  .bascule-piece { margin-left: 10px; font-size: var(--t-13); }
  .etapes-b { list-style: none; margin: 8px 0 0; padding: 0; display: flex; gap: 8px; flex-wrap: wrap; font-size: var(--t-13); }
  .etapes-b button {
    font: inherit; cursor: pointer; padding: 3px 10px; border-radius: 999px; background: var(--c-fond);
    border: 1px solid var(--c-bordure-2); color: var(--c-texte-2);
  }
  .etapes-b button:hover { border-color: var(--c-structure); color: var(--c-structure); }
  .etapes-b button.active { border-color: var(--c-structure); color: var(--c-structure); font-weight: bold; }
  .etapes-b button.faite { background: var(--c-ok-fond); border-color: transparent; color: var(--c-ok); }
  .sens-b { margin-top: 6px; font-size: var(--t-14); }
  .sens-b summary { cursor: pointer; color: var(--c-structure); font-weight: bold; font-size: var(--t-13); }
  .sens-b p { margin: 6px 0 0; padding: 8px 12px; background: var(--c-fond); border-left: 3px solid var(--c-accent); border-radius: var(--r-1); }
  .coche { display: inline-block; min-width: 0; margin-right: 4px; }
  .coche:empty { margin-right: 0; }
  .aide-b { margin-top: 8px; padding: 8px 12px; background: var(--c-fond); border-left: 3px solid var(--c-trait-fort); border-radius: var(--r-1); font-size: var(--t-14); }
  .aide-lien { display: inline-block; margin-top: 8px; font-size: var(--t-13); font-weight: bold; }
  .zone-piece { padding: 10px 18px; background: var(--c-fond-2); border-bottom: 1px solid var(--c-bordure-3); max-height: 420px; overflow-y: auto; }
  .grille-saisie { min-width: 0; }
  .ajout-ligne { display: flex; align-items: center; gap: 14px; padding: 2px 14px 12px; flex-wrap: wrap; font-size: var(--t-13); }
  .btn-ajout {
    font: inherit; font-weight: bold; font-size: var(--t-13); color: var(--c-structure); background: var(--c-fond); cursor: pointer;
    border: 1.5px dashed var(--c-bordure); border-radius: var(--r-pilule); padding: 6px 14px;
  }
  .btn-ajout:hover { background: var(--c-survol); border-style: solid; }
  /* Zone large (mesurée) : la pièce justificative à côté de la grille de saisie. */
  .piece-cote .plan-saisie.avec-piece { display: grid; grid-template-columns: minmax(0, 1fr) clamp(400px, 37%, 470px); }
  .piece-cote .plan-saisie.avec-piece .zone-piece { order: 2; max-height: 560px; border-bottom: 0; border-left: 1px solid var(--c-bordure-3); }
  .retirer {
    border: none; background: none; color: var(--c-texte-2); font-size: var(--t-17); line-height: 1; cursor: pointer; padding: 0;
    min-width: 28px; min-height: 28px;
  }
  @media (pointer: coarse) { .retirer { min-width: 44px; min-height: 44px; font-size: var(--t-20); } }
  .retirer:hover { color: var(--c-negatif); }
  /* Carte qu'on manipule : bordure encre et ombre décalée (.manipulable, theme.css). */
  .saisie > h2 { font-size: var(--t-15); }
  .equilibre {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--e-3) var(--e-5);
    padding: var(--e-4) 18px; border-top: 1px solid var(--c-bordure-3);
  }
  /* Écriture simple : sans ligne d'équilibre, une seule rangée. */
  .equilibre.simple { padding-block: var(--e-3); }
  .equilibre.simple .etat-equilibre, .equilibre.simple .boutons { grid-row: 1; }
  .plateaux { grid-column: 1 / -1; min-width: 0; }
  .verdict-eq { display: inline-flex; font-size: var(--t-14); font-weight: 600; }
  .verdict-eq :global(svg) { width: 18px; height: 18px; flex: none; }
  .eq-ok, .eq-manque { display: inline-flex; align-items: center; gap: var(--e-2); text-align: left; }
  .eq-ok { color: var(--c-succes); }
  .eq-manque { color: var(--c-texte); }
  .eq-manque b { color: var(--c-credit-texte); }
  .eq-manque b.au-debit { color: var(--c-debit-texte); }
  .etat-equilibre { grid-row: 2; grid-column: 1; font-size: var(--t-13); color: var(--c-texte-2); min-width: 0; }
  .verdict { margin-bottom: 16px; scroll-margin-top: var(--e-3); }
  .verdict:empty { margin-bottom: 0; }
  .verdict .message b { font-weight: var(--graisse-fort); }
  .verdict .message p { margin-top: 2px; }
  .pourquoi-verdict { margin-top: 6px !important; }
  .verdict .solution { margin-left: 0; }
  .verdict .solution-detail { margin-top: 10px; color: var(--c-texte); border-radius: var(--r-1); }
  .ecritures-validees { margin-top: 16px; }
  .boutons { display: flex; align-items: center; gap: 8px 18px; flex: none; grid-row: 2; grid-column: 2; }
  .erreurs { margin: 0 14px 10px; }
  .aide-clavier { font-size: var(--t-12); color: var(--c-texte-2); padding: 0 18px 12px; }

  .journal { font-size: var(--t-13); table-layout: fixed; }
  .journal td { padding: 8px 8px; overflow: hidden; }
  .journal th { padding: 9px 8px; }
  .int { display: block; color: var(--c-texte-2); font-size: var(--t-12); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actions { text-align: right; white-space: nowrap; }
  /* Actions d'une écriture : petits boutons empilés, toujours visibles dans une colonne étroite. */
  .boutons-ecriture { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
  .action-ecr {
    font: inherit; font-size: var(--t-13); font-weight: 600; padding: 0 10px; min-height: 30px; border-radius: var(--r-pilule); cursor: pointer;
    background: var(--c-fond); color: var(--c-structure); border: 1px solid var(--c-bordure); text-align: center;
  }
  .action-ecr:hover { background: var(--c-survol); border-color: var(--c-structure); }
  .action-ecr.supprimer { color: var(--c-negatif); }
  .action-ecr.plus { min-width: 30px; border-color: transparent; color: var(--c-texte-2); font-size: var(--t-17); line-height: 1; }
  .action-ecr.plus[aria-expanded='true'] { background: var(--c-selection); color: var(--c-structure); }
  .action-ecr.large { flex: 1 1 100%; }
  @media (pointer: coarse) { .action-ecr { min-height: 44px; } .action-ecr.plus { min-width: 44px; } }
  /* Débit et crédit : un filet vertical sépare les deux colonnes, comme dans un livre comptable. */
  .journal .col-debit { border-left: 1px solid var(--c-bordure-2); }
  .journal .col-credit { border-left: 1px solid var(--c-bordure-2); border-right: 1px solid var(--c-bordure-2); }
  .journal th.col-debit { color: var(--c-debit-texte); box-shadow: inset 0 -3px 0 var(--c-debit); }
  .journal th.col-credit { color: var(--c-credit-texte); box-shadow: inset 0 -3px 0 var(--c-credit); }
  .etiq-mobile { display: none; }
  tr.modifiable { cursor: pointer; }
  .formative-fin { border-left: 4px solid var(--c-ok); }
  .formative-fin p { margin: 0; }
  .action-ecr.supprimer:hover { background: var(--c-erreur-fond); border-color: var(--c-negatif); }
  /* Écran étroit : le tableau défile plutôt que de couper les colonnes. */
  .defilement { overflow-x: auto; }
  .defilement .journal { min-width: 720px; }
  .j-date { width: 90px; }
  .j-piece { width: 52px; }
  .j-compte { width: 170px; }
  .j-montant { width: 96px; }
  .j-correction { width: 86px; }
  .j-actions { width: 112px; }
  /* Tablette et petit écran : colonnes resserrées pour laisser de la place au libellé. */
  @media (max-width: 1280px) {
    .j-date { width: 82px; }
    .j-piece { width: 44px; }
    .j-compte { width: 130px; }
    .j-montant { width: 84px; }
    .j-correction { width: 78px; }
    .j-actions { width: 100px; }
    .journal td, .journal th { padding-left: 6px; padding-right: 6px; }
  }
  tr.annulee td { color: var(--c-texte-2); }
  .barre { text-decoration: line-through; }
  .statut { font-size: var(--t-12); font-weight: 600; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: var(--r-pilule); }
  .statut:not(:empty)::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .statut.juste { color: var(--c-succes); background: var(--c-succes-fond); }
  .statut.juste-solution { color: var(--c-texte-2); background: var(--c-fond-2); border: 1px dashed var(--c-succes); white-space: normal; line-height: 1.25; }
  .statut.revoir { color: var(--c-erreur); background: var(--c-erreur-fond); }
  .statut.neutre { color: var(--c-texte-2); background: var(--c-fond-2); }
  tr.ligne-retour td { padding-top: 0; }
  .retour { padding: 7px 12px; background: var(--c-erreur-fond); border-left: 4px solid var(--c-erreur); font-size: var(--t-13); border-radius: var(--r-2); }
  .retour.neutre { background: var(--c-fond-2); border-left-color: var(--c-bordure); color: var(--c-texte-2); }
  .retour.pourquoi { margin-top: 6px; background: var(--c-fond); border-left-color: var(--c-structure); }
  .solution { margin-left: 8px; font-weight: bold; }
  .solution-masquee { margin: 6px 0 0; font-size: var(--t-13); color: var(--c-texte-2); }
  .solution-detail { margin-top: 6px; padding: 6px 10px; border-left: 4px solid var(--c-structure); background: var(--c-selection); font-size: var(--t-13); }
  .solution-detail table { margin-top: 4px; width: auto; }
  .raisonnement-titre { margin: 8px 0 2px; font-weight: 600; }
  .raisonnement { margin: 0; padding-left: 22px; }
  .solution-detail td { border: none; padding: 2px 14px 2px 0; background: none !important; }
  .mention { font-size: var(--t-12); color: var(--c-texte-2); font-style: italic; margin-left: 4px; }

  /* Numéros d'opérations en tuiles (maquette) : l'opération en cours en vert pétrole plein. */
  .no {
    font-weight: 600; color: var(--c-structure); font-family: var(--police-mono); font-variant-numeric: tabular-nums; font-size: var(--t-13);
    display: inline-grid; place-items: center; min-width: 30px; height: 26px; padding: 0 4px; border: 1.5px solid var(--c-bordure-tuile); border-radius: 8px; align-self: start;
  }
  .no:empty { border: 0; }

  .c-date { width: 120px; }
  #saisie-date { padding: 0 8px; }
  .c-piece { width: 56px; }
  .c-compte { width: 210px; }
  /* Code couleur des côtés : filet vert pétrole au débit, prune au crédit, sur le champ et son étiquette. */
  .saisie-debit :global(.champ) { border-left: 4px solid var(--c-debit); }
  .saisie-credit :global(.champ) { border-left: 4px solid var(--c-credit); }
  .c-montant { width: 118px; }

  /* Tablette en paysage et petits écrans : comptes et montant plus étroits pour laisser de la place au libellé. */
  @media (max-width: 1180px) {
    .c-date { width: 90px; }
    .c-piece { width: 44px; }
    .c-compte { width: 150px; }
    .c-montant { width: 92px; }
  }
  .aide-clavier summary { cursor: pointer; color: var(--c-structure); font-weight: 600; font-size: var(--t-13); margin-bottom: 4px; }
  .aide-clavier:not([open]) { padding-bottom: 2px; }
  /* Téléphone et tablette en portrait : la grille de saisie s'empile, chaque champ porte son étiquette ; les tableaux défilent. */
  @media (max-width: 820px) {
    .aide-composee, .aide-clavier { display: none; }
    .grille-saisie td.replie { display: none; }
    .grille-saisie thead { display: none; }
    .grille-saisie table, .grille-saisie tbody { display: block; }
    .grille-saisie tr { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 10px; padding: 12px 18px; border-bottom: 1px solid var(--c-bordure-3); }
    .grille-saisie td { display: block; padding: 0; border: 0; width: auto; }
    .grille-saisie td:empty { display: none; }
    .grille-saisie td[data-etiquette]::before { content: attr(data-etiquette); display: block; font-size: var(--t-12); font-weight: 600; color: var(--c-texte-2); margin-bottom: 4px; }
    .grille-saisie td.saisie-debit[data-etiquette]::before { color: var(--c-debit-texte); }
    .grille-saisie td.saisie-credit[data-etiquette]::before { color: var(--c-credit-texte); }
    .grille-saisie td.t-libelle, .grille-saisie td.t-compte { grid-column: 1 / -1; }
    .equilibre { grid-template-columns: minmax(0, 1fr); }
    .etat-equilibre { grid-column: 1; grid-row: 2; }
    .boutons { width: 100%; grid-column: 1; grid-row: 3; }
    .equilibre.simple .boutons { grid-row: 2; }
    .boutons .btn { flex: 1; }
  }
  /* Téléphone : chaque écriture validée devient une fiche, sans défilement horizontal. */
  @media (max-width: 700px) {
    /* « Valider » visible sans défiler (audit du 30.12.2026) : saisie resserrée, sans réduire les champs. */
    .tete-journal { margin-bottom: var(--e-2); }
    .saisie .operation-courante { padding-block: 8px; }
    .grille-saisie tr { gap: 6px 10px; padding: 8px 18px; }
    .ajout-ligne { padding: 6px 14px; }
    .equilibre { padding: 10px 18px; gap: 8px; }
    /* Opérations repliées en une ligne (« Opération 6 sur 15 » et le résumé) ; un toucher déplie les tuiles. */
    .ouvre-ops {
      display: flex; width: 100%; justify-content: space-between; align-items: center; gap: 10px; min-height: 44px; padding: 0;
      font: inherit; font-weight: 600; color: var(--c-encre); background: none; border: 0; cursor: pointer; text-align: left;
    }
    .ouvre-ops .ligne-courante { display: block; }
    .ouvre-ops .resume { display: block; font-weight: 500; }
    .ouvre-ops .chevron { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; transition: transform 0.15s; }
    .ouvre-ops[aria-expanded='true'] .chevron { transform: rotate(180deg); }
    .tete-ops { display: none; }
    .contenu-ops.ferme { display: none; }
    .tuiles { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .tuile { height: 44px; }
    .enonce-telephone { display: flex; width: 100%; margin-top: 12px; }
    .defilement { overflow-x: visible; }
    .defilement .journal { min-width: 0; display: block; font-size: var(--t-14); }
    .journal thead { display: none; }
    .journal tbody { display: block; }
    .journal tr { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; padding: 4px 16px; }
    .journal tr.premiere { border-top: 1px solid var(--c-bordure-2); padding-top: 12px; }
    .journal tbody tr:first-child { border-top: 0; }
    .journal tr:last-child { padding-bottom: 12px; }
    .journal td { display: block; padding: 0; border: 0; overflow: visible; background: none !important; }
    .journal td:empty, .journal td.vide-mobile { display: none; }
    .journal .col-debit, .journal .col-credit { border: 0; }
    .journal .t-date, .journal .t-piece { color: var(--c-texte-2); font-size: var(--t-13); }
    .journal .t-libelle { flex: 1 1 100%; font-weight: var(--graisse-moyen); }
    .journal .t-compte { flex: 1 1 60%; min-width: 0; }
    .journal .t-compte .int { display: inline; margin-left: 6px; }
    .journal .t-montant { margin-left: auto; }
    .journal .t-correction { flex: 0 0 auto; margin-top: 6px; }
    .journal .actions { flex: 1 1 auto; margin-top: 6px; }
    .journal .t-retour { flex: 1 1 100%; margin-bottom: 8px; }
    .etiq-mobile { display: inline; color: var(--c-texte-2); font-size: var(--t-13); margin-right: 4px; }
    .col-debit .etiq-mobile { color: var(--c-debit-texte); font-weight: 650; }
    .col-credit .etiq-mobile { color: var(--c-credit-texte); font-weight: 650; }
  }
</style>
