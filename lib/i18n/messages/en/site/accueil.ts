import type { Messages } from "../../fr";

export const accueil: Messages["site"]["accueil"] = {
  hero: {
    // Mesurées sur la Bricolage du dépôt : 6,8 et 7,0 corps, contre 7,7 pour
    // « Tu lis beaucoup. » — le titre tient sur une ligne avec de la marge.
    constat: "You read a lot.",
    retournement: "Most of it fades.",
    aujourdhui: "Today",
    essayer: "Try without an account",
  },
  entete: {
    aujourdhui: "Today",
    seConnecter: "Sign in",
    essayer: "Try it",
  },
  pied: {
    devise: "Kairn — a cairn marks a trail, one stone at a time.",
    tarifs: "Pricing",
    mentionsLegales: "Legal notice",
    confidentialite: "Privacy",
  },
  sentier: {
    titreHaut: "Three moves,",
    titreBas: "and that's it.",
    deposer: {
      titre: "You drop it in",
      texte:
        "Nothing to format, nothing to split up, no cards to make: you paste, and you're done. Even a photo of a page from a book.",
      scene: {
        ligne1: "Resting the batter",
        ligne2: "does nothing for lumps:",
        ligne3: "it relaxes the gluten",
        ligne4: "in the dough.",
        depose: "Dropped in",
      },
    },
    decouper: {
      titre: "Kairn breaks it down",
      texte:
        "What you drop in becomes single concepts, each with three or four ways of being asked: a term to find in a sentence, a choice to make, an explanation to give. The wording changes so you remember the idea, not the sentence.",
      scene: {
        paragraphe:
          "<m>Sleep isn't a single state but an alternation.</m> A night is made of <m>four to six cycles of about 90 minutes</m>, and <m>deep sleep dominates early in the night</m>.",
        bilan: "3 concepts · 11 questions",
        concept1: "Sleep alternates, it isn't one state",
        concept2: "A night has 4 to 6 cycles of 90 min",
        concept3: "Deep sleep dominates early in the night",
        questions: "{nombre, plural, one {# question} other {# questions}}",
      },
    },
    revenir: {
      titre: "It comes back",
      texte:
        "Each concept comes back right when you're about to forget it. The better you know it, the further apart it comes. One more stone on the cairn once it's yours.",
      scene: {
        avant: "Deep sleep dominates",
        apres: "in the night.",
        jalon: "{jours, plural, =0 {D0} other {D+#}}",
        acquis: "For good",
      },
    },
  },
  pasCeci: {
    titreHaut: "What it",
    titreBas: "isn't.",
    negations: {
      fiches: {
        chose: "A flashcard app where you write the cards yourself.",
        raison: "What wears you down isn't reviewing, it's making the cards.",
      },
      notes: {
        chose: "A note-taking tool.",
        raison: "You already have one, and that's not where knowledge sticks.",
      },
      assistant: {
        chose: "An assistant to talk to.",
      },
    },
    affirmation:
      "It does one thing: what you've read comes back at the right moment, until it's yours.",
    aujourdhui: "Today",
    creerCompte: "Create my account",
  },
};
