import type { LangueDuProduit } from "./langue-du-produit";

/**
 * Ce qu'on met dans le champ de dépôt vide. Des exemples disparates disent qu'on
 * peut déposer n'importe quoi, mieux qu'une explication qu'on ne lit pas. Chaque
 * langue a ses textes, pas une traduction : un exemple déposé part vraiment au
 * découpage.
 */

export type ExempleDeDepot = {
  etiquette: string;
  /** Du vrai contenu, pas un texte de démonstration. */
  texte: string;
  apercu: ApercuDExemple;
};

/**
 * Ce que l'exemple pourrait donner, montré à côté du champ de l'essai public
 * avant tout dépôt : un concept, une question, son retour. Écrit à la main et
 * présenté comme un exemple ; le vrai découpage reste celui du dépôt.
 */
export type ApercuDExemple = {
  concept: string;
  format: "CLOZE" | "MCQ" | "TRUE_FALSE";
  /** L'énoncé. Celui d'un texte à trou est coupé en deux à l'endroit du trou. */
  enonce: readonly [string] | readonly [string, string];
  /** Les choix proposés, pour un QCM ou un vrai ou faux. */
  options?: readonly string[];
  /**
   * Dans combien de jours le concept revient après une première bonne réponse,
   * jusqu'à `RETOUR_MAXIMUM_DUN_APERCU` : la fiche de l'essai montre une semaine.
   */
  retour: number;
};

export const RETOUR_MAXIMUM_DUN_APERCU = 7;

/**
 * Trois natures qui ne se recouvrent pas : deux exemples techniques diraient
 * « outil pour développeurs ». Les étiquettes doivent tenir sur une ligne de
 * 576 px sous le champ de l'essai : vérifier avant d'en allonger une.
 */
const EXEMPLES_FR: readonly ExempleDeDepot[] = [
  {
    etiquette: "Une astuce de cuisine",
    texte:
      "Pour qu'une pâte à crêpes ne fasse pas de grumeaux, verser le lait froid en une fois sur la farine et fouetter depuis le centre. Le repos d'une heure n'a rien à voir avec les grumeaux : il détend le gluten, ce qui rend les crêpes souples plutôt que caoutchouteuses.",
    apercu: {
      concept:
        "Verser tout le lait froid d'un coup sur la farine, puis fouetter depuis le centre : pas de grumeaux.",
      format: "CLOZE",
      enonce: ["Le repos d'une heure détend le", ": les crêpes restent souples."],
      retour: 3,
    },
  },
  {
    etiquette: "Un mot étranger",
    texte:
      "« Doch », en allemand, sert à contredire une phrase négative. À « Du kommst nicht mit? », on répond « Doch » pour dire « si, je viens ». Le français n'a que « si » pour ça, et l'anglais n'a rien.",
    apercu: {
      concept: "« Doch » contredit une phrase négative, comme « si » en français.",
      format: "MCQ",
      enonce: ["« Du kommst nicht mit? » Tu viens quand même. Tu réponds :"],
      options: ["Ja", "Doch", "Nein"],
      retour: 1,
    },
  },
  {
    etiquette: "Une ligne de documentation",
    texte:
      "Un index PostgreSQL sur `(a, b)` sert une requête qui filtre sur `a`, ou sur `a` et `b`. Il ne sert pas une requête qui ne filtre que sur `b` : l'ordre des colonnes d'un index composite décide de ce qu'il peut couvrir.",
    apercu: {
      concept: "Un index sur (a, b) sert un filtre sur a, ou sur a et b. Jamais sur b seul.",
      format: "TRUE_FALSE",
      enonce: ["Un index sur (a, b) accélère une requête qui ne filtre que sur b."],
      options: ["Vrai", "Faux"],
      retour: 6,
    },
  },
];

/** Chacune nomme une matière différente ; aucune ne donne de consigne de forme. */
const INVITES_FR: readonly string[] = [
  "Colle ici ce que tu veux retenir. Une phrase, un article, une explication qu'on vient de te donner.",
  "Le passage d'une doc que tu viens de relire pour la troisième fois.",
  "Ce qu'un collègue vient de t'expliquer et que tu auras oublié vendredi.",
  "Une règle de grammaire d'une langue que tu apprends.",
  "La réponse d'une IA que tu as trouvée bonne, avant de fermer l'onglet.",
  "Un raccourci clavier que tu réapprends tous les mois.",
  "Le paragraphe d'un article qui t'a fait changer d'avis.",
  "Une commande que tu retapes toujours de travers.",
];

/** Même contrainte d'une ligne de 576 px. */
const EXEMPLES_EN: readonly ExempleDeDepot[] = [
  {
    etiquette: "A cooking tip",
    texte:
      "To keep crêpe batter from going lumpy, pour all the cold milk onto the flour at once and whisk from the center outward. Resting the batter for an hour has nothing to do with lumps: it relaxes the gluten, which makes the crêpes supple rather than rubbery.",
    apercu: {
      concept:
        "Pour all the cold milk onto the flour at once, then whisk from the center: no lumps.",
      format: "CLOZE",
      enonce: ["Resting the batter for an hour relaxes the", ": the crêpes stay supple."],
      retour: 3,
    },
  },
  {
    etiquette: "A foreign word",
    texte:
      "In German, “doch” contradicts a negative statement. To “Du kommst nicht mit?” (“You're not coming?”), you answer “Doch” to mean “yes, I am”. French has “si” for this; English has no word at all.",
    apercu: {
      concept: "“Doch” contradicts a negative statement, like the French “si”.",
      format: "MCQ",
      enonce: ["“Du kommst nicht mit?” You're coming after all. You answer:"],
      options: ["Ja", "Doch", "Nein"],
      retour: 1,
    },
  },
  {
    etiquette: "A line of docs",
    texte:
      "A PostgreSQL index on `(a, b)` serves a query that filters on `a`, or on `a` and `b`. It does not serve a query that filters on `b` alone: the column order of a composite index decides what it can cover.",
    apercu: {
      concept: "An index on (a, b) serves a filter on a, or on a and b. Never on b alone.",
      format: "TRUE_FALSE",
      enonce: ["An index on (a, b) speeds up a query that only filters on b."],
      options: ["True", "False"],
      retour: 6,
    },
  },
];

const INVITES_EN: readonly string[] = [
  "Paste what you want to remember. A sentence, an article, something someone just explained to you.",
  "The part of the docs you just reread for the third time.",
  "What a colleague just explained, which you'll have forgotten by Friday.",
  "A grammar rule from a language you're learning.",
  "An AI answer you found good, before you close the tab.",
  "A keyboard shortcut you relearn every month.",
  "The paragraph of an article that changed your mind.",
  "A command you always mistype.",
];

export const EXEMPLES_DE_DEPOT: Record<LangueDuProduit, readonly ExempleDeDepot[]> = {
  FR: EXEMPLES_FR,
  EN: EXEMPLES_EN,
};

export const INVITES_DE_DEPOT: Record<LangueDuProduit, readonly string[]> = {
  FR: INVITES_FR,
  EN: INVITES_EN,
};

/** `tirage` dans [0, 1], tiré côté serveur : côté client, il casserait l'hydratation. */
export function inviteDeDepot(tirage: number, langue: LangueDuProduit): string {
  const invites = INVITES_DE_DEPOT[langue];
  const bornes = Math.min(Math.max(tirage, 0), 0.999999);
  const rang = Math.floor(bornes * invites.length);

  return invites[rang] ?? invites[0] ?? "";
}
