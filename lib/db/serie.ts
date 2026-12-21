import { prisma } from "@/lib/db/client";
import type { AtomWhereInput } from "@/lib/db/generated/models";
import { lireFuseauUtilisateur } from "@/lib/db/reglages-du-compte";
import { serieEnCours, type EtatDeLaSerie } from "@/lib/domain/progression";

/** Les faits dont la série se déduit ; `lib/domain/progression.ts` tranche. */

/** Les mêmes pour écrire la série et pour la lire, sinon les deux se contrediraient. */
function enAttente(maintenant: Date) {
  return {
    uncertain: false,
    state: { not: "ARCHIVED" },
    // Comme pour être servable : sans question active, aucun rendez-vous manqué.
    variants: { some: { retiredAt: null } },
    due: { lte: maintenant },
  } satisfies AtomWhereInput;
}

/** `AAAA-MM-JJ` : la colonne est un jour civil, relu à minuit UTC. */
function jourRevise(lastReviewedOn: Date | null | undefined): string | null {
  return lastReviewedOn?.toISOString().slice(0, 10) ?? null;
}

export async function lireLesEcheancesEnAttente(userId: string, maintenant: Date): Promise<Date[]> {
  const atomes = await prisma.atom.findMany({
    where: { userId, ...enAttente(maintenant) },
    select: { due: true },
    // = `PLAFOND_PAYANT`, tout arriéré réel ; seule compte une échéance dans le trou.
    take: 500,
  });

  return atomes.map((atome) => atome.due);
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
    dernierJourRevise: jourRevise(stats?.lastReviewedOn),
    echeances,
  };
}

/** Le nombre à montrer, jamais `UserStats.currentStreak` seul. */
export async function lireLaSerieEnCours(userId: string, maintenant: Date): Promise<number> {
  return serieEnCours(maintenant, await lireLEtatDeLaSerie(userId, maintenant));
}

/**
 * Toutes les séries encore en cours, par compte ; une série perdue n'y est pas.
 * Deux requêtes quel que soit le nombre de comptes : la plus ancienne échéance
 * suffit à savoir si un rendez-vous a été manqué.
 */
export async function lireLesSeriesEnCours(maintenant: Date): Promise<Map<string, number>> {
  const [comptes, echeances] = await Promise.all([
    prisma.userStats.findMany({
      where: { currentStreak: { gt: 0 } },
      select: {
        userId: true,
        currentStreak: true,
        lastReviewedOn: true,
        user: { select: { settings: { select: { timezone: true } } } },
      },
    }),
    prisma.atom.groupBy({
      by: ["userId"],
      where: enAttente(maintenant),
      _min: { due: true },
    }),
  ]);

  const plusAncienne = new Map(echeances.map((ligne) => [ligne.userId, ligne._min.due]));
  const series = new Map<string, number>();

  for (const { userId, currentStreak, lastReviewedOn, user } of comptes) {
    // Impossible en principe : compte et réglages naissent dans une même transaction.
    if (!user.settings) continue;

    const echeance = plusAncienne.get(userId);
    const serie = serieEnCours(maintenant, {
      timezone: user.settings.timezone,
      currentStreak,
      dernierJourRevise: jourRevise(lastReviewedOn),
      echeances: echeance ? [echeance] : [],
    });

    if (serie > 0) series.set(userId, serie);
  }

  return series;
}
