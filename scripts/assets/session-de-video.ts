import { prisma } from "@/lib/db/client";
import { lireSessionDuJour } from "@/lib/db/session-du-jour";
import { ID_DE_DEMONSTRATION } from "@/prisma/seed/compte-de-demonstration";
import type { Sujet } from "@/scripts/assets/sujets";

/**
 * La session filmée s'ouvre sur deux questions choisies : le vrai ou faux de la
 * slide, puis un texte à trou. C'est l'application qui compose sa journée ; le
 * seed place ces deux concepts en tête, et on retire ici, sur le seul compte de
 * démo, leurs autres formulations.
 */

type SessionDeVideo = {
  /** La bonne réponse du vrai ou faux. */
  estVraie: boolean;
  /** L'ordre des deux questions est celui de l'application, qui alterne les sujets. */
  vraiFauxDAbord: boolean;
};

export async function composerLaSession(sujet: Sujet, inputId: string): Promise<SessionDeVideo> {
  const duDepot = { atom: { inputId, userId: ID_DE_DEMONSTRATION } };
  const [vraiFaux, trou] = await Promise.all([
    prisma.variant.findFirst({ where: { ...duDepot, question: sujet.vraiFauxDeVideo } }),
    prisma.variant.findFirst({
      where: { ...duDepot, payload: { path: ["sentence"], equals: sujet.trouDeVideo.phrase } },
    }),
  ]);

  if (!vraiFaux || !trou) throw new Error(`${sujet.cle} : question de vidéo absente du figé.`);
  if (vraiFaux.atomId === trou.atomId) throw new Error(`${sujet.cle} : deux fois le même concept.`);

  await prisma.variant.updateMany({
    where: {
      atomId: { in: [vraiFaux.atomId, trou.atomId] },
      id: { notIn: [vraiFaux.id, trou.id] },
    },
    data: { retiredAt: new Date() },
  });

  const { questions } = await lireSessionDuJour(ID_DE_DEMONSTRATION);

  const enTete = questions.slice(0, 2).map((question) => question.variantId);

  if (!enTete.includes(vraiFaux.id) || !enTete.includes(trou.id)) {
    const servies = questions.slice(0, 3).map((question) => question.question);

    throw new Error(
      `${sujet.cle} : la session s'ouvre sur d'autres questions : ${servies.join(" / ")}`,
    );
  }

  return {
    estVraie: JSON.stringify(vraiFaux.payload).includes("true"),
    vraiFauxDAbord: enTete[0] === vraiFaux.id,
  };
}
