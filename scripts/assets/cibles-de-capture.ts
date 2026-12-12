import { prisma } from "@/lib/db/client";
import type { Langue } from "@/lib/db/types";
import { optionsDUnQCM, texteATrouServi } from "@/lib/db/question-servie";
import { ID_DE_DEMONSTRATION } from "@/prisma/seed/compte-de-demonstration";
import { lireFigeDAssets } from "@/scripts/assets/fige";

/**
 * Ce que les captures visent en base : les dépôts du compte de démo rattachés à
 * leur sujet, et pour chacun une question par format, toujours choisie parmi
 * les vraies questions générées.
 */

export type DepotDeDemo = {
  id: string;
  cle: string;
  titre: string;
  langue: Langue;
};

/** Les dépôts seedés, appariés aux sujets du figé par leur texte. */
export async function depotsDeDemo(): Promise<DepotDeDemo[]> {
  const fige = lireFigeDAssets();
  const inputs = await prisma.input.findMany({
    where: { userId: ID_DE_DEMONSTRATION, status: "READY" },
    select: { id: true, rawContent: true, extractedText: true, langue: true },
    orderBy: { createdAt: "asc" },
  });

  const cibles: DepotDeDemo[] = [];

  for (const depot of fige) {
    const input = inputs.find(
      (entree) => entree.rawContent === depot.texte || entree.extractedText === depot.texte,
    );

    if (input) {
      cibles.push({ id: input.id, cle: depot.cle, titre: depot.titre, langue: input.langue });
    }
  }

  return cibles;
}

/** Les questions d'un format, de la plus compacte à la plus longue. */
export type CibleDeFormat = { format: string; variantIds: string[] };

/** Peut-on servir ce format proprement, avec la charge qu'on a en base ? */
function servable(format: string, payload: unknown, answerKey: string): boolean {
  if (answerKey.trim().length === 0) return false;
  if (format === "MCQ") return optionsDUnQCM("MCQ", payload) !== null;
  if (format === "CLOZE") return texteATrouServi("CLOZE", payload) !== null;

  return true;
}

/** En dessous, un énoncé ne dit pas assez de quoi il parle pour une capture. */
const ENONCE_MINIMUM = 30;

/** Un énoncé qui s'appuie sur ses options ne se comprend pas d'un coup d'œil. */
const RENVOIE_AUX_OPTIONS = /propositions suivantes|of the following/i;

/**
 * Les questions d'un dépôt par format, les plus compactes d'abord (énoncé,
 * options, réponse et correction comptés ensemble). La longueur n'est qu'un
 * ordre d'essai : c'est la capture qui mesure si l'écran répondu tient.
 */
export async function variantesParFormat(inputId: string): Promise<CibleDeFormat[]> {
  const variants = await prisma.variant.findMany({
    where: { atom: { userId: ID_DE_DEMONSTRATION, inputId }, retiredAt: null },
    select: { id: true, format: true, question: true, answerKey: true, payload: true },
    orderBy: { id: "asc" },
  });

  const parFormat = new Map<string, { id: string; longueur: number }[]>();

  for (const v of variants) {
    if (!servable(v.format, v.payload, v.answerKey)) continue;

    if (v.question.length < ENONCE_MINIMUM || RENVOIE_AUX_OPTIONS.test(v.question)) continue;

    const longueur =
      v.question.length + v.answerKey.length + JSON.stringify(v.payload ?? "").length;

    parFormat.set(v.format, [...(parFormat.get(v.format) ?? []), { id: v.id, longueur }]);
  }

  return [...parFormat.entries()].map(([format, questions]) => ({
    format,
    variantIds: questions.sort((a, b) => a.longueur - b.longueur).map((question) => question.id),
  }));
}
