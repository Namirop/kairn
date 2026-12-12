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
    EN: "Johannes Gutenberg developed his printing system in Venice around 1450.",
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
