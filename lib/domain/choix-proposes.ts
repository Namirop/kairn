import { aplati } from "./texte-aplati";

/**
 * Les choix d'un vrai ou faux, qui n'a pas d'options en base. Le booléen du
 * `payload` fait foi ; le verdict en tête de la réponse-étalon n'est qu'un repli
 * pour d'anciennes lignes, le prompt l'interdisant à cette place.
 */

/** Sans langue : l'écran l'écrit dans celle de l'interface, par `optionsEcrites`. */
export type Verdict = "VRAI" | "FAUX";

export type ChoixProposes = {
  options: string[];
  correctIndex: number;
};

/** L'ordre est fixe : l'affirmation d'abord, comme on lit la question. */
export const VERDICTS: readonly Verdict[] = ["VRAI", "FAUX"];

/**
 * Suivi d'un mot, le verdict anglais est un adjectif (« True north », « False
 * friends ») : il ne dit rien de l'affirmation, et une question ouverte vaut
 * mieux qu'une bonne réponse fausse.
 */
const VERDICT_EN_TETE: Record<Verdict, RegExp> = {
  VRAI: /^(?:vrai(?![a-z])|true(?!\s*[a-z]|-[a-z]))/,
  FAUX: /^(?:faux(?![a-z])|false(?!\s*[a-z]|-[a-z]))/,
};

const MOTS_DU_VERDICT: Record<Verdict, readonly string[]> = {
  VRAI: ["vrai", "true"],
  FAUX: ["faux", "false"],
};

function verdictEnTete(answerKey: string): Verdict | null {
  const debut = aplati(answerKey).replace(/^[^a-z]+/, "");

  return VERDICTS.find((verdict) => VERDICT_EN_TETE[verdict].test(debut)) ?? null;
}

/** `null` si rien ne dit le bon : la question passe en format ouvert, où la personne juge. */
export function choixDUnVraiOuFaux(attendu: unknown, answerKey: string): ChoixProposes | null {
  const verdict =
    typeof attendu === "boolean" ? (attendu ? "VRAI" : "FAUX") : verdictEnTete(answerKey);

  if (verdict === null) return null;

  return { options: [...VERDICTS], correctIndex: VERDICTS.indexOf(verdict) };
}

/** Les options telles qu'on les lit : les verdicts prennent les mots de l'interface. */
export function optionsEcrites(
  question: { format: string; options: string[] | null },
  mots: Record<Verdict, string>,
): string[] | null {
  if (question.options === null || question.format !== "TRUE_FALSE") return question.options;

  return VERDICTS.map((verdict) => mots[verdict]);
}

/**
 * Les mots qui diraient la bonne option. Un verdict les donne dans les deux
 * langues : une étiquette « false » trahit autant que « faux ».
 */
export function motsDeLaBonneOption(format: string, choix: ChoixProposes): string[] {
  if (format !== "TRUE_FALSE") {
    return choix.options.filter((_, rang) => rang === choix.correctIndex);
  }

  const verdict = VERDICTS[choix.correctIndex];

  return verdict ? [...MOTS_DU_VERDICT[verdict]] : [];
}
