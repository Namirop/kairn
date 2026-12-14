import { prisma } from "@/lib/db/client";

/** Tout ce que la base dit du compte, en une lecture : les contrôles n'en font aucune. */
export async function lireLEtat(userId: string) {
  const [depots, concepts, jobs, compteurs, mois, jours, emails] = await Promise.all([
    prisma.input.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, rawContent: true, status: true, createdAt: true, imageData: true },
    }),
    prisma.atom.findMany({
      where: { userId },
      orderBy: { id: "asc" },
      select: {
        id: true,
        inputId: true,
        concept: true,
        uncertain: true,
        state: true,
        due: true,
        stability: true,
        difficulty: true,
        scheduledDays: true,
        reps: true,
        lapses: true,
        lastReview: true,
        archivedByUser: true,
        createdAt: true,
        variants: { select: { id: true, facet: true, retiredAt: true } },
        reviews: {
          orderBy: { reviewedAt: "asc" },
          select: { rating: true, mode: true, reviewedAt: true, selfMastered: true },
        },
      },
    }),
    prisma.generationJob.findMany({
      where: { input: { userId } },
      select: {
        inputId: true,
        kind: true,
        status: true,
        createdAt: true,
        notBefore: true,
        atomIds: true,
        lastError: true,
      },
    }),
    prisma.userStats.findUniqueOrThrow({ where: { userId } }),
    prisma.monthlyUsage.findMany({ where: { userId }, orderBy: { periodStart: "asc" } }),
    prisma.dailyUsage.findMany({ where: { userId }, orderBy: { day: "asc" } }),
    prisma.emailDelivery.findMany({ where: { userId }, orderBy: { sentAt: "asc" } }),
  ]);

  return { depots, concepts, jobs, compteurs, mois, jours, emails };
}

export type EtatEnBase = Awaited<ReturnType<typeof lireLEtat>>;
export type ConceptEnBase = EtatEnBase["concepts"][number];

/** Peut passer en session : ni douteux, ni dépourvu de question. */
export function estRevisable(concept: ConceptEnBase): boolean {
  return !concept.uncertain && concept.variants.some((variante) => variante.retiredAt === null);
}
