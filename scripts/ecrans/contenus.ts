import { z } from "zod";
import { VariantFormat } from "@/lib/db/types";
import fige from "@/scripts/assets/fige/demo.json";

/** Les contenus ordinaires des comptes : les vraies sorties figées de la démo. */

export type QuestionPosee = {
  format: VariantFormat;
  question: string;
  answerKey: string;
  payload?: { [cle: string]: string | number | boolean | string[] };
};

export type ConceptPose = {
  concept: string;
  tags: string[];
  question: QuestionPosee;
  /** Une seconde question saine, quand la première est cassée exprès. */
  secours?: QuestionPosee;
};

type VariantFige = (typeof fige)["depots"][number]["concepts"][number]["variants"][number];

const FORMAT = z.enum(VariantFormat);

function payload(variant: VariantFige): QuestionPosee["payload"] {
  if (variant.options && variant.correctIndex !== null) {
    return { options: variant.options, correctIndex: variant.correctIndex };
  }
  if (variant.cloze) {
    const { sentence, accepted, leurres } = variant.cloze;

    return { sentence, accepted, leurres };
  }

  return variant.estVraie === null ? undefined : { expected: variant.estVraie };
}

const TOUS: readonly ConceptPose[] = fige.depots.flatMap((depot) =>
  depot.concepts.flatMap(({ concept, tags, variants }) =>
    variants.map((variant) => ({
      concept,
      tags,
      question: {
        format: FORMAT.parse(variant.format),
        question: variant.question,
        answerKey: variant.answerKey,
        payload: payload(variant),
      },
    })),
  ),
);

/** Un concept de chaque format d'abord, puis les suivants : une session courte les montre tous. */
export function conceptsOrdinaires(nombre: number): ConceptPose[] {
  const parFormat = Object.values(VariantFormat).map((format) =>
    TOUS.filter(({ question }) => question.format === format),
  );
  const plusLong = Math.max(...parFormat.map((liste) => liste.length));
  const alternes = Array.from({ length: plusLong }, (_, rang) =>
    parFormat.flatMap((liste) => liste[rang] ?? []),
  ).flat();

  return Array.from({ length: nombre }, (_, rang) => alternes[rang % alternes.length]).flatMap(
    (concept) => concept ?? [],
  );
}
