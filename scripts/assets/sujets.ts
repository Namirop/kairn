import { readFileSync } from "node:fs";
import path from "node:path";
import type { Langue } from "@/lib/db/types";
import type { Depot } from "@/scripts/evaluation/corpus";

/**
 * Les sujets de démonstration : un dépôt par cible de contenu et par langue.
 * Seul le dépôt est rédigé : les concepts et les questions sortent du vrai
 * pipeline, figés par `figer-les-sujets.ts`.
 *
 * Chaque série de captures suit un seul sujet, du dépôt au retour : une slide
 * qui parle aux étudiants montre un cours, pas une liste de vocabulaire. Les
 * textes français sont écrits en français, pas traduits de l'anglais, et
 * restent factuels : un concept douteux ne part pas en génération.
 */

/** Les cibles de contenu des comptes sociaux. */
export const CIBLES = ["langues", "lecteurs", "enregistreurs", "etudiants"] as const;

export type Cible = (typeof CIBLES)[number];

export type Sujet = {
  /** `<cible>-<langue>` : nomme les fichiers de sortie et la clé du figé. */
  cle: string;
  cible: Cible;
  langue: Langue;
  titre: string;
  /**
   * Les vrais ou faux des captures cadrées, tels qu'ils sont dans le figé : courts,
   * assez piégeux pour qu'on ait envie d'y répondre, et compris sans le dépôt.
   * Plusieurs, pour que la slide produit ne repose pas chaque jour la même.
   */
  questionsCadrees: QuestionsCadrees;
  /** Le vrai ou faux de la vidéo : la première question cadrée. */
  vraiFauxDeVideo: string;
  /** Le texte à trou de la vidéo, par sa phrase dans le figé, et ce qu'on y tape. */
  trouDeVideo: { phrase: string; reponse: string };
  depot: Depot;
};

const DOSSIER = path.join(import.meta.dirname, "sujets");

const TITRES: Record<Cible, Record<Langue, string>> = {
  langues: { FR: "Expressions anglaises", EN: "Spanish phrases" },
  lecteurs: { FR: "Notes de lecture de 1984", EN: "Reading notes on The Great Gatsby" },
  enregistreurs: { FR: "Post enregistré sur Excel", EN: "Saved post on AI chat models" },
  etudiants: { FR: "Cours de SVT sur la photosynthèse", EN: "Psychology lecture on learning" },
};

/** Au moins une question : la première nomme aussi la capture sans numéro. */
type QuestionsCadrees = [string, ...string[]];

const QUESTIONS_CADREES: Record<Cible, Record<Langue, QuestionsCadrees>> = {
  langues: {
    FR: [
      "« Actually » signifie « actuellement » en anglais.",
      "« eventually » se traduit correctement par « éventuellement ».",
      "« No wonder » signifie « je me demande si ».",
    ],
    EN: [
      'The Spanish word `constipado` does not mean "constipated" in English.',
      'The Spanish word `embarazada` means the same thing as the English word "embarrassed".',
      '`me da vergüenza` is one of the ways to express "embarrassed" in Spanish.',
    ],
  },
  lecteurs: {
    FR: [
      "Le roman « 1984 » de George Orwell a été publié en 1984.",
      "Eric Blair est un pseudonyme utilisé par l'écrivain George Orwell.",
      "La dernière phrase de « 1984 » indique que Winston aimait Big Brother.",
    ],
    EN: [
      "Gatsby is the one actually driving the car when it strikes and kills Myrtle.",
      "Gatsby's real name is James Gatz, and he came from a poor farming family in North Dakota.",
      "A large crowd of Gatsby's former party guests attends his funeral.",
    ],
  },
  enregistreurs: {
    FR: [
      "Le raccourci `Ctrl + ;` insère la date du jour sous forme de valeur fixe qui ne change plus ensuite.",
      "Le 1er janvier 1900 correspond, dans le système de stockage des dates d'Excel, à la valeur 0.",
      "Quand son dernier argument est omis, `RECHERCHEV` effectue une recherche exacte plutôt qu'approximative.",
    ],
    EN: [
      "If an English text has 1,000 tokens, it is roughly equal to 1,000 words.",
      "A long description of what is wanted usually works better than few-shot prompting.",
    ],
  },
  etudiants: {
    FR: [
      "L'oxygène libéré lors de la photosynthèse provient du CO2 absorbé par la plante.",
      "La phase photochimique de la photosynthèse dépend directement de la lumière.",
    ],
    EN: [
      "Slot machines operate on a variable-ratio reinforcement schedule.",
      "Negative reinforcement is a form of punishment, since both involve an unpleasant stimulus.",
    ],
  },
};

const TROUS_DE_VIDEO: Record<Cible, Record<Langue, { phrase: string; reponse: string }>> = {
  langues: {
    FR: { phrase: "It's late, let's ___ it a day.", reponse: "call" },
    EN: { phrase: '"Te ___ de menos" means "I miss you".', reponse: "echo" },
  },
  lecteurs: {
    FR: {
      phrase:
        "La Chambre 101 expose chaque prisonnier à sa pire peur personnelle ; pour Winston, ce sont les ___.",
      reponse: "rats",
    },
    EN: {
      phrase: "Nick rents a small house next to Gatsby's mansion in ___.",
      reponse: "West Egg",
    },
  },
  enregistreurs: {
    FR: {
      phrase: "Avec `F4`, une référence comme `A1` devient ___.",
      reponse: "$A$1",
    },
    EN: {
      phrase: "Temperature controls how ___ the next predicted token is.",
      reponse: "random",
    },
  },
  etudiants: {
    FR: { phrase: "La photosynthèse se déroule dans les ___.", reponse: "chloroplastes" },
    EN: {
      phrase:
        "Unlike classical conditioning, which links two stimuli together, ___ conditioning links a behaviour to its consequence.",
      reponse: "operant",
    },
  },
};

/**
 * Le dépôt porte le nom de son fichier, comme au banc : `<cible>.en.txt` le
 * fait déposer par quelqu'un qui révise en anglais (`langueDuDepot`).
 */
function sujet(cible: Cible, langue: Langue): Sujet {
  const code = langue === "EN" ? "en" : "fr";
  const fichier = `${cible}.${code}.txt`;

  return {
    cle: `${cible}-${code}`,
    cible,
    langue,
    titre: TITRES[cible][langue],
    questionsCadrees: QUESTIONS_CADREES[cible][langue],
    vraiFauxDeVideo: QUESTIONS_CADREES[cible][langue][0],
    trouDeVideo: TROUS_DE_VIDEO[cible][langue],
    depot: { nom: fichier, texte: readFileSync(path.join(DOSSIER, fichier), "utf8").trim() },
  };
}

export const SUJETS: Sujet[] = CIBLES.flatMap((cible) => [sujet(cible, "FR"), sujet(cible, "EN")]);

/** Le rang d'un sujet dans l'ordre canonique, pour trier le figé. */
export function ordreDuSujet(cle: string): number {
  const rang = SUJETS.findIndex((s) => s.cle === cle);

  return rang === -1 ? SUJETS.length : rang;
}

/** Le sujet d'une clé, ou une erreur qui liste les clés connues. */
export function sujetDeCle(cle: string): Sujet {
  const trouve = SUJETS.find((s) => s.cle === cle);

  if (!trouve) {
    throw new Error(`Sujet inconnu : ${cle}. Connus : ${SUJETS.map((s) => s.cle).join(", ")}.`);
  }

  return trouve;
}
