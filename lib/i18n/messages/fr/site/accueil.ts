/**
 * La landing hors de l'essai : l'ouverture, l'en-tête public, les trois gestes,
 * la feuille de roche et le pied de page qu'elle porte.
 *
 * `--t-ouverture` est calibré sur la largeur de « Tu lis beaucoup. » : une
 * ligne d'ouverture plus longue, ici ou traduite, se remesure, sinon le titre
 * passe à la ligne.
 */
export const accueil = {
  hero: {
    constat: "Tu lis beaucoup.",
    retournement: "Tu retiens peu.",
    aujourdhui: "Aujourd'hui",
    essayer: "Essayer sans compte",
  },
  entete: {
    aujourdhui: "Aujourd'hui",
    seConnecter: "Se connecter",
    essayer: "Essayer",
  },
  pied: {
    devise: "Kairn — un cairn balise un sentier, une pierre à la fois.",
    tarifs: "Tarifs",
    mentionsLegales: "Mentions légales",
    confidentialite: "Confidentialité",
  },
  /**
   * Le titre s'empile une ligne à la fois : chaque moitié est un bloc. Chaque
   * geste porte sa scène, une démonstration muette : ce qu'elle montre est un
   * exemple, pas le produit.
   */
  sentier: {
    titreHaut: "Trois gestes,",
    titreBas: "et c'est tout.",
    deposer: {
      titre: "Tu déposes",
      texte:
        "Rien à formater, rien à découper, rien à mettre en fiches : tu colles, et c'est fini. Même la photo d'une page de livre.",
      /** Quatre lignes courtes : chacune doit tenir sur la feuille d'un téléphone. */
      scene: {
        ligne1: "Le repos d'une heure",
        ligne2: "ne change rien aux",
        ligne3: "grumeaux : il détend",
        ligne4: "le gluten de la pâte.",
        depose: "Déposé",
      },
    },
    decouper: {
      titre: "Kairn découpe",
      texte:
        "Le dépôt devient des concepts unitaires, chacun avec trois ou quatre façons d'être questionné : un terme à retrouver dans une phrase, un choix à faire, une explication à donner. La formulation tourne pour que tu retiennes l'idée, pas la phrase.",
      /** `<m>` marque un passage que la scène surligne : il y en a trois, un par concept. */
      scene: {
        paragraphe:
          "<m>Le sommeil n'est pas un état mais une alternance.</m> Une nuit se compose de <m>quatre à six cycles d'environ 90 minutes</m>, et <m>le sommeil profond domine en début de nuit</m>.",
        bilan: "3 concepts · 11 questions",
        concept1: "Le sommeil alterne, il n'est pas un état",
        concept2: "Une nuit compte 4 à 6 cycles de 90 min",
        concept3: "Le sommeil profond domine en début de nuit",
        questions: "{nombre, plural, one {# question} other {# questions}}",
      },
    },
    revenir: {
      titre: "Ça revient",
      texte:
        "Chaque concept revient à l'instant où tu es sur le point de l'oublier. Plus tu le sais, plus il s'espace. Une pierre de plus au cairn quand il est acquis.",
      /** La question est coupée à l'endroit du trou. */
      scene: {
        avant: "Le sommeil profond domine en",
        apres: "de nuit.",
        jalon: "{jours, plural, =0 {J0} other {J+#}}",
        acquis: "Acquis",
      },
    },
  },
  pasCeci: {
    titreHaut: "Ce que ce",
    titreBas: "n'est pas.",
    /** Chaque chose est barrée à l'écran ; sa raison, quand elle en a une, la suit. */
    negations: {
      fiches: {
        chose: "Une application de fiches à écrire soi-même.",
        raison: "Ce qui use, ce n'est pas de réviser, c'est de fabriquer les cartes.",
      },
      notes: {
        chose: "Un outil de prise de notes.",
        raison: "Tu en as déjà un, et ce n'est pas là que le savoir se fixe.",
      },
      assistant: {
        chose: "Un assistant à qui parler.",
      },
    },
    affirmation:
      "C'est une seule chose : ce que tu as lu revient au bon moment, jusqu'à ce que ce soit à toi.",
    aujourdhui: "Aujourd'hui",
    creerCompte: "Créer mon compte",
  },
};
