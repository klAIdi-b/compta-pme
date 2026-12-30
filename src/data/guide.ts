// Guide d'utilisation du logiciel, pour les élèves et pour l'enseignant.

export type BlocGuide =
  | { type: 'p'; texte: string }
  | { type: 'etapes'; items: string[] }
  | { type: 'liste'; items: string[] }
  | { type: 'retenir'; texte: string };

export interface SectionGuide {
  id: string;
  titre: string;
  blocs: BlocGuide[];
}

export interface PartieGuide {
  id: 'eleve' | 'enseignant';
  titre: string;
  intro: string;
  sections: SectionGuide[];
}

export const GUIDE: PartieGuide[] = [
  {
    id: 'eleve',
    titre: 'Pour les élèves',
    intro:
      "« Débit ou Crédit ? » est un logiciel de comptabilité en partie double. Vous y tenez la comptabilité d'une entreprise " +
      'fictive : vous passez les écritures au journal, puis vous consultez les comptes et les états financiers.',
    sections: [
      {
        id: 'demarrer',
        titre: 'Démarrer un exercice',
        blocs: [
          {
            type: 'etapes',
            items: [
              'En haut de la page : « Exercices », pour tenir la comptabilité d’entreprises, « Cours », pour apprendre les ' +
                'notions (Apprendre, Théorie), et « Évaluation ». À droite, « Mes dossiers » garde ce que vous avez commencé. ' +
                'La page d’accueil propose un exercice pour commencer, ou celui que vous avez laissé, puis la liste de votre année.',
              "Dans « Exercices », choisissez votre année (1ère CFC, 2ème CFC, option Finances ou maturité professionnelle), " +
                "puis cliquez sur l'exercice. Les exercices qui dépassent le programme de l'année (manuel CREME) sont regroupés sous « Pour aller plus loin ». " +
                "La recherche trouve un exercice par sujet (« TVA », « salaires »…), dans toutes les années. Un fichier reçu de votre enseignant " +
                "s'ouvre avec « J'ai reçu un exercice ». La liste est rangée en blocs : cliquez sur un bloc pour l'ouvrir.",
              "Le bloc « Comme en entreprise » de la liste montre la comptabilité telle qu'on la fait au bureau : on part des pièces (relevé " +
                "de la banque, factures, inventaires), on les comptabilise, puis on contrôle que tout concorde (par exemple le compte " +
                "Banque avec le solde du relevé). Dans « la boîte de pièces », une fiche « Tri des pièces » vient d'abord : pour " +
                "chaque pièce, décidez si elle se comptabilise ou pourquoi elle s'écarte (doublon, dépense privée, déjà " +
                "comptabilisée, offre) ; le journal s'ouvre quand le tri est juste. Dans « les factures à contrôler », la fiche " +
                "« Contrôle des factures » vient d'abord : comparez chaque facture avec la commande, le bulletin de livraison ou " +
                "l'offre joints, et dites si elle est conforme ou quel écart vous trouvez ; vous comptabilisez ensuite les " +
                "factures telles que reçues, puis les notes de crédit obtenues après les réclamations. Dans « contrôler les comptes avant de boucler », " +
                "l'année est déjà comptabilisée : comparez chaque document de contrôle au 31.12 (comptage de caisse, relevé, listes) " +
                "avec le solde du compte, comptabilisez ce qui manque sous le numéro du contrôle, puis bouclez. En 2ème CFC, " +
                "« les travaux de clôture » partent de documents (inventaire du stock, acte de défaut de biens, liste des clients, " +
                "assurance, facture de janvier, tableau des amortissements). Ces exercices n'apparaissent que dans ce bloc ; l'enseignant les distribue et les imprime comme les autres.",
              'Une fenêtre s’ouvre : cliquez sur « Commencer ». Pour vous entraîner, le nom est facultatif : il est demandé une seule fois, au plus tard quand vous exportez votre copie. En évaluation, indiquez votre prénom, votre nom et votre classe. ' +
                '« Votre mission » présente l’entreprise et ce qui vous est demandé.',
              'Cliquez sur « Commencer la saisie » pour ouvrir le journal. Si l’exercice commence par la fiche « Bilan d’ouverture », le bouton ouvre d’abord cette fiche, qui mène ensuite au journal.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Votre travail est enregistré automatiquement dans ce navigateur, sur cet ordinateur. Rien n’est envoyé sur internet.',
          },
          {
            type: 'p',
            texte:
              "Quand vous revenez sur le site, l'accueil affiche « À reprendre » avec votre avancement. Tous les " +
              "exercices commencés dans ce navigateur sont dans « Mes dossiers », en haut à droite : pour chacun, son origine " +
              "(exercice du logiciel, dossier de pièces, fichier de l'enseignant), son avancement et la date de votre dernière " +
              "activité ; « Ouvrir » le reprend là où vous l'aviez laissé. Pendant un exercice, « Mes dossiers » en haut de " +
              "l'écran ramène à cette liste.",
          },
          {
            type: 'retenir',
            texte:
              "Ordinateur partagé : si un autre élève indique son nom, le logiciel prévient que le travail enregistré sera " +
              "effacé. Exportez toujours votre copie avant de laisser l'ordinateur à quelqu'un d'autre.",
          },
        ],
      },
      {
        id: 'papier',
        titre: 'Énoncé sur papier',
        blocs: [
          {
            type: 'p',
            texte:
              "Votre enseignant vous a donné l'énoncé sur une feuille ? Vous tenez quand même la comptabilité dans le logiciel, " +
              'puis vous rendez votre copie comme d’habitude.',
          },
          {
            type: 'etapes',
            items: [
              '« Exercices », « J’ai reçu un exercice », « Une feuille avec un code ».',
              "Tapez le code imprimé en haut de la feuille (majuscules et tirets sans importance). Si le logiciel le reconnaît, " +
                "l'entreprise se remplit seule, et parfois aussi le bilan d'ouverture. Sans code, recopiez le nom de " +
                "l'entreprise, sa forme juridique, votre année et les dates de l'exercice. Un code qui commence par EVAL- " +
                'est celui d’une évaluation : vos sorties de la page sont notées et la théorie, Apprendre et vos autres ' +
                'dossiers restent fermés jusqu’à la fin.',
              "« Bilan d'ouverture » : recopiez chaque compte de la feuille, choisi par son nom, et son montant. L'actif doit " +
                'être égal au passif.',
              'Journal : passez chaque opération de la feuille avec son numéro comme numéro de pièce. Le logiciel propose le ' +
                'numéro suivant et vous prévient si un numéro est déjà utilisé.',
              'Il n’y a pas de correction pendant la saisie : votre enseignant corrige votre copie. Terminez par la balance, ' +
                'les états, le bouclement, puis « Exporter ma copie ».',
            ],
          },
        ],
      },
      {
        id: 'apprendre',
        titre: 'Apprendre pas à pas',
        blocs: [
          {
            type: 'p',
            texte:
              "Avant les exercices complets, « Apprendre » (espace « Cours », depuis la page d'accueil ou la barre latérale) reprend les notions " +
              'une à une, dans l’ordre du cours : écritures de la 1ère CFC, écritures composées de la 2ème CFC (amortissements, ' +
              'transitoires, créances) et ses calculs (budget et décompte, factures et paiements), de l’option Finances (TVA, salaires) et de la maturité (société anonyme, titres), calculs de l’option ' +
              'Finances (livres auxiliaires, déclaration de salaire, marge contributive, répartition des coûts) et de la ' +
              'maturité (intérêts, compte courant, devises, calcul des prix à rebours, cession, perte de capital, titres et ' +
              'immeubles, point mort, flux de trésorerie, comptabilité analytique, normes).',
          },
          {
            type: 'etapes',
            items: [
              'Lisez l’objectif, la leçon et le résumé ; « Ouvrir le chapitre dans la Théorie » montre le chapitre du cours dans un nouvel onglet, sans quitter le module.',
              'Suivez l’exemple travaillé : quels comptes, de quel type, augmente ou diminue, donc débit ou crédit.',
              'Faites la série de 10 questions courtes : classer un compte, passer une écriture, retrouver l’opération, trouver ' +
                'l’écriture fausse, calculer un solde. Chaque réponse est corrigée tout de suite, avec une explication.',
              'Avec 8 réponses justes sur 10, la notion est maîtrisée. Sinon, recommencez : questions et montants changent.',
              'Après une série réussie d’écritures composées, « Continuer au palier 2 » retire les côtés (vous choisissez débit ou ' +
                'crédit), puis le palier 3, pour les notions qui ont un calcul, retire aussi les montants. Ces paliers sont facultatifs : ' +
                'la notion est déjà maîtrisée.',
              'Une notion maîtrisée vous est redemandée quelques jours plus tard (« Révision du jour »). « Envoyer ma ' +
                'progression à l’enseignant » télécharge un fichier à rendre dans le devoir Google Classroom.',
            ],
          },
        ],
      },
      {
        id: 'ecran',
        titre: "Se repérer à l'écran",
        blocs: [
          {
            type: 'liste',
            items: [
              "En haut : l'entreprise, la formation et le niveau, le mode (entraînement ou évaluation) et votre avancement.",
              'À gauche, « Votre mission », puis les étapes de l’exercice dans l’ordre du cours (journal, balance, compte de ' +
                'résultat, bilan, bouclement et fiches demandées), cochées une fois faites. « Consulter » contient les comptes en T, ' +
                'la théorie et les outils de l’exercice (TVA, salaire, facturation, budget). « Plus » déplie le reste : grand livre, ' +
                'clôture de l’exercice, vos dossiers, le cours et l’apparence. En bas de chaque écran, « Étape suivante » indique la suite.',
              'Sur téléphone ou petite tablette, ce menu s’ouvre avec le bouton à trois traits en haut à gauche. Sur ' +
                'ordinateur, « Replier le menu » le réduit à ses icônes (le nom de chaque rubrique s’affiche au survol) ; ' +
                'le logiciel s’en souvient. Sur un écran de 1440 à 1599 pixels, il est replié d’emblée.',
              'Au centre : une seule tâche à la fois.',
              'Dans le journal, les opérations sont des tuiles numérotées au-dessus de la saisie : leur forme et un mot ' +
                'indiquent si elles sont à faire, en cours, justes, justes avec la solution ou à revoir (en évaluation, ' +
                'seulement à faire ou saisie). Un clic sur une tuile ouvre l’opération ; « Énoncé complet » affiche le texte ' +
                'de toutes les opérations. Sur téléphone, les tuiles sont repliées sous « Opération N sur M ».',
              'Le bilan en direct se place à droite de la saisie sur un grand écran, sinon il est replié sous la saisie, ' +
                'avec les totaux de l’actif et du passif.',
            ],
          },
        ],
      },
      {
        id: 'theorie',
        titre: 'Consulter la théorie',
        blocs: [
          {
            type: 'p',
            texte:
              'La théorie est le cours de référence : on y revient pour revoir une règle, chercher un exemple ou préparer une ' +
              'évaluation. Elle s’ouvre par l’espace « Cours », rubrique « Théorie », ou par la rubrique « Théorie » pendant un exercice.',
          },
          {
            type: 'liste',
            items: [
              'Dans la Théorie ouverte sans exercice, choisissez votre année : 1ère CFC, 2ème CFC et option Finances, ou Maturité professionnelle. Chaque année reprend les chapitres des précédentes ; le sommaire les range par parcours, et une étiquette signale ce qui est au programme de l’année suivante ou va plus loin que le programme.',
              'Chaque chapitre annonce ses objectifs, définit les termes à connaître, puis explique la règle avec des exemples résolus pas à pas.',
              '« Erreurs fréquentes » montre les pièges habituels et comment les éviter.',
              '« Vérifiez vos connaissances » : cherchez la réponse, puis cliquez sur la question pour l’afficher. Rien n’est noté ni enregistré.',
              '« Pour s’exercer » ouvre le module d’Apprendre pas à pas ou un exercice sur le même sujet. En fin de chapitre, ' +
                '« D’autres exercices sur ce chapitre » propose ceux qui en ont le plus d’opérations : un clic le choisit dans la liste des exercices.',
            ],
          },
        ],
      },
      {
        id: 'saisir',
        titre: 'Saisir une écriture',
        blocs: [
          {
            type: 'etapes',
            items: [
              "Cliquez sur la tuile d'une opération (ou sur son texte dans « Énoncé complet ») : la date et le numéro de pièce se remplissent. Le numéro de pièce est " +
                "toujours le numéro de l'opération.",
              'Écrivez un libellé court (par exemple « Achat de marchandises à crédit »). En entraînement, il est facultatif : laissé vide, il devient « Opération 1 ». En évaluation, il est obligatoire.',
              'Choisissez le compte au débit, puis le compte au crédit, puis tapez le montant.',
              "Appuyez sur Entrée : si l'écriture est équilibrée, elle est validée. Si « Valider l'écriture » reste gris, la raison est écrite à côté (par exemple un montant manquant).",
            ],
          },
          {
            type: 'p',
            texte:
              'En entraînement, une écriture à revoir reste dans la grille : corrigez-la, puis cliquez sur « Enregistrer la modification ». ' +
              '« Passer à la suivante » la laisse pour plus tard ; sa tuile reste marquée « à revoir ». Seules les écritures justes ' +
              'comptent dans l’avancement (« 3 / 15 pièces »).',
          },
          {
            type: 'p',
            texte:
              'Touches utiles : Tab pour passer au champ suivant, Entrée pour passer à la ligne suivante ou valider, Échap pour ' +
              'retirer une ligne. Les montants s’écrivent librement : 1250, 1250.50 ou 1’250,50.',
          },
        ],
      },
      {
        id: 'saisie-rapide',
        titre: 'Saisie rapide et outils du journal',
        blocs: [
          {
            type: 'liste',
            items: [
              '« Saisie guidée » ou « Saisie rapide », en tête du journal. En saisie rapide, le journal est au-dessus et la ' +
                'grille dessous, comme dans un logiciel comptable : Entrée valide l’écriture, son verdict s’affiche sur sa ' +
                'ligne, et la grille propose la pièce suivante. Dans une écriture composée, la ligne suivante propose la ' +
                'différence qui manque. Votre choix est mémorisé ; sur téléphone, la saisie guidée est toujours utilisée.',
              'Rechercher : au-dessus des écritures validées, tapez un libellé, un compte (nom ou numéro), un montant ou une ' +
                'pièce ; filtrez par compte et par période. Le nombre d’écritures trouvées et leur total s’affichent.',
              '« ⋯ » à côté d’une écriture : « Dupliquer » la remet dans la grille avec la pièce suivante ; « Historique » ' +
                'montre quand elle a été créée, modifiée (et ce qui a changé), extournée ou supprimée. L’historique voyage ' +
                'avec votre copie ; il ne compte pas dans la note.',
              'Modèles : « Enregistrer comme modèle » garde une écriture qui revient (avec ou sans son montant) ; « Insérer ' +
                'un modèle » (ou Ctrl + M) la remet dans la grille ; sur téléphone, touchez d’abord « Modèles ». Ce sont vos modèles : le logiciel n’en propose aucun.',
              'Ctrl + K (Cmd + K sur Mac), la loupe en haut de l’écran, ou « Rechercher » dans le menu sur téléphone : allez à une rubrique, au grand livre d’un compte, ' +
                'à une pièce, ou exportez votre copie, en tapant quelques lettres.',
            ],
          },
        ],
      },
      {
        id: 'annees',
        titre: 'Clôturer et passer à l’année suivante',
        blocs: [
          {
            type: 'etapes',
            items: [
              '« Clôture de l’exercice » (groupe « Clôture ») vérifie votre dossier : opérations de l’énoncé saisies, ' +
                'écritures à revoir, pièces hors énoncé, balance, bouclement passé, copie exportée. Chaque ligne mène à ' +
                'l’écran concerné.',
              '« Clôturer et ouvrir l’exercice suivant » (une fois le bouclement passé) : l’année clôturée reste ' +
                'consultable mais ne se modifie plus ; son bilan de clôture devient le bilan d’ouverture de l’année suivante, ' +
                'présenté compte par compte. Tant que la nouvelle année est vide, « Annuler l’ouverture » revient en arrière.',
              'En haut de la barre latérale, « Exercice comptable » permet de consulter une année clôturée (en lecture ' +
                'seule) puis de revenir à l’année en cours.',
            ],
          },
          {
            type: 'retenir',
            texte:
              '« Exporter ma copie » rend toujours l’exercice de l’énoncé, même après l’ouverture de l’année suivante : ' +
              'votre enseignant peut le corriger. Les années suivantes sont jointes pour information.',
          },
        ],
      },
      {
        id: 'comptes',
        titre: 'Choisir un compte',
        blocs: [
          {
            type: 'p',
            texte:
              'Cliquez dans un champ compte : la liste de tous les comptes de l’exercice s’ouvre, classée par classe. Vous ' +
              'pouvez aussi taper une partie du nom (« banque », « dettes four ») : la liste se réduit. Choisissez avec la ' +
              'souris, au doigt, ou avec les flèches puis Tab ou Entrée. Si un seul compte correspond, Tab ou Entrée le choisit ; s’il y en a plusieurs, c’est à vous de choisir.',
          },
          {
            type: 'retenir',
            texte:
              'Le logiciel ne propose jamais la contrepartie : c’est à vous de décider quels comptes l’opération modifie.',
          },
        ],
      },
      {
        id: 'composee',
        titre: 'Écriture composée',
        blocs: [
          {
            type: 'p',
            texte:
              "Quand une opération touche plus de deux comptes, saisissez plusieurs lignes : sur chaque ligne, un compte au " +
              "débit ou au crédit avec son montant. Cliquez sur « Ajouter une ligne » sous la grille (ou appuyez sur Entrée à la fin d'une ligne). " +
              "Sous la grille, " +
              "l'écart entre débit et crédit s'affiche tant que l'écriture n'est pas équilibrée ; elle se valide dès que " +
              "l'écart est nul.",
          },
          {
            type: 'p',
            texte: 'Vous pouvez aussi décomposer l’opération en plusieurs écritures simples avec le même numéro de pièce.',
          },
        ],
      },
      {
        id: 'corriger',
        titre: 'Corriger une erreur',
        blocs: [
          {
            type: 'liste',
            items: [
              "Modifier : cliquez sur « Modifier », double-cliquez sur la ligne du journal, ou cliquez sur l'opération dans " +
                "l'énoncé. L'écriture revient dans la grille avec ce que vous aviez saisi ; corrigez-la, puis « Enregistrer la modification ».",
              'Supprimer : « Supprimer » retire l’écriture ; la grille propose aussitôt la même pièce pour la saisir à nouveau.',
              "Extourner : « Extourner » passe l'écriture inverse, avec le même numéro de pièce ; l'écriture fausse et son " +
                'extourne restent visibles dans le journal, comme en comptabilité.',
            ],
          },
        ],
      },
      {
        id: 'retour',
        titre: 'Le retour en mode entraînement',
        blocs: [
          {
            type: 'liste',
            items: [
              '« Juste » : l’opération est correctement comptabilisée.',
              '« Incomplète » : une partie de l’opération manque encore (par exemple une ligne d’une écriture composée).',
              "« À revoir » avec un indice : l'indice dit quel type d'erreur vous avez fait (débit et crédit inversés, " +
                'mauvais compte, montant erroné, TVA oubliée…), sans donner la réponse.',
              'Sous l’indice, le lien « Revoir la théorie » ouvre le chapitre du cours qui correspond à l’opération.',
              'Dès la première erreur, le bouton « Voir la solution » apparaît à côté de l’indice.',
            ],
          },
          {
            type: 'p',
            texte:
              'Quand vous avez choisi un mauvais compte pour une raison fréquente (un véhicule passé en charge, Dettes ' +
              'fournisseurs au lieu d’Autres dettes, un paiement repassé en charge…), « Pourquoi ? » explique ce qui a été ' +
              'confondu et propose le chapitre de théorie à revoir.',
          },
          {
            type: 'p',
            texte:
              "En haut à droite, la barre d'avancement indique combien de pièces vous avez saisies : en vert les justes, en " +
              "orange celles à revoir. Un clic ouvre le récapitulatif de toutes les pièces ; un clic sur une pièce l'ouvre " +
              "dans le journal. En évaluation, la barre indique seulement le nombre de pièces saisies.",
          },
          {
            type: 'p',
            texte:
              'En évaluation, aucun retour n’est affiché pendant le travail : votre enseignant corrige votre copie. En ' +
              'évaluation formative, aucun retour non plus pendant la saisie ; quand vous avez fini, « Terminer et voir la ' +
              'correction » (« Votre mission ») ferme la saisie et affiche ce qui est juste ou à revoir, les solutions et une ' +
              'note indicative. La page « Évaluation », en haut, ouvre le fichier de votre enseignant et montre vos évaluations. ' +
              'Pendant une évaluation, restez sur la page : chaque fois que vous la quittez (autre onglet, autre fenêtre, autre ' +
              'application), l’heure et la durée sont notées dans votre copie, un message vous le dit à votre retour et le ' +
              'compteur « Sorties » de l’en-tête les additionne. L’enregistrement de votre copie n’est pas compté. Ouvrez ' +
              'l’évaluation dans un seul onglet. La théorie, Apprendre et vos autres dossiers sont fermés jusqu’à la fin de l’évaluation. Évaluation notée : quand vous avez exporté votre copie et l’avez rendue, « Terminer l’évaluation » (proposé quand vous voulez quitter) ferme la saisie et rouvre le reste ; évaluation formative : « Terminer et voir la correction ». Vous pouvez travailler en plein écran (« Votre mission ») : le quitter, ' +
              'même avec la touche Échap, compte ensuite comme une sortie.',
          },
        ],
      },
      {
        id: 'consulter',
        titre: 'Consulter les comptes et les états',
        blocs: [
          {
            type: 'liste',
            items: [
              'Comptes : chaque compte en T, avec le solde à nouveau (SÀN) et le solde pour balance (SPB), un compte à la fois ou tous ensemble.',
              'Grand livre : le détail de chaque compte avec le solde après chaque écriture.',
              'Balance : contrôle que le total des débits égale le total des crédits.',
              "Bilan et compte de résultat : présentés en forme de compte ; le bilan d'ouverture est aussi consultable.",
            ],
          },
        ],
      },
      {
        id: 'fiches',
        titre: 'Les fiches de calcul et la clôture',
        blocs: [
          {
            type: 'liste',
            items: [
              'Décompte de salaire : calculez les retenues et le salaire net avant de passer l’écriture.',
              'TVA : le décompte TVA due moins impôt préalable, d’après vos comptes. Si l’enseignant l’active, remplissez aussi le ' +
                'formulaire officiel de décompte (chiffres 200 à 510) d’après vos écritures, avant de passer le décompte au journal.',
              'Répartition du bénéfice et Analyse (maturité) : calculez les montants et les ratios demandés.',
              "Bilan d'ouverture, Marge brute et Échelle des prix (si l'enseignant les propose) : classez les comptes dans " +
                'les masses du bilan, calculez la marge brute d’après vos comptes avant bouclement, ou le prix de vente d’un article ; ' +
                'en entraînement, chaque résultat est contrôlé.',
              'Résultat par degrés, Flux de trésorerie et Seuil de rentabilité (maturité) : calculez chaque degré ou chaque ' +
                'flux d’après vos comptes avant bouclement ; en entraînement, chaque résultat est contrôlé.',
              'Facturation (2ème CFC et maturité, si l’enseignant la propose) : établissez les factures d’après les bons de ' +
                'commande (rabais, TVA et escompte arrondis aux 5 centimes, échéance), remplissez les ordres de paiement des ' +
                'factures reçues (escompte seulement dans le délai) et contrôlez les paiements des clients sur le relevé bancaire. ' +
                'Comptabilisez ensuite chaque pièce au journal. En évaluation, ces documents rapportent des points.',
              'Module Facturation (bloc « Facturation » des exercices de 2ème CFC ; vos factures validées sont dans « Mes dossiers ») : « Documents de vente » pour établir une facture ' +
                'complète (client, articles, rabais, port, conditions, montants) avec son aperçu et son PDF à section de paiement QR ; ' +
                '« Débiteurs » pour rattacher les encaissements aux factures, indiquer la situation de chacune et établir les rappels ; ' +
                '« Créanciers » pour contrôler les factures des fournisseurs (commande, réception, note de crédit), préparer les ordres ' +
                'de paiement et lister les factures ouvertes. « Valider » ou « Vérifier » marque chaque champ « Juste » ou « À revoir » ' +
                'en entraînement. « Articles et stock » fait établir l’état du stock (stock final, valeur au prix d’achat, articles à ' +
                'recommander) ; « Pièces à traiter » fait trier le courrier du jour avant de le traiter. « Données de base » ' +
                'montre, comme un logiciel de gestion, la liste de prix des articles, les adresses des clients et les conditions ' +
                'de paiement, à imprimer en PDF ou à télécharger pour Excel (CSV). Chaque bon de commande, bulletin de livraison ' +
                'ou bulletin de retour se télécharge aussi en PDF, comme une pièce reçue. Les écritures se passent ' +
                'toujours au journal. Dans l’espace enseignant, l’éditeur d’exercice permet d’ajouter le module (vide ou d’après ' +
                'l’exemple) : entreprise, clients, articles, conditions et documents à établir ; le corrigé se calcule seul.',
              'Budget (2ème CFC et maturité, si l’enseignant le propose) : préparez le budget d’après la note de la direction, puis ' +
                'comparez-le avec les chiffres effectifs (donnés, ou soldes de vos comptes) : écart = effectif − budget, écart en % ' +
                '= écart ÷ budget × 100, appréciation (favorable, défavorable, conforme), cause principale et recommandation.',
              "Bouclement : depuis l'écran Bouclement, « Saisir les écritures de bouclement » ouvre le journal sur la pièce B1. " +
                "Chaque étape affiche sa consigne ; en entraînement, « Besoin d'aide ? » rappelle la règle, puis les comptes " +
                "concernés (sans les montants). Selon l'exercice, ces écritures sont corrigées comme les opérations.",
            ],
          },
          { type: 'p', texte: 'Ce que vous écrivez dans les fiches est enregistré avec votre travail.' },
          {
            type: 'p',
            texte:
              'Après le journal, le logiciel vous guide : dès la dernière opération juste (entraînement) ou saisie (évaluation), ' +
              'la balance s’ouvre, puis une barre en bas de l’écran donne la consigne de chaque étape et le bouton « Étape suivante » : ' +
              'balance, compte de résultat, bilan, bouclement, puis les fiches demandées. Un exercice qui ne touche que des comptes de ' +
              'bilan passe directement de la balance au bilan. À la fin, « Votre mission » affiche « Exercice terminé », avec ' +
              '« Exercice suivant » et « Exporter ma copie ».',
          },
        ],
      },
      {
        id: 'rendre',
        titre: 'Rendre son travail',
        blocs: [
          {
            type: 'etapes',
            items: [
              'Cliquez sur « Exporter ma copie » (en bas à gauche) : un fichier .compta-copie.json est enregistré dans vos téléchargements.',
              'Déposez ce fichier dans le devoir Google Classroom prévu par votre enseignant.',
              'Pour garder une trace imprimable, « Exporter en PDF » produit un document avec le journal, la balance et les états.',
            ],
          },
          {
            type: 'p',
            texte:
              'Sous le bouton « Exporter ma copie », une ligne indique où vous en êtes : copie jamais exportée, modifiée ' +
              'depuis le dernier export (exportez-la à nouveau avant de la rendre), ou exportée à telle date et heure.',
          },
          {
            type: 'p',
            texte:
              'Pour continuer sur un autre ordinateur : « Mes dossiers », puis « Reprendre ma copie… », ' +
              'puis choisissez votre fichier .compta-copie.json. Pour un exercice reçu par fichier, ouvrez d’abord ce ' +
              'fichier avec « J’ai reçu un exercice ». Votre progression d’« Apprendre pas à pas » se reprend de la même ' +
              'façon : « Envoyer ou reprendre ma progression », puis « Reprendre ma progression… ».',
          },
          {
            type: 'p',
            texte:
              'Lien ou code QR de votre enseignant : ouvrez le lien (ou scannez le code avec la caméra) ; l’exercice ' +
              's’ouvre directement, sans fichier. Indiquez votre nom, puis « Commencer » : l’exercice rejoint « Mes ' +
              'dossiers », vous n’avez plus besoin du lien pour le reprendre.',
          },
          {
            type: 'p',
            texte:
              'Copie corrigée : votre enseignant peut vous rendre un fichier .compta-retour.json. Ouvrez-le avec « J’ai reçu ' +
              'un exercice », « Un fichier » : « Votre mission » affiche la note, les points et le statut de chaque ' +
              'opération, avec ses commentaires.',
          },
          {
            type: 'retenir',
            texte:
              "Votre travail n'existe que dans le navigateur de cet ordinateur. Exportez votre copie avant de changer " +
              "d'ordinateur ou de vider l'historique du navigateur : vous pourrez la reprendre ailleurs.",
          },
        ],
      },
    ],
  },
  {
    id: 'enseignant',
    titre: "Pour l'enseignant",
    intro:
      "L'espace enseignant permet de créer des exercices, d'importer ceux de collègues, de distribuer des dossiers de " +
      "pièces comptables et de corriger les copies. Il est protégé par un code simple, sans prétention de sécurité. Tout " +
      "reste dans le navigateur de l'ordinateur utilisé : aucun compte, aucune inscription.",
    sections: [
      {
        id: 'demarrer-classe',
        titre: 'Démarrer en 10 minutes avec sa classe',
        blocs: [
          {
            type: 'etapes',
            items: [
              'Ouvrez l’espace enseignant et choisissez votre propre code (aucun compte, rien à installer).',
              'Entraînement : onglet « Exercices », « Parcourir » les exercices prêts, puis « Copier le lien pour les élèves ». Collez ' +
                'le lien sur la plateforme de la classe : les élèves arrivent directement sur l’exercice.',
              'Les élèves indiquent leur nom et leur classe, travaillent, puis cliquent sur « Exporter ma copie » et vous ' +
                'remettent le fichier.',
              'Évaluation : « Variante d’évaluation » crée dans vos exercices une copie dont tous les montants sont ' +
                'multipliés par un même nombre. L’éditeur vous indique trois opérations à réécrire (texte et nouveau corrigé) : ' +
                'elles ne sont citées par aucune autre, les liens de l’exercice restent justes. Faites passer l’épreuve en ' +
                'classe, puis exportez-la pour les élèves ; son corrigé reste chez vous.',
              'Correction : onglet « Copies », importez les fichiers reçus (notes, erreurs, CSV, PDF).',
              'Sauvegardez vos exercices et partagez la sauvegarde avec vos collègues.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Les exercices et dossiers fournis avec le logiciel ont des corrigés publics : utilisez-les pour l’entraînement ' +
              'et l’évaluation formative. Une variante seule ne suffit pas pour une note : l’élève qui connaît l’exercice ' +
              'public retrouve les comptes et divise les montants. Pour une évaluation notée, utilisez un exercice que vous ' +
              'avez créé, ou une variante dont vous avez modifié plusieurs opérations, en classe et sous surveillance.',
          },
        ],
      },
      {
        id: 'acces',
        titre: "Accéder à l'espace enseignant",
        blocs: [
          {
            type: 'etapes',
            items: [
              "Cliquez sur « Espace enseignant » (en haut à droite de la page d'accueil, ou en bas de la barre latérale).",
              'À la première visite dans un navigateur, choisissez vous-même un code d’au moins 4 caractères et confirmez-le. ' +
                'Il n’existe pas de code par défaut.',
              'Le code est ensuite demandé à chaque ouverture. Il se modifie dans « Plus », « Paramètres ».',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Le code et vos exercices sont enregistrés dans le navigateur de cet ordinateur seulement. Sur un autre ' +
              'ordinateur, vous créez un nouveau code et vous restaurez votre sauvegarde (voir « Sauvegarder et restaurer »).',
          },
        ],
      },
      {
        id: 'onglets',
        titre: 'Les rubriques',
        blocs: [
          {
            type: 'liste',
            items: [
              'Exercices : trois départs (« Parcourir » les exercices prêts, « Nouvel exercice », « Choisir un fichier »), puis vos ' +
                'exercices, chacun avec « Distribuer » (lien, code QR, fichier, papier), « Modifier », « Aperçu » et « Autres actions ».',
              'Exercices prêts (« Parcourir ») : tous les exercices et dossiers de pièces du logiciel, par année, avec une recherche. ' +
                'Pour chacun : distribuer, copier pour modifier, aperçu, variante d’évaluation ; pour un dossier de pièces, ses documents PDF et ZIP.',
              'Copies : correction automatique des copies rendues par les élèves, notes et statistiques de la classe.',
              'Ma classe : suivi d’une classe dans un fichier de classe (copies rendues, notes, notions d’Apprendre).',
              'Plus, Progression : tableau des notions d’Apprendre, d’après les fichiers de progression rendus par les élèves.',
              'Plus, Simulateur : préparer et animer une partie du simulateur d’entreprise (voir « Le simulateur d’entreprise »).',
              'Plus, Relecture : liste de tout le contenu (théorie, exercices, dossiers, niveaux des comptes) à commenter.',
              'Plus, Paramètres : changement du code d’accès.',
            ],
          },
        ],
      },
      {
        id: 'creer',
        titre: 'Créer son propre exercice',
        blocs: [
          {
            type: 'p',
            texte:
              "Le plus rapide est de partir d'un exemple proche de ce que vous voulez : cherchez-le dans les exercices " +
              "prêts (« Parcourir »), cliquez sur « Copier pour modifier », puis adaptez l'entreprise, le bilan et les opérations. Pour " +
              'partir de zéro, cliquez sur « Nouvel exercice ».',
          },
          {
            type: 'etapes',
            items: [
              'Informations générales : titre, raison sociale, forme juridique, dates de l’exercice, mode (entraînement ou ' +
                'évaluation) et situation de départ présentée à l’élève.',
              '« Comptes et fonctions » (1ère CFC, 2ème CFC, maturité) fixe les comptes et les fonctions disponibles (TVA, fiches…). ' +
                'Dans « Réglages facultatifs », « Comptes de l’exercice », cochez ou décochez ensuite les comptes proposés aux élèves.',
              "Bilan d'ouverture : choisissez les comptes et tapez les montants ; l'équilibre actif = passif est contrôlé.",
              "Opérations et corrigé : pour chacune, un numéro, une date, le texte et les points en évaluation. Le numéro " +
                "de l'opération est le numéro de pièce que l'élève inscrit dans le journal. Le corrigé enregistré s'affiche sous le texte.",
              'Réglages facultatifs, repliés, avec le réglage en vigueur à côté de chaque titre : niveau de difficulté, sujets, introduction, ' +
                'code d’énoncé papier, SÀN / SPB (par défaut) ou SI / SF dans les comptes en T, bouclement par le compte 9000 ou intégration à la ' +
                'réouverture, correction des écritures de bouclement, TVA au net ou au brut, fiche « Décompte de salaire », ' +
                'calculatrice de TVA, répartition du bénéfice (sociétés), saisie rapide et modèles d’écritures permis ' +
                '(décochez pour imposer la saisie guidée ou masquer les modèles, par exemple en 1ère CFC ou pour une évaluation).',
              '« Saisir » sous une opération, ou « Saisir le corrigé dans le journal » : passez les écritures exactement comme un élève, puis enregistrez le ' +
                'corrigé. Votre éventuel travail d’élève est mis de côté puis restauré.',
              'Vérifiez le cadre « Contrôle de l’exercice » en bas de page : il liste ce qui manque. Quand il indique ' +
                '« L’exercice est complet et peut être distribué », l’exercice est prêt.',
              "« Aperçu » (dans la liste de vos exercices, dans les exercices prêts et en bas de l'éditeur) ouvre " +
                "l'exercice exactement comme vos élèves le verront, avec le retour en entraînement. « Fermer l'aperçu » vous " +
                "ramène dans l'espace enseignant ; ce que vous avez saisi pendant l'aperçu n'est conservé nulle part.",
            ],
          },
          {
            type: 'liste',
            items: [
              'Écritures composées : le corrigé peut contenir plusieurs lignes ; l’élève peut aussi décomposer l’opération en ' +
                'plusieurs écritures simples avec le même numéro de pièce, c’est accepté.',
              'La date n’est pas contrôlée ; les montants le sont à 5 centimes près.',
              'Points partiels : cochez l’option pour accorder une partie des points sur les écritures touchant au moins trois ' +
                'comptes ou côtés. Ces écritures valent 2 points par défaut (1 point pour les autres) ; par exemple, sur 2 points, ' +
                'un élève qui a juste 2 lignes sur 3 sans ligne en trop obtient 1 point (2 × 2 ÷ 3 = 1,33, au demi-point inférieur).',
              "Exercices tirés d'un manuel : reformulez l'énoncé et changez les données (entreprise, montants). Les manuels " +
                'protégés ne doivent pas être recopiés dans un fichier distribué.',
            ],
          },
        ],
      },
      {
        id: 'distribuer',
        titre: 'Distribuer un exercice aux élèves',
        blocs: [
          {
            type: 'etapes',
            items: [
              'Onglet « Exercices », « Distribuer » : choisissez le mode (entraînement, formative, évaluation), puis une des ' +
                'quatre façons de donner l’exercice.',
              'Lien : « Copier le lien », puis collez-le dans le devoir Classroom. L’exercice est dans le lien lui-même, ' +
                'après le signe « # » : rien n’est envoyé à un serveur. L’élève l’ouvre et commence directement.',
              'Code QR : à projeter (« Projeter en grand ») ou à imprimer ; les élèves le scannent avec la caméra. Il ne ' +
                'convient qu’aux exercices courts : pour un exercice trop long, le logiciel le dit et propose le lien ou le fichier.',
              'Fichier : « Télécharger le fichier » (.compta-exercice.json), à joindre au devoir ; l’élève l’ouvre avec ' +
                '« Ouvrir un fichier… ». « Paquet de classe (ZIP) » ajoute le lien, le code QR en image et la consigne à coller.',
              'Énoncé sur papier : voir « Énoncés sur papier ».',
            ],
          },
          {
            type: 'liste',
            items: [
              'En entraînement, le fichier contient le corrigé sous forme encodée : l’élève reçoit un retour immédiat.',
              'En évaluation, le fichier ne contient pas le corrigé et l’élève ne reçoit aucun retour pendant le travail.',
              '« Version enseignant » : fichier complet, corrigé en clair. Conservez-le : il sert à corriger les copies, à ' +
                'retrouver l’exercice sur un autre ordinateur et à le partager avec un collègue.',
            ],
          },
        ],
      },
      {
        id: 'import-enonce',
        titre: 'Importer un énoncé (PDF, Word, texte)',
        blocs: [
          {
            type: 'p',
            texte:
              'Un exercice que vous avez déjà (repris d’un manuel, d’un ancien support) devient un exercice du logiciel, ' +
              'que vos élèves font à l’écran plutôt que sur papier.',
          },
          {
            type: 'etapes',
            items: [
              'Onglet « Exercices », « Importer un énoncé (PDF, Word, texte)… » : déposez le fichier (PDF avec texte, Word ' +
                '.docx, LibreOffice .odt, texte .txt) ou collez le texte.',
              'Relisez ce que le logiciel a reconnu : l’entreprise, la forme juridique, la période, l’année de l’élève et ' +
                'les opérations (une ligne qui commence par un numéro). Les montants sont surlignés pour être relus ; une ' +
                'ligne non reconnue va dans la consigne. Tout se corrige ici.',
              'Bilan d’ouverture : chaque poste est rattaché à un compte du plan du cours. Un nom identique est rattaché ' +
                'd’office ; un nom proche est proposé, à confirmer ; sinon, choisissez le compte. Aucun compte n’est créé.',
              '« Créer l’exercice » l’ouvre dans l’éditeur. Saisissez le corrigé dans le journal, puis relisez « Montants à ' +
                'vérifier » : un montant du corrigé absent du texte de son opération y est signalé (marquez-le « Justifié » ' +
                's’il est juste).',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Le document est lu dans votre navigateur, il n’est envoyé nulle part. L’exercice importé reste dans vos ' +
              'exercices et dans les fichiers que vous distribuez, jamais sur le site public. Un PDF scanné (sans texte) ' +
              'n’est pas encore lu : ouvrez-le dans Word, qui le convertit en texte, puis importez le fichier Word. Un ancien ' +
              'fichier .doc s’enregistre d’abord en .docx ou en PDF.',
          },
        ],
      },
      {
        id: 'enonce-papier',
        titre: 'Énoncés sur papier',
        blocs: [
          {
            type: 'p',
            texte:
              "Vous distribuez vos énoncés sur papier ? Les élèves tiennent la comptabilité dans le logiciel à partir de la " +
              'feuille, et vous corrigez leurs copies automatiquement, pièce par pièce.',
          },
          {
            type: 'etapes',
            items: [
              "Imprimez l'énoncé : dans l'espace enseignant, « Distribuer » sur un exercice prêt ou sur l'un des vôtres, " +
                "puis « Énoncé sur papier » (énoncé et corrigé), ou " +
                "section « Imprimer l'énoncé et le corrigé » de l'éditeur pour vos exercices. Choisissez « bilan d'ouverture " +
                "fourni » (le code le remplit chez l'élève) ou « à saisir » (l'élève le recopie). Le code est imprimé en haut de " +
                'la feuille ; dans l’éditeur, vous pouvez choisir votre propre code. « Énoncé modifiable (Word) » donne le même énoncé en .docx, à retoucher avant de l’imprimer. Cochez « Énoncé d’évaluation » : le code ' +
                'commence alors par EVAL- et le dossier de l’élève devient une évaluation notée (sorties de la page notées, ' +
                'théorie et autres dossiers fermés) ; une copie tapée sans EVAL- est marquée « Non surveillée ». Un exercice de Facturation ou de Budget ' +
                's’imprime aussi (situation, consignes, données de base) : le travail se fait ensuite dans le logiciel.',
              'L’élève crée son dossier avec ce code (« Exercices › J’ai reçu un exercice › Une feuille avec un code »), saisit les ' +
                'opérations avec les numéros de la feuille, puis rend sa copie dans le devoir Google Classroom.',
              "Onglet « Copies » : choisissez l'exercice (son corrigé doit être saisi), puis importez les copies. Une copie " +
                "d'énoncé papier est acceptée si son code est celui de l'exercice ; une copie sans code est acceptée et " +
                'signalée. Pour une évaluation, notée ou formative, la colonne « Sorties de la page » montre combien de fois ' +
                "et combien de temps l'élève a quitté la page (moins de 2 secondes : pas compté), avec l'heure de chaque sortie ; " +
                '« Non enregistré » pour une copie faite avec une version précédente, « Suivi partiel » pour une copie reprise ' +
                'd’une version précédente. C’est un indice, pas une preuve : le ' +
                'logiciel ne voit pas un téléphone, et une notification peut compter comme une sortie.',
            ],
          },
          {
            type: 'liste',
            items: [
              'La correction est la même que pour un exercice fait dans le logiciel : par numéro de pièce, avec les points ' +
                'partiels, et le bouclement corrigé d’après les comptes de l’élève.',
              "Le bilan d'ouverture saisi par l'élève est comparé au vôtre, sans points : les écarts s'affichent dans le " +
                "détail de la copie. Les écritures étant corrigées pièce par pièce, une erreur d'ouverture n'est jamais " +
                'comptée deux fois.',
              'Pour un exercice à vous, le code ne remplit rien chez l’élève (il ne connaît pas votre exercice) : il sert à ' +
                'rattacher la copie au bon corrigé.',
            ],
          },
        ],
      },
      {
        id: 'faire-passer-evaluation',
        titre: 'Faire passer une évaluation et suivre les élèves',
        blocs: [
          {
            type: 'p',
            texte:
              'Une évaluation se déroule en cinq temps : préparer l’exercice, le distribuer, laisser les élèves travailler, ' +
              'ramasser les copies, puis corriger. Le logiciel ne met rien en ligne : tout passe par des fichiers.',
          },
          {
            type: 'etapes',
            items: [
              'Préparer : choisissez « évaluation » (notée, aucun retour pendant le travail) ou « formative » (aucun retour ' +
                'non plus, mais l’élève voit sa correction et une note indicative à la fin). Les corrigés des exercices fournis ' +
                'sont publics : pour une note, prenez votre propre exercice (onglet « Exercices », « Nouvel exercice » ou « Choisir un ' +
                'fichier ») ou une « Variante d’évaluation » d’un exercice fourni, relue et réécrite. Gardez la « Version ' +
                'enseignant » : elle sert à corriger.',
              'Distribuer à l’écran : onglet « Exercices », « Distribuer », mode « évaluation » ou « formative », puis le lien, ' +
                'le code QR ou le fichier, déposé dans le devoir Google Classroom.',
              'Distribuer sur papier : « Imprimer l’énoncé », case « Énoncé d’évaluation » cochée. Le code imprimé commence ' +
                'par EVAL- : le dossier créé avec ce code est une évaluation notée. « Énoncé modifiable (Word) » donne le ' +
                'même énoncé en .docx, à retoucher (mise en page, consignes) avant de l’imprimer ; ne changez ni le code, ni ' +
                'les numéros des opérations, ni les montants, qui doivent rester ceux du corrigé.',
              'Pendant l’évaluation, l’élève est prévenu dans « Votre mission » que ses sorties de la page sont notées ; il ' +
                'peut travailler en plein écran (conseillé). Chaque sortie de 2 secondes au moins (autre onglet, autre ' +
                'fenêtre, autre application, plein écran quitté) est notée avec son heure et sa durée ; un message le lui dit à ' +
                'son retour et un compteur reste dans l’en-tête. La théorie, Apprendre et ses autres dossiers sont fermés ; le ' +
                'guide reste ouvert. Une évaluation ouverte dans un deuxième onglet est signalée.',
              'Terminer : en évaluation notée, l’élève clique sur « Exporter ma copie », la rend dans le devoir Classroom, ' +
                'puis « Terminer l’évaluation » : la saisie est verrouillée et le reste se rouvre. Le logiciel refuse de ' +
                'terminer tant que la copie à jour n’est pas exportée. En formative, « Terminer et voir la correction ».',
              'Corriger : onglet « Copies », « Importer des copies… » : l’exercice est reconnu d’après les copies (tous les fichiers, ou ' +
                'l’archive ZIP des travaux rendus de Classroom). Voir « Corriger les copies » pour la note, le détail et les ' +
                'retours aux élèves.',
            ],
          },
          {
            type: 'liste',
            items: [
              'Colonne « Sorties de la page » : « Aucune » ; « N sorties » avec la durée totale et, en dessous, l’heure et ' +
                'la durée de chacune ; « Non enregistré » pour une copie faite avec une version précédente du logiciel ; ' +
                '« Suivi partiel » pour un travail repris d’une copie plus ancienne ; « Non surveillée » pour une copie ' +
                'd’énoncé papier dont le code a été tapé sans EVAL- (faite comme un entraînement). Ces informations figurent ' +
                'aussi dans l’export CSV.',
              'Chaque copie est rejouée sur l’exercice. Une alerte s’affiche si elle a été faite en entraînement alors que ' +
                'l’exercice est une évaluation (fichier d’exercice modifié), ou si son journal ne passe pas les contrôles du ' +
                'logiciel (copie modifiée à la main). Les copies aux écritures identiques sont signalées ensemble.',
              '« Détail » montre, pièce par pièce, les écritures de l’élève à côté du corrigé et l’historique de ses ' +
                'modifications (créée, modifiée, extournée, supprimée, avec l’heure), sans effet sur les points.',
              'Pour suivre la classe dans la durée : « Ma classe » (notes de tous les exercices rendus, élèves qui n’ont pas ' +
                'rendu, notes sous 4), « Bilan de la classe par notion » dans « Copies », et « Progression » pour Apprendre.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Les sorties de la page sont un indice, pas une preuve : le logiciel ne voit pas un téléphone, et une ' +
              'notification peut compter comme une sortie. Un élève qui efface les données de son navigateur peut recommencer ' +
              'l’évaluation : surveillez la salle comme pour une épreuve sur papier, et demandez la copie avant la fin de la ' +
              'période.',
          },
        ],
      },
      {
        id: 'partager',
        titre: 'Partager ses exercices entre collègues',
        blocs: [
          {
            type: 'etapes',
            items: [
              "L'auteur exporte la « Version enseignant » de l'exercice et la transmet à son collègue.",
              'Le collègue ouvre l’espace enseignant, onglet « Exercices », clique sur « Choisir un fichier » et choisit ' +
                'le fichier.',
              "L'exercice apparaît dans sa liste : il peut le modifier, l'exporter pour ses élèves et corriger les copies.",
            ],
          },
          {
            type: 'retenir',
            texte:
              "Ne remettez jamais la version enseignant d'une évaluation aux élèves : elle contient le corrigé en clair. " +
              'Un fichier élève peut aussi être importé, mais une évaluation arrive alors sans corrigé.',
          },
        ],
      },
      {
        id: 'sauvegarde',
        titre: 'Sauvegarder et restaurer ses exercices',
        blocs: [
          {
            type: 'p',
            texte:
              "Vos exercices ne sont enregistrés que dans le navigateur de cet ordinateur. Ils disparaissent si l'on vide les " +
              "données du navigateur, si l'on change d'ordinateur ou si l'adresse du site change. Sauvegardez-les régulièrement.",
          },
          {
            type: 'etapes',
            items: [
              'Onglet « Exercices » : « Sauvegarder tous mes exercices » enregistre un seul fichier .compta-sauvegarde.json ' +
                'dans vos téléchargements, avec tous les exercices et leurs corrigés.',
              'Rangez ce fichier en lieu sûr (dossier personnel de l’école, clé USB). La date de la dernière sauvegarde est ' +
                'affichée sous les boutons.',
              'Sur un autre ordinateur, ou après une perte : « Restaurer une sauvegarde… » et choisissez le fichier. Les ' +
                'exercices sont ajoutés ; un exercice déjà présent est remplacé par sa version sauvegardée.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'La sauvegarde contient les corrigés en clair : ne la donnez pas aux élèves. Le code d’accès n’y figure pas.',
          },
        ],
      },
      {
        id: 'dossiers',
        titre: 'Les dossiers de pièces comptables',
        blocs: [
          {
            type: 'p',
            texte:
              "Dix-neuf dossiers prêts à l'emploi, un par grand thème (CFC niveaux 1 à 4, maturité niveaux 1 à 5). Chacun présente " +
              'une entreprise fictive et 10 à 12 pièces : factures, tickets de caisse, quittances, avis bancaires, fiches de ' +
              "salaire, notes internes. L'élève doit trouver lui-même l'écriture à partir du document.",
          },
          {
            type: 'liste',
            items: [
              'Paquet élèves (ZIP) : le dossier PDF et le fichier d’entraînement, à déposer tels quels pour la classe.',
              'Paquet complet (ZIP) : en plus, le corrigé PDF, le fichier d’évaluation et sa version enseignant. Il contient ' +
                'les corrigés : gardez-le pour vous.',
              'Dossier PDF : à imprimer ou à déposer pour les élèves (situation, consignes, bilan d’ouverture, une pièce par page).',
              'Corrigé PDF : écritures de chaque pièce, bouclement et états financiers, pour l’enseignant.',
              'Fichier entraînement et fichier évaluation : à distribuer comme un exercice ordinaire. Dans le journal, la pièce ' +
                's’affiche au-dessus de la grille de saisie.',
              'Les dossiers figurent aussi dans la liste des exercices, en entraînement.',
            ],
          },
        ],
      },
      {
        id: 'sequences',
        titre: 'Séquences prêtes : apprendre pas à pas',
        blocs: [
          {
            type: 'p',
            texte:
              'Le parcours « Apprendre pas à pas » compte huit modules pour la 1ère CFC : le bilan, débit et crédit, ' +
              'charges et produits, factures, dettes et créances, le compte privé, achats et ventes de marchandises, ' +
              '« Classer les pièces », puis une synthèse. L’option Finances (3e année) a en plus une synthèse de l’année (opérations courantes et de clôture). ' +
              'Chaque module correspond à un chapitre de la théorie.',
          },
          {
            type: 'etapes',
            items: [
              '5 minutes, en début d’heure : faites ouvrir la « Révision du jour » (deux questions par notion à confirmer).',
              '5 minutes, en classe entière : projetez l’objectif et « L’essentiel » du module ; ouvrez la théorie si besoin.',
              '10 minutes : déroulez l’exemple travaillé au projecteur en faisant répondre la classe aux trois questions ' +
                '(quels comptes, de quel type, augmente ou diminue).',
              '15 à 25 minutes, individuellement : l’entraînement guidé (trois questions avec une aide qui diminue), puis une ' +
                'série. La notion est réussie à 8 points sur 10, avec au moins la moitié des points dans chaque type de ' +
                'question et, pour les écritures composées, au moins la moitié entièrement justes ; sinon, nouvelle série. Circulez auprès de ceux qui échouent deux fois.',
              '5 minutes : projetez une question pour la classe (« Projeter une question »), faites répondre chacun en même ' +
                'temps sur une ardoise ou une carte A, B, C, D, puis révélez la réponse. Évitez le « qui a réussi ? » à main ' +
                'levée, qui expose les élèves en difficulté.',
              'Après les modules 1 à 5, donnez un exercice complet de niveau 1 (par exemple Cycles du Léman) ; après le module 6, ' +
                'un exercice avec marchandises. Le journal terminé, le logiciel guide l’élève jusqu’au bouclement.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Les séries sont générées : deux voisins n’ont pas les mêmes questions, et un élève peut s’entraîner autant qu’il le faut. ' +
              'La progression reste dans le navigateur de l’élève (aucune donnée en ligne). Une notion réussie une fois devient ' +
              '« confirmée » après deux révisions réussies, deux jours différents ; une révision ratée la rend « à raviver », ' +
              'sans rien retirer.',
          },
        ],
      },
      {
        id: 'progression',
        titre: 'Suivre la progression et animer la classe',
        blocs: [
          {
            type: 'liste',
            items: [
              '« Plus », « Progression » : importez les fichiers de progression rendus par les élèves. Le tableau montre, pour ' +
                'chaque élève et chaque notion, « C » (confirmée), « R » (réussie une fois), « À » (à raviver), le meilleur ' +
                'score ou « – » (pas commencé). Ce fichier est rempli par l’élève : il renseigne sur son travail, il ne ' +
                'prouve pas la maîtrise et ne doit pas servir à noter.',
              '« Projeter une question pour la classe » (dans chaque module d’Apprendre) affiche une question en grand : ' +
                'la classe répond à main levée, puis vous révélez la réponse et l’explication.',
            ],
          },
        ],
      },
      {
        id: 'corriger-copies',
        titre: 'Corriger les copies',
        blocs: [
          {
            type: 'etapes',
            items: [
              'Les élèves cliquent sur « Exporter ma copie » et vous remettent leur fichier .compta-copie.json.',
              'Onglet « Copies » : choisissez l’exercice. Il doit se trouver dans vos exercices avec son corrigé ; pour une ' +
                'évaluation préparée par un collègue, importez d’abord sa version enseignant.',
              '« Importer des copies… » : sélectionnez tous les fichiers reçus en une fois, ou l’archive ZIP téléchargée ' +
                'depuis la page des travaux rendus du devoir Classroom (seules les copies y sont lues).',
              'Le tableau donne les points et la note de chaque élève, le détail par opération et les erreurs les plus ' +
                'fréquentes de la classe.',
              '« Détail » affiche, pour chaque opération fausse, les écritures de l’élève à côté du corrigé (la case à ' +
                'cocher montre aussi celles des opérations justes).',
              '« Bilan de la classe par notion » regroupe les opérations par notion du cours : taux de réussite, élèves sous ' +
                '50 % à reprendre (groupe de remédiation) et erreur typique la plus fréquente, avec les élèves concernés.',
              '« Exporter les résultats (CSV) » produit un fichier qui s’ouvre dans Excel.',
              '« Copies corrigées (PDF) » produit un seul document pour la classe : le tableau des notes, puis une page par ' +
                'élève avec le résultat de chaque opération et, pour les erreurs, ses écritures à côté du corrigé.',
              '« Un PDF par élève (ZIP) » produit une archive avec un PDF par élève, à déposer dans Classroom : la note et le ' +
                'résultat de chaque opération, sans le corrigé (cochez « avec le corrigé » quand toutes les classes ont passé l’épreuve).',
              'Dans « Détail », une ligne « Historique » résume les modifications d’une pièce (créée, modifiée, extournée, ' +
                'supprimée, avec l’heure) : elle montre le cheminement de l’élève, sans effet sur les points.',
              'Ajuster les points : dans « Détail », chaque opération a un champ « Points accordés » (au demi-point, entre 0 ' +
                'et le barème) et un commentaire pour l’élève. Le calcul du logiciel reste affiché ; « Revenir au calcul » ' +
                'efface l’ajustement. Avec un fichier de classe ouvert, les ajustements y sont enregistrés.',
              '« Rendre les copies (ZIP) » produit un fichier de retour par élève (.compta-retour.json) à déposer dans ' +
                'Classroom : l’élève l’ouvre dans le logiciel et voit sa note, le statut de chaque opération et vos ' +
                'commentaires ; les écritures attendues seulement si vous cochez « avec les solutions ». Il s’ajoute au PDF.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Note = 1 + points obtenus / points maximum × 5, arrondie au demi-point. Avec la rubrique Facturation, chaque ' +
              'facture établie vaut 3 points, chaque ordre de paiement 2 points et le contrôle des paiements 3 points, au ' +
              'prorata des champs justes (au demi-point inférieur). Avec la rubrique Budget : 3 points pour le budget préparé ' +
              'et 3 points pour la comparaison.',
          },
        ],
      },
      {
        id: 'ma-classe',
        titre: 'Ma classe',
        blocs: [
          {
            type: 'p',
            texte:
              'L’onglet « Ma classe » montre une classe d’un coup d’œil : une ligne par élève, une colonne par exercice rendu ' +
              '(la note, « Pas rendu ») et une par notion d’Apprendre (C : confirmée, R : réussie une fois, À : à raviver).',
          },
          {
            type: 'etapes',
            items: [
              'Créez la classe (son nom), puis « Coller la liste de la classe » : une ligne par élève, nom puis prénom, ' +
                'copiés depuis un tableur.',
              'Dans « Copies », les copies importées rejoignent le fichier de classe ouvert ; les élèves sans copie sont ' +
                'signalés. « Importer des progressions d’Apprendre… » ajoute les fichiers de progression.',
              'Filtres « N’a pas rendu » et « Sous 4 » pour savoir qui relancer. Une note suivie de * tient compte d’un ' +
                'ajustement de points.',
              '« Enregistrer le fichier de classe » : un fichier .compta-classe.json, à garder où vous voulez et à rouvrir la ' +
                'fois suivante, sur n’importe quel ordinateur.',
            ],
          },
          {
            type: 'retenir',
            texte:
              'Rien de la classe n’est gardé dans le navigateur ni envoyé en ligne : tant qu’un rappel « Fichier de classe ' +
              'modifié » est affiché, enregistrez le fichier pour ne pas perdre vos changements.',
          },
        ],
      },
      {
        id: 'relecture',
        titre: 'Relire et valider le contenu',
        blocs: [
          {
            type: 'p',
            texte:
              "La théorie, les exercices et les dossiers fournis avec le logiciel sont des propositions à relire. « Plus », " +
              "« Relecture » les liste tous, avec l'avancement de votre relecture.",
          },
          {
            type: 'etapes',
            items: [
              '« Aperçu » ouvre un exercice ou un dossier comme le voient les élèves ; « Lire » ouvre un chapitre de théorie.',
              'Cochez « Validé » quand le contenu est juste. Sinon, cliquez sur « Remarque » et notez ce qu’il faut corriger ' +
                '(numéro de pièce ou section, montant, compte, formulation).',
              'Les boutons « À relire », « Avec remarque » et « Tout » filtrent la liste.',
              '« Exporter mes remarques (texte) » produit un fichier qui classe les éléments : à corriger, validés, pas encore relus.',
            ],
          },
          {
            type: 'retenir',
            texte:
              "Vos avis restent dans ce navigateur et sont inclus dans votre sauvegarde. Ils ne changent pas ce que voient les " +
              "élèves : transmettez le fichier de remarques pour que le contenu officiel soit corrigé.",
          },
        ],
      },
      {
        id: 'simulateur',
        titre: 'Le simulateur d’entreprise',
        blocs: [
          {
            type: 'p',
            texte:
              'Des groupes d’élèves dirigent chacun une entreprise sur un marché commun : à chaque tour (un mois ou un ' +
              'trimestre), ils décident des achats, du prix et de la publicité ; le logiciel calcule les ventes et le ' +
              'résultat, et la comptabilité est saisie par les élèves ou passée automatiquement, selon votre choix.',
          },
          {
            type: 'etapes',
            items: [
              '« Plus », « Simulateur » : créez une partie (niveau, nombre de tours, durée d’un tour, secteurs, groupes).',
              'Sans connexion : chaque groupe vous remet son fichier de décisions ; vous l’importez, puis vous jouez le tour ' +
                'et rendez à chaque groupe le fichier de sa situation.',
              'En ligne (facultatif) : il faut un projet Supabase à vous ; les étapes sont décrites dans le document ' +
                '« simulateur-mise-en-ligne » du dépôt. Seules des données de jeu anonymes sont échangées.',
              'Imprévus : vous pouvez déclencher une hausse d’un fournisseur ou un client insolvable pendant la partie.',
              'Projection : le classement entre groupes s’affiche par défaut ; débattez-en après la partie.',
            ],
          },
        ],
      },
      {
        id: 'donnees',
        titre: 'Données et confidentialité',
        blocs: [
          {
            type: 'p',
            texte:
              "Le logiciel fonctionne entièrement dans le navigateur. Aucune donnée d'élève n'est envoyée sur internet : les " +
              'échanges se font uniquement par fichiers. Seule exception : la partie en ligne du simulateur d’entreprise, si ' +
              'vous la lancez, échange des données de jeu anonymes (code de partie, nom d’équipe, décisions, résultats), ' +
              'jamais un nom d’élève, une écriture ou une note. Les copies importées dans l’onglet « Copies » ne sont pas ' +
              'enregistrées : conservez les fichiers reçus. Vider les données du navigateur efface vos exercices : gardez ' +
              'toujours la version enseignant de chacun.',
          },
        ],
      },
    ],
  },
];
