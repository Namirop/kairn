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

export type CibleDeFormat = { format: string; variantId: string };

/** Peut-on servir ce format proprement, avec la charge qu'on a en base ? */
function servable(format: string, payload: unknown, answerKey: string): boolean {
  if (answerKey.trim().length === 0) return false;
  if (format === "MCQ") return optionsDUnQCM("MCQ", payload) !== null;
  if (format === "CLOZE") return texteATrouServi("CLOZE", payload) !== null;

  return true;
}

/** En dessous, un énoncé ne dit pas assez de quoi il parle pour une capture. */
const ENONCE_MINIMUM = 30;

/**
 * Une question par format, prise dans un dépôt : la plus compacte (énoncé,
 * options, réponse et correction comptés ensemble), pour qu'une fois répondue
 * elle tienne entière dans l'écran du téléphone.
 */
export async function variantesParFormat(inputId: string): Promise<CibleDeFormat[]> {
  const variants = await prisma.variant.findMany({
    where: { atom: { userId: ID_DE_DEMONSTRATION, inputId }, retiredAt: null },
    select: { id: true, format: true, question: true, answerKey: true, payload: true },
    orderBy: { id: "asc" },
  });

  const meilleur = new Map<string, { id: string; ecart: number }>();

  for (const v of variants) {
    if (!servable(v.format, v.payload, v.answerKey)) continue;

    if (v.question.length < ENONCE_MINIMUM) continue;

    const ecart = v.question.length + v.answerKey.length + JSON.stringify(v.payload ?? "").length;
    const actuel = meilleur.get(v.format);

    if (!actuel || ecart < actuel.ecart) meilleur.set(v.format, { id: v.id, ecart });
  }

  return [...meilleur.entries()].map(([format, { id }]) => ({ format, variantId: id }));
}
