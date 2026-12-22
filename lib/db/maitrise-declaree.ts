import { prisma } from "@/lib/db/client";
import { recompterLesPierres } from "@/lib/db/pierres-du-cairn";
import { dansTroisMois } from "@/lib/db/revision";
import {
  compterReussitesConsecutives,
  etatApresRevision,
  JOURS_AVANT_ARCHIVAGE,
} from "@/lib/domain/etat-maitrise";

/** L'état ne regarde que les trois derniers passages ; dix laissent de la marge. */
const PASSAGES_RELUS = 10;

/**
 * « Je maîtrise ça » sur une réponse déjà écrite : une question à choix part au
 * premier clic. Le geste complète ce passage ; en écrire un second compterait
 * deux fois la réponse, dans la mémoire comme dans l'XP. `false` si le concept
 * n'est pas le sien, ou si la question n'est pas celle de son dernier passage.
 */
export async function declarerLaMaitrise(
  { userId, atomId, variantId }: { userId: string; atomId: string; variantId: string },
  maintenant: Date = new Date(),
): Promise<boolean> {
  const atome = await prisma.atom.findFirst({
    where: { id: atomId, userId },
    select: {
      reviews: {
        where: { mode: "SESSION" },
        orderBy: { reviewedAt: "desc" },
        take: PASSAGES_RELUS,
        select: { id: true, variantId: true, rating: true },
      },
    },
  });

  const dernier = atome?.reviews[0];

  if (!atome || dernier?.variantId !== variantId) return false;

  const notes = [...atome.reviews].reverse().map((passage) => passage.rating);

  await prisma.$transaction([
    prisma.review.update({ where: { id: dernier.id }, data: { selfMastered: true } }),
    prisma.atom.update({
      where: { id: atomId },
      data: {
        due: dansTroisMois(maintenant),
        archivedAt: maintenant,
        archivedByUser: true,
        state: etatApresRevision(JOURS_AVANT_ARCHIVAGE, compterReussitesConsecutives(notes), true),
      },
    }),
  ]);

  await recompterLesPierres(userId);

  return true;
}
