<script lang="ts">
  import { onDestroy } from 'svelte';
  import { enseignant } from '../enseignant.svelte';
  import { etat } from '../etat.svelte';
  import { plan } from '../../data/plan';
  import { pointsParDefaut } from '../../engine/notation';
  import {
    basculerCompte,
    comptesChoisis,
    controlerExercice,
    LIBELLES_NIVEAU,
    LIBELLES_CONTENU,
    TITRES_DIFFICULTE,
    filiereDe,
    difficulteDe,
    type Filiere,
    type Exercice,
    type LibellesT,
    type Mode,
  } from '../../engine/exercice';
  import type { FormeJuridique } from '../../engine/dossier';
  import type { ModeBouclement } from '../../engine/closing';
  import { comptesDuNiveau, NIVEAUX, type Niveau } from '../../engine/plan';
  import { lireDate } from '../../engine/dates';
  import type { Centimes } from '../../engine/money';
  import { dateHeure, dt, m, normaliser, TITRES_CLASSES } from '../format';
  import ChampCompte from '../composants/ChampCompte.svelte';
  import ImprimerExercice from '../composants/ImprimerExercice.svelte';
  import { codeExercice, estCodeEvaluation } from '../../engine/papier';
  import { cleJustifie, montantsHorsTexte, type MontantAVerifier } from '../../engine/import-enonce';
  import ChampMontant from '../composants/ChampMontant.svelte';
  import BoutonRetirer from '../composants/BoutonRetirer.svelte';
  import EditeurFacturation from '../composants/EditeurFacturation.svelte';
  import type { ModuleFacturation } from '../../engine/documents-vente';
  import { PIECE_BOUCLEMENT, POINTS_BOUCLEMENT_PAR_DEFAUT } from '../../engine/correction-bouclement';

  let { id }: { id: string } = $props();

  type LigneBilan = { cle: number; compte: string | null; montant: Centimes | null };
  type LigneOp = { cle: number; numero: string; date: string; texte: string; points: number };
  let n = 0;

  // Brouillon initialisé une seule fois : le parent recrée l'éditeur quand l'exercice change ({#key}).
  // svelte-ignore state_referenced_locally
  const source = enseignant.trouver(id)!;
  const versLignes = (r: Record<string, Centimes>): LigneBilan[] =>
    Object.entries(r).map(([compte, montant]) => ({ cle: ++n, compte, montant }));

  let titre = $state(source.titre);
  let niveau = $state<Niveau>(source.niveau);
  const SAUT = String.fromCharCode(10); // saut de ligne entre les sujets
  let filiere = $state<Filiere>(filiereDe(source));
  let difficulte = $state<number>(difficulteDe(source));
  let sujets = $state((source.sujets ?? []).join(SAUT));
  let raisonSociale = $state(source.raisonSociale);
  /** Code imprimé sur l'énoncé papier (facultatif ; sinon calculé d'après l'exercice). */
  let code = $state(source.code ?? '');
  let formeJuridique = $state<FormeJuridique>(source.formeJuridique);
  let debut = $state(dt(source.debut));
  let fin = $state(dt(source.fin));
  let introduction = $state(source.introduction);
  let situation = $state(source.situation ?? '');
  let mode = $state<Mode>(source.mode);
  let modificationDirecte = $state(source.parametres.modificationDirecte);
  let libellesT = $state<LibellesT>(source.parametres.libellesT);
  let modeBouclement = $state<ModeBouclement>(source.parametres.modeBouclement);
  let tvaMethode = $state<'net' | 'brut'>(source.parametres.tvaMethode ?? 'net');
  let ficheSalaire = $state(source.parametres.ficheSalaire ?? false);
  let calculatriceTva = $state(source.parametres.calculatriceTva ?? false);
  let ficheBilanOuverture = $state(source.parametres.ficheBilanOuverture ?? false);
  /** Journal (phase V4) : saisie rapide et modèles d'écritures permis (par défaut). */
  let saisieRapide = $state(source.parametres.saisieRapide !== false);
  let modeles = $state(source.parametres.modeles !== false);
  let ficheMargeBrute = $state(source.parametres.ficheMargeBrute ?? false);
  let formulaireTva = $state(source.parametres.formulaireTva ?? false);
  /** Module Facturation (étape 5, 30.11.2026) : copie modifiable. */
  let moduleFacturation = $state<ModuleFacturation | null>(source.parametres.facturation?.module ? structuredClone(source.parametres.facturation.module) : null);
  const ech0 = source.parametres.echellePrix;
  let echArticle = $state(ech0?.article ?? '');
  let echPab = $state<number | null>(ech0?.pab ?? null);
  let echRabais = $state(ech0 ? String(ech0.rabaisObtenu) : '');
  let echEscompte = $state(ech0 ? String(ech0.escompteObtenu) : '');
  let echFraisType = $state<'chf' | 'pc'>(ech0?.fraisAchat.type ?? 'chf');
  let echFraisChf = $state<number | null>(ech0?.fraisAchat.type === 'chf' ? ech0.fraisAchat.valeur : null);
  let echFraisPc = $state(ech0?.fraisAchat.type === 'pc' ? String(ech0.fraisAchat.valeur) : '');
  let echFg = $state(ech0 ? String(ech0.fraisGeneraux) : '');
  let echBn = $state(ech0 ? String(ech0.beneficeNet) : '');
  let echEscompteAcc = $state(ech0 ? String(ech0.escompteAccorde) : '');
  let echRabaisAcc = $state(ech0 ? String(ech0.rabaisAccorde) : '');
  /** Pourcentage saisi (virgule acceptée), borné entre 0 et 99. */
  const taux = (t: string) => Math.min(99, Math.max(0, Number(t.replace(',', '.').replace('%', '').trim()) || 0));
  const rep0 = source.parametres.repartition;
  let repBenefice = $state<number | null>(rep0?.benefice ?? null);
  let repReporte = $state<number | null>(rep0 ? Math.abs(rep0.reporte) : null);
  let repPerte = $state(rep0 ? rep0.reporte < 0 : false);
  let repCapital = $state<number | null>(rep0?.capital ?? null);
  let repResCapital = $state<number | null>(rep0?.reserveLegaleCapital ?? null);
  let repResBenefice = $state<number | null>(rep0?.reserveLegaleBenefice ?? null);
  let repTaux = $state(rep0 ? String(rep0.tauxDividende / 100) : '');
  let repTantiemes = $state<number | null>(rep0?.tantiemes ?? null);
  let repLibres = $state<number | null>(rep0?.reservesLibres ?? null);
  let repHolding = $state(rep0?.holding ?? false);
  const seuil0 = source.parametres.seuil;
  let seuilUnite = $state(seuil0?.unite ?? '');
  let seuilPrix = $state<number | null>(seuil0?.prixVente ?? null);
  let seuilCout = $state<number | null>(seuil0?.coutVariable ?? null);
  let seuilFixes = $state<number | null>(seuil0?.chargesFixes ?? null);
  let seuilQuantite = $state(seuil0 ? String(seuil0.quantite) : '');
  let actif = $state<LigneBilan[]>(versLignes(source.ouvertureActif));
  let passif = $state<LigneBilan[]>(versLignes(source.ouverturePassif));
  let operations = $state<LigneOp[]>(
    source.operations.map((o) => ({ cle: ++n, numero: o.numero, date: dt(o.date), texte: o.texte, points: source.bareme?.[o.numero] ?? pointsParDefaut(source.corrige?.find((c) => c.piece === o.numero)) })),
  );
  let pointsPartiels = $state(source.pointsPartiels ?? true);
  let corrigerBouclement = $state(source.parametres.corrigerBouclement ?? false);
  let bouclementAutomatique = $state(source.parametres.bouclementAutomatique ?? false);
  let pointsBouclement = $state<number>(source.bareme?.[PIECE_BOUCLEMENT] ?? POINTS_BOUCLEMENT_PAR_DEFAUT);
  const totalPoints = $derived(operations.reduce((s, o) => s + (Number(o.points) || 0), 0));
  let message = $state('');

  let comptesAjoutes = $state<string[]>([...source.parametres.comptesAjoutes]);
  let comptesMasques = $state<string[]>([...source.parametres.comptesMasques]);
  let filtreComptes = $state('');
  const choisis = $derived(comptesChoisis(plan, niveau, { comptesAjoutes, comptesMasques }));
  const duNiveau = $derived(new Set(comptesDuNiveau(plan, niveau).map((c) => c.numero)));
  const groupesComptes = $derived.by(() => {
    const t = normaliser(filtreComptes.trim());
    const liste = t ? plan.filter((c) => normaliser(c.intitule).includes(t) || c.numero.startsWith(t)) : plan;
    const g: { classe: number; comptes: typeof plan }[] = [];
    for (const c of liste) {
      const dernier = g.at(-1);
      if (dernier && dernier.classe === c.classe) dernier.comptes.push(c);
      else g.push({ classe: c.classe, comptes: [c] });
    }
    return g;
  });

  function basculer(numero: string, coche: boolean) {
    const r = basculerCompte(plan, niveau, { comptesAjoutes, comptesMasques }, numero, coche);
    comptesAjoutes = r.comptesAjoutes;
    comptesMasques = r.comptesMasques;
  }

  function retablirNiveau() {
    comptesAjoutes = [];
    comptesMasques = [];
  }

  const comptesBilan = $derived(
    plan.filter((c) => choisis.has(c.numero) && (c.type === 'actif' || c.type === 'passif')),
  );
  const totalActif = $derived(actif.reduce((s, l) => s + (l.montant ?? 0), 0));
  const totalPassif = $derived(passif.reduce((s, l) => s + (l.montant ?? 0), 0));

  function versRecord(lignes: LigneBilan[]): Record<string, Centimes> {
    const r: Record<string, Centimes> = {};
    for (const l of lignes) if (l.compte && l.montant) r[l.compte] = (r[l.compte] ?? 0) + l.montant;
    return r;
  }

  function construire(): Exercice {
    const actuel = enseignant.trouver(id)!;
    const iso = (t: string) => lireDate(t) ?? '';
    return {
      ...actuel,
      titre: titre.trim(),
      niveau,
      filiere,
      difficulte: Math.max(1, Math.floor(Number(difficulte) || 1)),
      sujets: sujets.split(SAUT).map((c) => c.trim()).filter(Boolean),
      raisonSociale: raisonSociale.trim(),
      // Code réservé (EVAL-…) : l'ancien code est gardé, l'enregistrement par le bouton est refusé.
      code: estCodeEvaluation(code) ? actuel.code : code.trim() || undefined,
      formeJuridique,
      debut: iso(debut),
      fin: iso(fin),
      introduction: introduction.trim(),
      situation: situation.trim(),
      mode,
      operations: operations.map((o) => ({ numero: o.numero.trim(), date: lireDate(o.date, Number(fin.slice(-4))) ?? '', texte: o.texte.trim() })),
      bareme: {
        ...Object.fromEntries(operations.map((o) => [o.numero.trim(), Math.max(0, Number(o.points) || 0)])),
        [PIECE_BOUCLEMENT]: Math.max(0, Number(pointsBouclement) || 0),
      },
      pointsPartiels,
      ouvertureActif: versRecord(actif),
      ouverturePassif: versRecord(passif),
      parametres: {
        ...actuel.parametres,
        ...basculerCompte(plan, niveau, { comptesAjoutes, comptesMasques }, '', false),
        modificationDirecte: mode === 'entrainement' && modificationDirecte,
        libellesT,
        modeBouclement,
        corrigerBouclement: modeBouclement === 'compteDeResultat' && !bouclementAutomatique && corrigerBouclement,
        bouclementAutomatique: modeBouclement === 'compteDeResultat' && bouclementAutomatique,
        tvaMethode,
        ficheSalaire,
        calculatriceTva,
        ficheBilanOuverture,
        saisieRapide: saisieRapide ? undefined : false,
        modeles: modeles ? undefined : false,
        ficheMargeBrute,
        formulaireTva,
        facturation: moduleFacturation
          ? { ...(actuel.parametres.facturation ?? { factures: [], paiements: [] }), module: $state.snapshot(moduleFacturation) as ModuleFacturation }
          : actuel.parametres.facturation?.factures.length || actuel.parametres.facturation?.paiements.length || actuel.parametres.facturation?.controle
            ? { ...actuel.parametres.facturation, module: undefined }
            : undefined,
        echellePrix:
          echPab !== null && echPab > 0
            ? {
                article: echArticle.trim(),
                pab: echPab,
                rabaisObtenu: taux(echRabais),
                escompteObtenu: taux(echEscompte),
                fraisAchat: echFraisType === 'chf' ? { type: 'chf' as const, valeur: echFraisChf ?? 0 } : { type: 'pc' as const, valeur: taux(echFraisPc) },
                fraisGeneraux: Math.max(0, Number(echFg.replace(',', '.')) || 0),
                beneficeNet: Math.max(0, Number(echBn.replace(',', '.')) || 0),
                escompteAccorde: taux(echEscompteAcc),
                rabaisAccorde: taux(echRabaisAcc),
              }
            : undefined,
        repartition:
          niveau === 'MP' && formeJuridique !== 'raison individuelle' && repBenefice !== null && repCapital !== null
            ? {
                benefice: repBenefice,
                reporte: (repPerte ? -1 : 1) * (repReporte ?? 0),
                capital: repCapital,
                reserveLegaleCapital: repResCapital ?? 0,
                reserveLegaleBenefice: repResBenefice ?? 0,
                holding: repHolding,
                tauxDividende: Math.round((Number(repTaux.replace(',', '.')) || 0) * 100),
                tantiemes: repTantiemes ?? 0,
                reservesLibres: repLibres ?? 0,
              }
            : undefined,
        seuil:
          niveau === 'MP' && seuilUnite.trim() && seuilPrix !== null && seuilCout !== null && seuilFixes !== null
            ? {
                unite: seuilUnite.trim(),
                prixVente: seuilPrix,
                coutVariable: seuilCout,
                chargesFixes: seuilFixes,
                quantite: Math.max(0, Math.round(Number(seuilQuantite) || 0)),
              }
            : undefined,
      },
    };
  }

  const controle = $derived(controlerExercice(construire(), plan));
  /** Exercice tel qu'il est à l'écran, pour l'impression de l'énoncé et du corrigé. */
  const aImprimer = $derived(construire());
  /** Exercice importé d'un document : montants du corrigé absents du texte de leur opération (garde-fou de l'import). */
  const importe = $derived(enseignant.trouver(id)?.importe);
  const aVerifier = $derived(importe ? montantsHorsTexte(aImprimer.operations, aImprimer.corrige ?? [], importe.justifies ?? []) : []);
  function justifier(mv: MontantAVerifier) {
    const actuel = enseignant.trouver(id);
    if (!actuel?.importe) return;
    enseignant.enregistrer({ ...actuel, importe: { ...actuel.importe, justifies: [...(actuel.importe.justifies ?? []), cleJustifie(mv)] } });
  }

  function enregistrer(): boolean {
    if (estCodeEvaluation(code)) {
      message = 'Le code ne peut pas commencer par EVAL : choisissez-en un autre, ou laissez le champ vide.';
      return false;
    }
    enseignant.enregistrer(construire());
    message = 'Exercice enregistré dans ce navigateur.';
    return true;
  }

  function fermer() {
    if (!enregistrer()) return;
    enseignant.edition = null;
  }

  /**
   * Enregistrement sans message quand l'éditeur disparaît (guide, nom du site, fermeture de l'espace) ou que l'onglet
   * se ferme : aucune modification n'est perdue faute d'avoir cliqué sur « Enregistrer ».
   */
  function sauverEnSilence() {
    if (!enseignant.trouver(id)) return;
    enseignant.enregistrer(construire());
    enseignant.sauver();
  }
  onDestroy(sauverEnSilence);
  $effect(() => {
    window.addEventListener('pagehide', sauverEnSilence);
    return () => window.removeEventListener('pagehide', sauverEnSilence);
  });

  function ajouterOperation() {
    const dernier = operations.at(-1);
    const suivant = String((Number(dernier?.numero) || operations.length) + 1);
    operations.push({ cle: ++n, numero: suivant, date: dernier?.date ?? debut, texte: '', points: 1 });
  }

  function saisirCorrige(piece?: string) {
    const ex = construire();
    enseignant.enregistrer(ex);
    // Le journal a besoin de dates valides et d'un bilan d'ouverture équilibré ; le reste peut attendre.
    const bloquant = controlerExercice(ex, plan).erreurs.some(
      (e) => e.startsWith("Bilan d'ouverture") || e.startsWith("Le bilan d'ouverture") || e.includes("dates d'exercice") || e.startsWith('La fin'),
    );
    if (bloquant) {
      message = "Corrigez d'abord les dates et le bilan d'ouverture : le corrigé se saisit dans le journal de l'exercice.";
      return;
    }
    etat.ouvrirCorrige(ex);
    if (piece) etat.pieceCiblee = piece;
    enseignant.ouvert = false;
  }

  /** Vue élève de l'exercice ; « Fermer l'aperçu » ramène à l'éditeur. */
  function apercu() {
    if (!enregistrer()) return;
    etat.ouvrirApercu(construire());
    enseignant.ouvert = false;
  }
  function distribuer() {
    if (!enregistrer()) return;
    enseignant.onglet = 'exercices';
    enseignant.distribuer = id;
    enseignant.edition = null;
    window.scrollTo(0, 0);
  }

  // ---- Parties de la page et réglages repliés (maquette enseignant-editeur-lecon.html, validée le 24.12.2026) ----
  const PARTIES = [['e-info', 'Informations'], ['e-bilan', "Bilan d'ouverture"], ['e-ops', 'Opérations et corrigé'], ['e-plus', 'Réglages']] as const;
  function allerPartie(cible: string) {
    const e = document.getElementById(cible);
    e?.scrollIntoView({ block: 'start' });
    e?.focus({ preventScroll: true });
  }
  const ouverts = $state({ classement: false, comptes: false });
  const listeSujets = $derived(sujets.split(SAUT).filter((x) => x.trim()));
  /** Valeurs en vigueur, écrites à côté du titre de chaque bloc replié. */
  const resumes = $derived({
    classement: [`Niveau ${difficulte}`, listeSujets.length ? `${listeSujets.length} sujet${listeSujets.length > 1 ? 's' : ''}` : 'aucun sujet', code.trim() ? `code ${code.trim()}` : ''].filter(Boolean).join(' · '),
    journal: [saisieRapide ? 'saisie rapide permise' : 'saisie guidée imposée', modeles ? 'modèles permis' : 'sans modèles', libellesT === 'San/Spb' ? 'SÀN / SPB' : 'SI / SF', niveau === 'CFC1' ? '' : `TVA au ${tvaMethode}`].filter(Boolean).join(' · '),
    bouclement: modeBouclement !== 'compteDeResultat' ? 'à la réouverture' : bouclementAutomatique ? 'automatique, non noté' : corrigerBouclement ? 'par le compte 9000, noté' : 'par le compte 9000, non noté',
    fiches:
      [
        ficheBilanOuverture && "bilan d'ouverture",
        ficheMargeBrute && 'marge brute',
        niveau !== 'CFC1' && ficheSalaire && 'décompte de salaire',
        niveau !== 'CFC1' && formulaireTva && 'décompte TVA',
        echPab && 'échelle des prix',
        niveau === 'MP' && formeJuridique !== 'raison individuelle' && repBenefice !== null && 'répartition du bénéfice',
        niveau === 'MP' && seuilUnite.trim() && 'seuil de rentabilité',
      ]
        .filter(Boolean)
        .join(' · ') || 'aucune',
    comptes: `${choisis.size} comptes${comptesAjoutes.length || comptesMasques.length ? ', liste modifiée' : ' du niveau'}`,
  });
  // Un bloc replié qui contient une erreur s'ouvre de lui-même.
  $effect(() => {
    if (estCodeEvaluation(code)) ouverts.classement = true;
  });
  $effect(() => {
    if (controle.erreurs.some((e) => e.includes("n'est pas disponible"))) ouverts.comptes = true;
  });

  /** Corrigé enregistré, en clair, par numéro d'opération. */
  const intitules = new Map(plan.map((c) => [c.numero, c.intitule]));
  const corriges = $derived(
    new Map(
      (enseignant.trouver(id)?.corrige ?? []).map((c) => [
        c.piece,
        c.lignes.map((l) => [l.debit ? `Débit ${intitules.get(l.debit) ?? l.debit}` : '', l.credit ? `Crédit ${intitules.get(l.credit) ?? l.credit}` : '', m(l.montant)].filter(Boolean).join(' · ')),
      ]),
    ),
  );
  const sansCorrige = $derived(operations.filter((o) => !corrigeSaisi.has(o.numero.trim())).length);

  const corrigeSaisi = $derived(new Set((enseignant.trouver(id)?.corrige ?? []).map((c) => c.piece)));
  /** Variante d'évaluation : opérations à réécrire, et celles dont le texte n'a pas encore changé (assistant, 26.11.2026). */
  const aReecrire = source.aReecrire ?? [];
  const nonReecrites = $derived(
    aReecrire.filter((r) => operations.find((o) => o.numero.trim() === r.numero)?.texte.trim() === r.texte.trim()).map((r) => r.numero),
  );
