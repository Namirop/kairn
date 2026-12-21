import { prisma } from "@/lib/db/client";
import { lireFuseauUtilisateur } from "@/lib/db/reglages-du-compte";
import { serieEnCours, type EtatDeLaSerie } from "@/lib/domain/progression";

/** Les faits dont la série se déduit ; `lib/domain/progression.ts` tranche. */

/** Les mêmes pour écrire la série et pour la lire, sinon les deux se contrediraient. */
export async function lireLesEcheancesEnAttente(userId: string, maintenant: Date): Promise<Date[]> {
  const enAttente = await prisma.atom.findMany({
    where: {
      userId,
      uncertain: false,
      state: { not: "ARCHIVED" },
      // Comme pour être servable : sans question active, aucun rendez-vous manqué.
      variants: { some: { retiredAt: null } },
      due: { lte: maintenant },
    },
    select: { due: true },
    // = `PLAFOND_PAYANT`, tout arriéré réel ; seule compte une échéance dans le trou.
    take: 500,
  });

  return enAttente.map((atome) => atome.due);
}

export async function lireLEtatDeLaSerie(userId: string, maintenant: Date): Promise<EtatDeLaSerie> {
  const [timezone, stats, echeances] = await Promise.all([
    lireFuseauUtilisateur(userId),
    prisma.userStats.findUnique({
      where: { userId },
      select: { currentStreak: true, lastReviewedOn: true },
    }),
    lireLesEcheancesEnAttente(userId, maintenant),
  ]);

  return {
    timezone,
    currentStreak: stats?.currentStreak ?? 0,
    dernierJourRevise: stats?.lastReviewedOn?.toISOString().slice(0, 10) ?? null,
    echeances,
  };
}

/** Le nombre à montrer, jamais `UserStats.currentStreak` seul. */
export async function lireLaSerieEnCours(userId: string, maintenant: Date): Promise<number> {
  return serieEnCours(maintenant, await lireLEtatDeLaSerie(userId, maintenant));
}
