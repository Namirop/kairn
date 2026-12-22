import type { QuestionServie } from "@/lib/db/question-servie";
import type { ReviewRating } from "@/lib/db/types";
import { noteApresAide, pistesDuTrou } from "@/lib/domain/aide-du-trou";
import { tirageDe } from "@/lib/domain/tirage-deterministe";
import { arrive, type Tirage } from "./hasard";

/**
 * Comment l'utilisateur simulé répond. Les notes possibles sont celles de
 * l'écran : un QCM ou un vrai ou faux ne rend que juste ou faux, un texte à trou
 * passe par le coup de pouce et « je l'avais », seul un format ouvert se note
 * sur quatre degrés.
 */

type Aisance = "facile" | "moyen" | "dur";

const REUSSITE: Record<Aisance, number> = { facile: 0.96, moyen: 0.85, dur: 0.62 };
const COUP_DE_POUCE: Record<Aisance, number> = { facile: 0.02, moyen: 0.15, dur: 0.45 };
/** Réussi sur un format ouvert : la part notée « Difficile », puis celle notée « Facile ». */
const NOTE_OUVERTE: Record<Aisance, { hard: number; easy: number }> = {
  facile: { hard: 0.05, easy: 0.35 },
  moyen: { hard: 0.25, easy: 0.1 },
  dur: { hard: 0.7, easy: 0 },
};
const TEMPS_MS: Record<Aisance, number> = { facile: 7_000, moyen: 12_000, dur: 22_000 };

/** À son aise ou non avec un concept, toujours le même : semé sur son texte. */
function aisanceAvec(concept: string): Aisance {
  const tire = tirageDe(`aisance:${concept}`)();

  if (tire < 0.35) return "facile";

  return tire < 0.75 ? "moyen" : "dur";
}

export type Reponse = { note: ReviewRating; tempsMs: number };

export function repondre(question: QuestionServie, dejaVu: number, tirage: Tirage): Reponse {
  const aisance = aisanceAvec(question.concept);
  const juste = arrive(tirage, REUSSITE[aisance]);
  // On va plus vite à chaque passage, à un quart près.
  const tempsMs = Math.round(
    Math.max(2_000, TEMPS_MS[aisance] * 0.85 ** dejaVu) * (0.85 + 0.3 * tirage()),
  );

  return { note: noteDe(question, aisance, juste, tirage), tempsMs };
}

function noteDe(
  question: QuestionServie,
  aisance: Aisance,
  juste: boolean,
  tirage: Tirage,
): ReviewRating {
  if (question.options) return juste ? "GOOD" : "AGAIN";

  if (question.cloze) {
    if (!juste) return arrive(tirage, 0.3) ? "HARD" : "AGAIN";

    const { accepted, leurres } = question.cloze;
    const aidable = pistesDuTrou(accepted[0] ?? "", leurres, question.variantId).length > 0;

    return noteApresAide("GOOD", aidable && arrive(tirage, COUP_DE_POUCE[aisance]));
  }

  if (!juste) return "AGAIN";

  const { hard, easy } = NOTE_OUVERTE[aisance];
  const tire = tirage();

  if (tire < hard) return "HARD";

  return tire < hard + easy ? "EASY" : "GOOD";
}