</script>

<div class="titre">
  <h1>{titre || 'Nouvel exercice'}</h1>
  <div class="boutons">
    <button class="btn" onclick={fermer}>Fermer</button>
    <button class="btn btn-principal" onclick={enregistrer}>Enregistrer</button>
  </div>
</div>
{#if message}<p class="info" role="status">{message}</p>{/if}
{#if importe}
  <section class="carte importe" aria-label="Exercice importé">
    <div class="corps-carte">
      <p class="message information">
        Exercice importé de « {importe.fichier} » le {dateHeure(importe.le)} · {aImprimer.operations.length} opération{aImprimer.operations.length > 1 ? 's' : ''}.
        {(aImprimer.corrige?.length ?? 0) === 0 ? 'Il reste à saisir le corrigé dans le journal, puis à vérifier le contrôle de l’exercice.' : ''}
      </p>
      {#if aVerifier.length}
        <h2>Montants à vérifier</h2>
        <p class="discret petit">Ces montants du corrigé ne figurent pas dans le texte de leur opération : un montant mal lu ou mal recopié ? S'il est juste (repris d'une autre opération, calculé), marquez-le « Justifié ».</p>
        <ul class="a-verifier">
          {#each aVerifier as mv (cleJustifie(mv))}
            <li>
              <span><b>Opération <span class="num">{mv.piece}</span></b> · <span class="num">{m(mv.centimes)}</span> · « {aImprimer.operations.find((o) => o.numero === mv.piece)?.texte} »</span>
              <button class="btn btn-petit" onclick={() => justifier(mv)}>Justifié</button>
            </li>
          {/each}
        </ul>
      {:else if (aImprimer.corrige?.length ?? 0) > 0}
        <p class="ok">Montants du corrigé : chacun figure dans le texte de son opération (ou a été justifié).</p>
      {/if}
    </div>
  </section>
{/if}

{#if aReecrire.length}
  <section class="carte reecrire" aria-label="Opérations à réécrire">
    <div class="corps-carte">
      <h2>Variante : réécrivez {aReecrire.length} opération{aReecrire.length > 1 ? 's' : ''} avant de l'exporter</h2>
      <p>
        Cette variante reprend les opérations de l'exercice public, montants multipliés : un élève qui le connaît retrouve
        le corrigé. Changez le texte des opérations ci-dessous (autre bien, autre moyen de paiement, autre fournisseur…),
        puis saisissez leur nouveau corrigé dans le journal. Ces opérations ne sont citées par aucune autre : les liens de
        l'exercice restent justes.
      </p>
      <ul>
        {#each aReecrire as r}
          <li>
            Opération {r.numero} : {nonReecrites.includes(r.numero) ? 'à réécrire' : 'réécrite, pensez à saisir son nouveau corrigé'}
          </li>
        {/each}
      </ul>
    </div>
  </section>
{/if}

<nav class="parties" aria-label="Parties de l'exercice">
  {#each PARTIES as [cible, nom] (cible)}<a class="btn btn-petit" href={`#${cible}`} onclick={(e) => { e.preventDefault(); allerPartie(cible); }}>{nom}</a>{/each}
</nav>

<section class="carte" id="e-info" tabindex="-1">
  <h2>Informations générales</h2>
  <div class="corps-carte grille">
    <div class="large">
      <label class="bloc" for="ex-titre">Titre de l'exercice</label>
      <input id="ex-titre" class="champ" bind:value={titre} placeholder="Ex. Cycles du Léman, premier trimestre" />
    </div>
    <div>
      <label class="bloc" for="ex-niveau">Comptes et fonctions</label>
      <select id="ex-niveau" class="champ" bind:value={niveau}>
        {#each NIVEAUX as nv}<option value={nv}>{LIBELLES_CONTENU[nv]}</option>{/each}
      </select>
    </div>
    <div>
      <label class="bloc" for="ex-mode">Mode</label>
      <select id="ex-mode" class="champ" bind:value={mode}>
        <option value="entrainement">Entraînement (retour immédiat)</option>
        <option value="formative">Évaluation formative (correction montrée à l'élève quand il termine)</option>
        <option value="evaluation">Évaluation (aucun retour)</option>
      </select>
    </div>
    <div class="large">
      <label class="bloc" for="ex-rs">Raison sociale</label>
      <input id="ex-rs" class="champ" bind:value={raisonSociale} />
    </div>
    <div>
      <label class="bloc" for="ex-forme">Forme juridique</label>
      <select id="ex-forme" class="champ" bind:value={formeJuridique}>
        <option value="raison individuelle">Raison individuelle</option>
        {#if niveau === 'MP'}
          <option value="Sàrl">Sàrl</option>
          <option value="SA">SA</option>
        {/if}
      </select>
      {#if niveau !== 'MP'}<span class="discret petit">Sàrl et SA : niveau MP.</span>{/if}
    </div>
    <div class="dates">
      <div>
        <label class="bloc" for="ex-debut">Début</label>
        <input id="ex-debut" class="champ num" bind:value={debut} placeholder="JJ.MM.AAAA" />
      </div>
      <div>
        <label class="bloc" for="ex-fin">Fin</label>
        <input id="ex-fin" class="champ num" bind:value={fin} placeholder="JJ.MM.AAAA" />
      </div>
    </div>
    <div class="tout">
      <label class="bloc" for="ex-situation">Situation de départ (affichée à l'élève dans « Votre situation »)</label>
      <textarea
        id="ex-situation"
        class="champ"
        rows="5"
        bind:value={situation}
        placeholder="Qui est l'élève dans l'entreprise, que vend-elle, avec qui travaille-t-il, qu'attend-on de lui ?"
      ></textarea>
      <span class="discret petit">Une ligne vide sépare deux paragraphes.</span>
    </div>
  </div>
</section>

<section class="carte" id="e-bilan" tabindex="-1">
  <h2>Bilan d'ouverture</h2>
  <div class="corps-carte deux">
    {#each [{ titre: 'Actif', lignes: actif, total: totalActif, cote: 'actif' }, { titre: 'Passif', lignes: passif, total: totalPassif, cote: 'passif' }] as col}
      <div>
        <h3>{col.titre}</h3>
        <table class="bilan">
          <tbody>
            {#each col.lignes as l, i (l.cle)}
              <tr>
                <td><ChampCompte id={`ouv-${l.cle}`} libelle={`Compte ${col.titre}, ligne ${i + 1}`} comptes={comptesBilan} bind:valeur={l.compte} /></td>
                <td style="width:140px"><ChampMontant id={`ouvm-${l.cle}`} libelle={`Montant, ligne ${i + 1}`} bind:valeur={l.montant} /></td>
                <td class="cellule-retirer">
                  <BoutonRetirer libelle={`Retirer la ligne ${i + 1}`} direct={!l.compte && !l.montant} onretirer={() => col.lignes.splice(i, 1)} />
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
        <div class="pied-bilan">
          <button class="btn-lien" onclick={() => col.lignes.push({ cle: ++n, compte: null, montant: null })}>Ajouter un compte</button>
          <span>Total <b class="num">{m(col.total)}</b></span>
        </div>
      </div>
    {/each}
  </div>
  {#if totalActif !== totalPassif}
    <p class="alerte ecart-bilan">Le bilan n'est pas équilibré : écart de <span class="num">{m(Math.abs(totalActif - totalPassif))}</span>.</p>
  {/if}
</section>

<section class="carte" id="e-ops" tabindex="-1">
  <h2>Opérations et corrigé</h2>
  <div class="corps-carte">
    <p class="discret petit aide-ops">Le corrigé de chaque opération s'affiche sous son texte. Il se saisit dans le journal, comme le ferait un élève.</p>
    {#if operations.length === 0}<p class="vide">Aucune opération. Ajoutez la première.</p>{/if}
    <table class="ops">
      {#if operations.length}
        <thead>
          <tr>
            <th style="width:70px">N°</th>
            <th style="width:132px">Date</th>
            <th>Texte de l'opération</th>
            <th style="width:80px">Points</th>
            <th style="width:30px"><span class="sr-only">Retirer</span></th>
          </tr>
        </thead>
      {/if}
      <tbody>
        {#each operations as o, i (o.cle)}
          <tr>
            <td><input class="champ num" aria-label="Numéro" bind:value={o.numero} /></td>
            <td><input class="champ num" aria-label="Date" bind:value={o.date} /></td>
            <td><textarea class="champ" aria-label="Texte" rows="2" bind:value={o.texte}></textarea>
              <div class="corrige-op">
                {#each corriges.get(o.numero.trim()) ?? [] as l}<span>{l}</span>{:else}<span class="manque">Corrigé à saisir</span>{/each}
                <button class="btn-lien" onclick={() => saisirCorrige(o.numero.trim())}>{corrigeSaisi.has(o.numero.trim()) ? 'Revoir dans le journal' : 'Saisir'}<span class="sr-only"> : corrigé de l'opération {o.numero}</span></button>
              </div></td>
            <td><input class="champ num points" type="number" min="0" step="0.5" aria-label="Points" bind:value={o.points} /></td>
            <td class="cellule-retirer"><BoutonRetirer libelle={`Retirer l'opération ${o.numero}`} direct={!o.texte.trim()} onretirer={() => operations.splice(i, 1)} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
    <div class="pied-ops">
      <button class="btn" onclick={ajouterOperation}>Ajouter une opération</button>
      <button class="btn" onclick={() => saisirCorrige()}>Saisir le corrigé dans le journal</button>
      <label class="case"><input type="checkbox" bind:checked={pointsPartiels} /> Points partiels pour les écritures multiples</label>
      <span>Total du barème : <b class="num">{totalPoints + (modeBouclement === 'compteDeResultat' && !bouclementAutomatique && corrigerBouclement ? Number(pointsBouclement) || 0 : 0)}</b> points</span>
    </div>
  </div>
</section>

<div id="e-plus" class="reglages" tabindex="-1">
  <h2>Réglages facultatifs</h2>
  <details class="carte" bind:open={ouverts.classement}>
    <summary>Classement et présentation <span class="discret">{resumes.classement}</span></summary>
    <div class="corps-carte grille">
    <div>
      <label class="bloc" for="ex-filiere">Formation</label>
      <select id="ex-filiere" class="champ" bind:value={filiere}>
        <option value="CFC">CFC</option>
        <option value="MP">Maturité professionnelle</option>
      </select>
    </div>
    <div>
      <label class="bloc" for="ex-difficulte">Niveau de difficulté</label>
      <select id="ex-difficulte" class="champ" bind:value={difficulte}>
        {#each [1, 2, 3, 4, 5] as n}
          <option value={n}>Niveau {n}{TITRES_DIFFICULTE[filiere][n] ? ` · ${TITRES_DIFFICULTE[filiere][n]}` : ''}</option>
        {/each}
      </select>
    </div>
    <div>
      <label class="bloc" for="ex-code">Code pour l'énoncé papier</label>
      <input id="ex-code" class="champ" bind:value={code} placeholder={codeExercice({ id, raisonSociale, code: undefined })} aria-describedby="aide-ex-code" />
      <p id="aide-ex-code" class="discret petit aide-code">Facultatif : sinon le code proposé. EVAL- est ajouté à l'impression d'un énoncé d'évaluation.</p>
      {#if estCodeEvaluation(code)}<p class="message erreur petit" role="alert">Un code ne peut pas commencer par EVAL : ce préfixe est réservé aux énoncés d'évaluation.</p>{/if}
    </div>
    <div class="large">
      <label class="bloc" for="ex-sujets">Sujets traités (un par ligne, affichés aux élèves)</label>
      <textarea id="ex-sujets" class="champ" rows="2" bind:value={sujets} placeholder="TVA"></textarea>
    </div>
    <div class="tout">
      <label class="bloc" for="ex-intro">Introduction de l'énoncé</label>
      <textarea id="ex-intro" class="champ" rows="3" bind:value={introduction}></textarea>
    </div>
    </div>
  </details>
  <details class="carte">
    <summary>Journal et comptes en T <span class="discret">{resumes.journal}</span></summary>
    <div class="corps-carte grille">
    <label class="case large"><input type="checkbox" bind:checked={saisieRapide} /> Journal : saisie rapide permise (sinon saisie guidée imposée)</label>
    <label class="case large"><input type="checkbox" bind:checked={modeles} /> Journal : modèles d'écritures permis</label>
    <div>
      <label class="bloc" for="ex-t">Comptes en T</label>
      <select id="ex-t" class="champ" bind:value={libellesT}>
        <option value="San/Spb">SÀN / SPB (manuel CREME)</option>
        <option value="SI/SF">SI / SF</option>
      </select>
    </div>
    {#if niveau !== 'CFC1'}
      <div>
        <label class="bloc" for="ex-tva">Comptabilisation de la TVA</label>
        <select id="ex-tva" class="champ" bind:value={tvaMethode}>
          <option value="net">Au net</option>
          <option value="brut">Au brut</option>
        </select>
      </div>
      <label class="case large"><input type="checkbox" bind:checked={calculatriceTva} /> Calculatrice de TVA (aide au calcul)</label>
    {/if}
    </div>
  </details>
  <details class="carte">
    <summary>Bouclement <span class="discret">{resumes.bouclement}</span></summary>
    <div class="corps-carte grille">
    <div>
      <label class="bloc" for="ex-b">Bouclement</label>
      <select id="ex-b" class="champ" bind:value={modeBouclement}>
        <option value="compteDeResultat">Écritures par le compte 9000</option>
        <option value="aLaReouverture">Intégration à la réouverture</option>
      </select>
    </div>
    {#if modeBouclement === 'compteDeResultat'}
      <label class="case">
        <input type="checkbox" bind:checked={bouclementAutomatique} /> Bouclement automatique (le logiciel passe les écritures ; non noté)
      </label>
    {/if}
    {#if modeBouclement === 'compteDeResultat' && !bouclementAutomatique}
      <label class="case">
        <input type="checkbox" bind:checked={corrigerBouclement} /> Corriger et noter les écritures de bouclement
      </label>
      {#if corrigerBouclement}
        <label class="case">
          Points du bouclement
          <input class="champ num points-b" type="number" min="0" step="0.5" bind:value={pointsBouclement} />
        </label>
      {/if}
    {/if}
    </div>
  </details>
  <details class="carte">
    <summary>Fiches de l'élève <span class="discret">{resumes.fiches}</span></summary>
    <div class="corps-carte grille">
    <label class="case"><input type="checkbox" bind:checked={ficheBilanOuverture} /> Fiche « Bilan d'ouverture »</label>
    <label class="case"><input type="checkbox" bind:checked={ficheMargeBrute} /> Fiche « Marge brute »</label>
    {#if niveau !== 'CFC1'}
      <label class="case"><input type="checkbox" bind:checked={ficheSalaire} /> Fiche « Décompte de salaire »</label>
      <label class="case large"><input type="checkbox" bind:checked={formulaireTva} /> Formulaire officiel de décompte TVA</label>
    {/if}
    </div>
<div class="fiche">
  <h3>Échelle des prix (fiche de l'élève, facultative)</h3>
  <div class="corps-carte grille">
    <div><label class="bloc" for="ech-a">Article (« une machine à café »)</label><input id="ech-a" class="champ" bind:value={echArticle} /></div>
    <div><label class="bloc" for="ech-pab">Prix d'achat brut (PAB)</label><ChampMontant id="ech-pab" libelle="Prix d'achat brut" bind:valeur={echPab} /></div>
    <div><label class="bloc" for="ech-r">Rabais obtenu, % du PAB</label><input id="ech-r" class="champ montant num" inputmode="decimal" bind:value={echRabais} /></div>
    <div><label class="bloc" for="ech-e">Escompte obtenu, % du PAC</label><input id="ech-e" class="champ montant num" inputmode="decimal" bind:value={echEscompte} /></div>
    <div>
      <label class="bloc" for="ech-ft">Frais d'achat</label>
      <select id="ech-ft" class="champ" bind:value={echFraisType}>
        <option value="chf">Montant en CHF</option>
        <option value="pc">En % du PAN</option>
      </select>
    </div>
    {#if echFraisType === 'chf'}
      <div><label class="bloc" for="ech-fc">Frais d'achat, CHF</label><ChampMontant id="ech-fc" libelle="Frais d'achat" bind:valeur={echFraisChf} /></div>
    {:else}
      <div><label class="bloc" for="ech-fp">Frais d'achat, % du PAN</label><input id="ech-fp" class="champ montant num" inputmode="decimal" bind:value={echFraisPc} /></div>
    {/if}
    <div><label class="bloc" for="ech-fg">Frais généraux, % du PRA</label><input id="ech-fg" class="champ montant num" inputmode="decimal" bind:value={echFg} /></div>
    <div><label class="bloc" for="ech-bn">Bénéfice net, % du PR</label><input id="ech-bn" class="champ montant num" inputmode="decimal" bind:value={echBn} /></div>
    <div><label class="bloc" for="ech-ea">Escompte accordé, % du PVC</label><input id="ech-ea" class="champ montant num" inputmode="decimal" bind:value={echEscompteAcc} /></div>
    <div><label class="bloc" for="ech-ra">Rabais accordé, % du PVB</label><input id="ech-ra" class="champ montant num" inputmode="decimal" bind:value={echRabaisAcc} /></div>
  </div>
  <p class="petit discret aide-seuil">Laissez le prix d'achat brut vide pour ne pas proposer la fiche aux élèves. Un taux vide vaut 0 %.</p>
</div>

{#if niveau === 'MP' && formeJuridique !== 'raison individuelle'}
  <div class="fiche">
    <h3>Répartition du bénéfice (fiche de l'élève)</h3>
    <div class="corps-carte grille">
      <div><label class="bloc" for="rep-b">Bénéfice de l'exercice</label><ChampMontant id="rep-b" libelle="Bénéfice de l'exercice" bind:valeur={repBenefice} /></div>
      <div>
        <label class="bloc" for="rep-r">Report de l'exercice précédent</label>
        <ChampMontant id="rep-r" libelle="Report" bind:valeur={repReporte} />
        <label class="case petit"><input type="checkbox" bind:checked={repPerte} /> Il s'agit d'une perte reportée</label>
      </div>
      <div><label class="bloc" for="rep-c">Capital inscrit au RC</label><ChampMontant id="rep-c" libelle="Capital" bind:valeur={repCapital} /></div>
      <div><label class="bloc" for="rep-t">Dividende (% du capital)</label><input id="rep-t" class="champ montant num" bind:value={repTaux} inputmode="decimal" /></div>
      <div><label class="bloc" for="rep-rc">Réserve légale issue du capital</label><ChampMontant id="rep-rc" libelle="Réserve légale issue du capital" bind:valeur={repResCapital} /></div>
      <div><label class="bloc" for="rep-rb">Réserve légale issue du bénéfice</label><ChampMontant id="rep-rb" libelle="Réserve légale issue du bénéfice" bind:valeur={repResBenefice} /></div>
      <div><label class="bloc" for="rep-ta">Tantièmes</label><ChampMontant id="rep-ta" libelle="Tantièmes" bind:valeur={repTantiemes} /></div>
      <div><label class="bloc" for="rep-l">Réserves libres</label><ChampMontant id="rep-l" libelle="Réserves libres" bind:valeur={repLibres} /></div>
      <label class="case large"><input type="checkbox" bind:checked={repHolding} /> Société holding (plafond de 20 %)</label>
    </div>
  </div>
{/if}

{#if niveau === 'MP'}
  <div class="fiche">
    <h3>Seuil de rentabilité (fiche de l'élève, facultative)</h3>
    <div class="corps-carte grille">
      <div><label class="bloc" for="seuil-u">Unité vendue (au singulier)</label><input id="seuil-u" class="champ" bind:value={seuilUnite} placeholder="vélo" /></div>
      <div><label class="bloc" for="seuil-p">Prix de vente par unité</label><ChampMontant id="seuil-p" libelle="Prix de vente par unité" bind:valeur={seuilPrix} /></div>
      <div><label class="bloc" for="seuil-c">Coût variable par unité</label><ChampMontant id="seuil-c" libelle="Coût variable par unité" bind:valeur={seuilCout} /></div>
      <div><label class="bloc" for="seuil-f">Charges fixes de la période</label><ChampMontant id="seuil-f" libelle="Charges fixes" bind:valeur={seuilFixes} /></div>
      <div><label class="bloc" for="seuil-q">Quantité vendue prévue</label><input id="seuil-q" class="champ montant num" inputmode="numeric" bind:value={seuilQuantite} /></div>
    </div>
    <p class="petit discret aide-seuil">Laissez l'unité vide pour ne pas proposer la fiche aux élèves.</p>
  </div>
{/if}

  </details>
  <details class="carte" bind:open={ouverts.comptes}>
    <summary>Comptes de l'exercice <span class="discret">{resumes.comptes}</span></summary>
  <div class="corps-carte">
    <p class="petit discret">
      Cochés par défaut : les comptes du niveau {LIBELLES_NIVEAU[niveau]}. Cochez un compte pour l'ajouter, décochez-le
      pour le retirer de la liste proposée aux élèves. {choisis.size} comptes choisis.
    </p>
    <div class="outils-comptes">
      <label class="sr-only" for="ex-filtre-comptes">Rechercher un compte</label>
      <input id="ex-filtre-comptes" class="champ" type="search" placeholder="Rechercher par nom ou numéro…" bind:value={filtreComptes} />
      {#if comptesAjoutes.length || comptesMasques.length}
        <button class="btn-lien" onclick={retablirNiveau}>Revenir aux comptes du niveau</button>
      {/if}
    </div>
    {#if groupesComptes.length === 0}<p class="vide">Aucun compte ne correspond à « {filtreComptes} ».</p>{/if}
    <div class="classes">
      {#each groupesComptes as g (g.classe)}
        <fieldset>
          <legend>{TITRES_CLASSES[g.classe] ?? `Classe ${g.classe}`}</legend>
          {#each g.comptes as c (c.numero)}
            <label class="compte" class:hors={!duNiveau.has(c.numero)}>
              <input type="checkbox" checked={choisis.has(c.numero)} onchange={(e) => basculer(c.numero, e.currentTarget.checked)} />
              <span>{c.intitule}</span> <span class="numero">{c.numero}</span>
            </label>
          {/each}
        </fieldset>
      {/each}
    </div>
    <p class="petit discret">En italique : comptes hors du niveau (ajout facultatif).</p>
  </div>
  </details>
  <EditeurFacturation bind:module={moduleFacturation} {raisonSociale} debut={lireDate(debut) ?? source.debut} />
</div>

<section class="carte">
  <h2>Imprimer l'énoncé et le corrigé</h2>
  <div class="corps-carte">
    <ImprimerExercice ex={aImprimer} />
    <p class="discret petit aide-code">
      Énoncé papier : l'élève tape le code dans « Exercices › J'ai reçu un exercice › Une feuille avec un code ». Sa copie se corrige
      dans l'onglet « Copies », comme une copie faite dans le logiciel.
    </p>
  </div>
</section>

{#if controle.erreurs.length || controle.avertissements.length}
  <section class="carte controle">
    <h2>Contrôle de l'exercice</h2>
    <div class="corps-carte">
      {#if controle.erreurs.length}
        <div class="alerte"><b>À corriger avant de distribuer l'exercice :</b><ul>{#each controle.erreurs as e}<li>{e}</li>{/each}</ul></div>
      {/if}
      {#if controle.avertissements.length}
        <div class="info" style="margin-top:8px"><ul>{#each controle.avertissements as a}<li>{a}</li>{/each}</ul></div>
      {/if}
    </div>
  </section>
{:else}
  <p class="ok">L'exercice est complet et peut être distribué.</p>
{/if}

<div class="barre-bas">
  <span class="discret petit">{sansCorrige ? `${sansCorrige} corrigé${sansCorrige > 1 ? 's' : ''} à saisir` : operations.length ? 'Corrigé complet' : 'Aucune opération'}{controle.erreurs.length ? ` · ${controle.erreurs.length} point${controle.erreurs.length > 1 ? 's' : ''} à corriger` : ''} · enregistré aussi quand vous quittez l'éditeur</span>
  <div class="boutons">
    <button class="btn" onclick={apercu}>Aperçu</button>
    <button class="btn btn-principal" onclick={distribuer}>Distribuer</button>
  </div>
</div>

<style>
  .parties { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .parties a { text-decoration: none; }
  [id^='e-'] { scroll-margin-top: 12px; }
  [id^='e-']:focus { outline: none; }
  .reglages { display: grid; gap: 10px; margin-bottom: 16px; }
  .reglages > h2 { margin: 8px 0 0; }
  .reglages > :global(section) { margin: 0; }
  details.carte { margin: 0; }
  details.carte > summary { cursor: pointer; padding: 14px 18px; font-weight: 600; }
  details.carte > summary .discret { font-weight: 400; font-size: var(--t-13); margin-left: 8px; }
  details.carte[open] > summary { border-bottom: 1px solid var(--c-bordure-3); }
  .fiche { border-top: 1px solid var(--c-bordure-3); }
  .fiche h3 { padding: 12px 18px 0; font-size: var(--t-15); margin: 0; }
  .fiche > .grille { padding: 10px 18px; }
  .fiche > p { padding: 0 18px 14px; margin: 0; }
  .aide-ops { margin: 0 0 8px; }
  .corrige-op { display: flex; flex-wrap: wrap; gap: 0 14px; align-items: baseline; font-size: var(--t-13); color: var(--c-texte-2); padding: 2px 2px 8px; }
  .corrige-op .manque { color: var(--c-avert); }
  .barre-bas { position: sticky; bottom: 0; z-index: 5; display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: space-between; padding: 10px 18px; background: var(--c-fond); border: 1.5px solid var(--c-bordure-2); border-radius: var(--r-5) var(--r-5) 0 0; }
  .importe h2 { margin: var(--e-3) 0 var(--e-1); }
  .a-verifier { list-style: none; margin: 0; padding: 0; }
  .a-verifier li { display: flex; justify-content: space-between; align-items: center; gap: var(--e-3); padding: var(--e-2) 0; border-bottom: 1px solid var(--c-bordure-3); }
  .petit { font-size: var(--t-13); }
  .aide-seuil { padding: 0 14px 12px; margin: 0; }
  .aide-code { margin: 4px 0 0; }
  .boutons { display: flex; gap: 8px; }
  section { margin-bottom: 16px; }
  .grille { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 14px; align-items: start; }
  .large { grid-column: span 2; }
  .tout { grid-column: 1 / -1; }
  .dates { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; grid-column: span 2; }
  .case { align-self: center; }
  textarea.champ { resize: vertical; font: inherit; }
  .petit { font-size: var(--t-12); }
  .deux { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
  h3 { font-size: var(--t-13); color: var(--c-structure); margin: 0 0 6px; }
  .bilan td, .ops td { border: none; padding: 3px 4px; }
  .pied-bilan { display: flex; justify-content: space-between; padding: 6px 4px; border-top: 1px solid var(--c-texte); margin-top: 4px; }
  .cellule-retirer { width: 30px; text-align: right; white-space: nowrap; }
  .pied-ops { display: flex; gap: 18px; align-items: center; margin-top: 10px; flex-wrap: wrap; }
  .points { text-align: right; }
  .points-b { width: 80px; text-align: right; margin-left: 8px; }
  .ecart-bilan { margin: 0 14px 14px; }
  .info { margin: 0 0 14px; }
  .info ul, .alerte ul { margin: 4px 0 0; padding-left: 18px; }
  .outils-comptes { display: flex; gap: 14px; align-items: center; margin: 8px 0 10px; }
  .outils-comptes input { max-width: 320px; }
  .classes { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; max-height: 420px; overflow-y: auto; }
  fieldset { border: 1px solid var(--c-bordure-2); padding: 6px 10px 8px; margin: 0; }
  legend { font-size: var(--t-12); font-weight: bold; color: var(--c-structure); padding: 0 4px; }
  .compte { display: flex; gap: 6px; align-items: baseline; padding: 2px 0; cursor: pointer; }
  .compte.hors span:first-of-type { font-style: italic; color: var(--c-texte-2); }
  .numero { font-size: var(--t-12); color: var(--c-texte-2); font-variant-numeric: tabular-nums; }
  @media (max-width: 700px) {
    .grille { grid-template-columns: minmax(0, 1fr) !important; }
    .large, .dates { grid-column: 1 / -1; }
    /* Bilan : le nom du compte sur sa ligne, le montant dessous. */
    .bilan tbody tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
    .bilan tbody td:first-child { grid-column: 1 / -1; }
    .ops thead { display: none; }
    .ops tr { display: grid; grid-template-columns: 50px minmax(0, 1fr) 58px auto; gap: 0 4px; padding: 6px 0; border-bottom: 1px solid var(--c-bordure-3); }
    .ops td:nth-child(3) { grid-column: 1 / -1; order: 5; }
  }
  @media (max-width: 1100px) { .grille { grid-template-columns: 1fr 1fr; } .deux { grid-template-columns: 1fr; } }
  .reecrire { border-left: 4px solid var(--c-avert-trait); }
  .reecrire h2 { margin: 0 0 6px; font-size: var(--t-15); }
</style>
