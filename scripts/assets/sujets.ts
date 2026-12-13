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
   * Le vrai ou faux de la capture cadrée, tel qu'il est dans le figé : court, et
   * assez piégeux pour qu'on ait envie d'y répondre.
   */
  questionCadree: string;
  /** Le vrai ou faux de la vidéo : le même, sauf quand sa correction n'apprend rien. */
  vraiFauxDeVideo: string;
  /** Le texte à trou de la vidéo, par sa phrase dans le figé, et ce qu'on y tape. */
  trouDeVideo: { phrase: string; reponse: string };
  depot: Depot;
};

const DOSSIER = path.join(import.meta.dirname, "sujets");

const TITRES: Record<Cible, Record<Langue, string>> = {
  langues: { FR: "Expressions anglaises", EN: "Spanish phrases" },
  lecteurs: { FR: "Notes de podcast sur le sommeil", EN: "Podcast notes on the printing press" },
  enregistreurs: { FR: "Post enregistré sur git", EN: "Saved post on AI chat models" },
  etudiants: { FR: "Cours de SVT sur la photosynthèse", EN: "Psychology lecture on learning" },
};

const QUESTIONS_CADREES: Record<Cible, Record<Langue, string>> = {
  langues: {
    FR: "« Actually » signifie « actuellement » en anglais.",
    EN: 'The Spanish word `constipado` does not mean "constipated" in English.',
  },
  lecteurs: {
    FR: "Dans un cycle de sommeil, le sommeil paradoxal survient avant le sommeil profond.",
    EN: "By 1500, presses were running in more than 250 European towns.",
  },
  enregistreurs: {
    FR: "`git stash list` affiche les travaux mis de côté.",
    EN: "If an English text has 1,000 tokens, it is roughly equal to 1,000 words.",
  },
  etudiants: {
    FR: "L'oxygène libéré lors de la photosynthèse provient du CO2 absorbé par la plante.",
    EN: "Slot machines operate on a variable-ratio reinforcement schedule.",
  },
};

const VRAI_FAUX_DE_VIDEO: Partial<Record<string, string>> = {
  "lecteurs-en": "Johannes Gutenberg developed his printing system in Venice around 1450.",
  "enregistreurs-fr": "`git stash apply` remet un travail mis de côté puis l'efface de la pile.",
};

const TROUS_DE_VIDEO: Record<Cible, Record<Langue, { phrase: string; reponse: string }>> = {
  langues: {
    FR: { phrase: "It's late, let's ___ it a day.", reponse: "call" },
    EN: { phrase: '"Te ___ de menos" means "I miss you".', reponse: "echo" },
  },
  lecteurs: {
    FR: {
      phrase: "L'obscurité du soir déclenche la sécrétion de ___.",
      reponse: "mélatonine",
    },
    EN: {
      phrase:
        "Of the roughly 180 copies of the Gutenberg Bible printed, fewer than ___ survive today.",
      reponse: "fifty",
    },
  },
  enregistreurs: {
    FR: { phrase: 'git ___ push -m "correction urgente"', reponse: "stash" },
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
    questionCadree: QUESTIONS_CADREES[cible][langue],
    vraiFauxDeVideo: VRAI_FAUX_DE_VIDEO[`${cible}-${code}`] ?? QUESTIONS_CADREES[cible][langue],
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
