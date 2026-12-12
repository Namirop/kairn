import { useTranslations } from "next-intl";
import type { QuestionServie } from "@/lib/db/question-servie";
import { optionsEcrites } from "@/lib/domain/choix-proposes";

/** La question, ses choix dans la langue de l'interface : un vrai ou faux arrive sans langue. */
export function useQuestionEcrite(question: QuestionServie): QuestionServie {
  const t = useTranslations("revision.question.vraiOuFaux");

  return {
    ...question,
    options: optionsEcrites(question, { VRAI: t("VRAI"), FAUX: t("FAUX") }),
  };
}
