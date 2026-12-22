import { prisma } from "@/lib/db/client";
import { ouvrirLeCompte } from "@/lib/db/ouverture-du-compte";
import { debutEnDate } from "@/lib/domain/periode-de-quota";
import { periodeDuCompte } from "@/lib/db/periode-du-compte";
import { PLAFOND_GRATUIT } from "@/lib/domain/plafond-du-plan";
import { conceptsOrdinaires, type ConceptPose } from "./contenus";
import { CONCEPTS_PIEGES, TEXTE_PIEGE } from "./contenus-pieges";
import { deposerDansTousLesEtats } from "./depots-de-chaque-etat";
import { EMAIL_D_ADMINISTRATION } from "./environnement";

/** Un compte par situation : chaque écran se visite dans chacune de celles qui le changent. */

const FUSEAU = "Europe/Paris";
const HEURE_MS = 60 * 60 * 1000;
export const JOUR_MS = 24 * HEURE_MS;

export async function ouvrirUnCompte(id: string, email = `${id}@ecrans.test`): Promise<string> {
  await prisma.user.create({ data: { id, email, name: "Visiteur", emailVerified: true } });
  await ouvrirLeCompte(id, FUSEAU, "FR");

  return id;
}

/** Un dépôt prêt, dont les concepts sont dus depuis `retardEnJours`. */
export async function deposerDesConcepts(
  userId: string,
  concepts: readonly ConceptPose[],
  { texte = "Ce que j'ai lu ce matin.", retardEnJours = 0, dejaVus = false } = {},
): Promise<void> {
  const echeance = new Date(Date.now() - retardEnJours * JOUR_MS - HEURE_MS);
  const { id: inputId } = await prisma.input.create({
    data: { userId, rawContent: texte, sourceType: "TEXT", status: "READY", nature: "FACTUEL" },
    select: { id: true },
  });

  for (const { concept, tags, question, secours } of concepts) {
    await prisma.atom.create({
      data: {
        inputId,
        userId,
        concept,
        tags,
        due: echeance,
        ...(dejaVus
          ? {
              state: "REVIEWING",
              fsrsState: "REVIEW",
              stability: 9,
              difficulty: 5,
              reps: 3,
              scheduledDays: 9,
              lastReview: new Date(echeance.getTime() - 9 * JOUR_MS),
            }
          : {}),
        variants: {
          create: [question, ...(secours ? [secours] : [])].map((posee) => ({
            facet: "RECOGNITION" as const,
            ...posee,
          })),
        },
      },
    });
  }
}

async function revenirApresUneAbsence(): Promise<void> {
  const id = await ouvrirUnCompte("absent");
  const jour = new Date(new Date(Date.now() - 40 * JOUR_MS).toISOString().slice(0, 10));

  await deposerDesConcepts(id, conceptsOrdinaires(90), { retardEnJours: 31, dejaVus: true });
  await prisma.userStats.update({
    where: { userId: id },
    data: {
      xp: 2480,
      level: 6,
      currentStreak: 23,
      longestStreak: 23,
      lastReviewedOn: jour,
      backlogSince: new Date(jour.getTime() + 9 * JOUR_MS),
    },
  });
}

async function epuiserLeMois(): Promise<void> {
  const id = await ouvrirUnCompte("plafond");
  const periode = await periodeDuCompte(id, FUSEAU);

  await deposerDesConcepts(id, conceptsOrdinaires(3));
  await prisma.monthlyUsage.create({
    data: {
      userId: id,
      periodStart: debutEnDate(periode),
      concepts: PLAFOND_GRATUIT,
      deposits: 20,
    },
  });
}

async function sAbonner(): Promise<void> {
  const id = await ouvrirUnCompte("abonne");

  await deposerDesConcepts(id, conceptsOrdinaires(4));
  await prisma.subscription.create({
    data: {
      userId: id,
      plan: "ANNUEL",
      currentPeriodEnd: new Date(Date.now() + 200 * JOUR_MS),
      cancelAtPeriodEnd: true,
    },
  });
}

export async function preparerLesComptes(): Promise<void> {
  await ouvrirUnCompte("vide");
  await deposerDesConcepts(await ouvrirUnCompte("debutant"), conceptsOrdinaires(6));
  await deposerDesConcepts(await ouvrirUnCompte("pieges"), CONCEPTS_PIEGES, { texte: TEXTE_PIEGE });
  await deposerDansTousLesEtats(await ouvrirUnCompte("etats"));
  await revenirApresUneAbsence();
  await epuiserLeMois();
  await sAbonner();
  await ouvrirUnCompte("administrateur", EMAIL_D_ADMINISTRATION);
}
