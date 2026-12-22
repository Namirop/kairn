import { reclamerSignalDeMaitrise } from "@/lib/db/carte-de-maitrise";
import { prisma } from "@/lib/db/client";
import { prendreUnGeste } from "@/lib/db/limite-de-gestes";
import type { QuestionServie } from "@/lib/db/question-servie";
import { declarerLaMaitrise } from "@/lib/db/maitrise-declaree";
import { marquerEspacementVu } from "@/lib/db/reglages-du-compte";
import { enregistrerRevision } from "@/lib/db/revision";
import type { ReviewRating } from "@/lib/db/types";
import { compterDusDemain, lireSessionDuJour } from "@/lib/db/session-du-jour";
import { signalerUneQuestion } from "@/lib/db/signalement";
import { lireTableauDeBord } from "@/lib/db/tableau-de-bord";
import { jourLocal } from "@/lib/domain/jour-local";
import { court, type Anomalie } from "./anomalies";
import { controlerLaFin, controlerLOuverture } from "./controles/session";
import { lireLEtat } from "./etat-en-base";
import { entier } from "./hasard";
import { repondre } from "./reponses";
import type { Utilisateur } from "./utilisateur";

/**
 * La session, par les fonctions que les actions de l'écran appellent, dans le
 * même ordre. Les actions elles-mêmes demandent une requête : elles reviennent
 * au parcours dans le navigateur.
 */

export type BilanDeRevision = {
  servies: number;
  justes: number;
  ratees: number;
  anomalies: Anomalie[];
  /** Les gestes attendus par le profil et faits au passage. */
  signalee: boolean;
  maitrisee: boolean;
};

/** Les gestes que le profil a demandés, à faire sur la prochaine question qui s'y prête. */
export type Intentions = { maitriser: "la question" | "la réponse" | null; signaler: boolean };

/** Le décompte de débit que chaque action de l'écran fait avant d'écrire. */
export async function compterUnGeste(utilisateur: Utilisateur): Promise<void> {
  if (!(await prendreUnGeste(utilisateur.id, utilisateur.profil.fuseau))) {
    throw new Error(`Geste refusé par la limite de débit le ${utilisateur.jour}.`);
  }
}

export async function reviser(
  utilisateur: Utilisateur,
  part: number,
  intentions: Intentions,
): Promise<BilanDeRevision> {
  const { id, temps, livre, profil } = utilisateur;
  const etat = await lireLEtat(id);
  const tableau = await lireTableauDeBord(id);
  const session = await lireSessionDuJour(id);
  const jourDOuverture = utilisateur.jour;
  const bilan: BilanDeRevision = {
    servies: 0,
    justes: 0,
    ratees: 0,
    signalee: false,
    maitrisee: false,
    anomalies: controlerLOuverture({
      session,
      tableau,
      etat,
      livre,
      maintenant: temps.maintenant,
      fuseau: profil.fuseau,
      plafond: profil.plafond,
    }),
  };
  const aPoser = session.questions.slice(0, Math.ceil(session.questions.length * part));
  const signaux: string[] = [];

  for (const question of aPoser) {
    if (intentions.signaler && !bilan.signalee) {
      await compterUnGeste(utilisateur);
      bilan.signalee = await signalerUneQuestion({
        userId: id,
        variantId: question.variantId,
        motif: "INCOMPREHENSIBLE",
        commentaire: null,
      });
    }

    const maitrise =
      intentions.maitriser !== null &&
      !bilan.maitrisee &&
      livre.sessionsDe(question.atomId).length > 1 &&
      (intentions.maitriser === "la question" || question.options !== null);

    // Un format à choix part dès le clic : le bouton vient donc après un passage écrit.
    const apresCoup = maitrise && intentions.maitriser === "la réponse";
    const impose = apresCoup
      ? ({ note: "GOOD", maitrise: false } as const)
      : // La note que le bouton envoie, quelle que soit la réponse.
        ({ note: "EASY", maitrise } as const);

    const passage = await passerUneQuestion(utilisateur, question, maitrise ? impose : null);

    if (apresCoup) await declarerApresCoup(utilisateur, question);

    bilan.servies += 1;
    if (passage.note === "AGAIN") bilan.ratees += 1;
    else bilan.justes += 1;
    if (maitrise) bilan.maitrisee = true;
    if (passage.signal) signaux.push(question.atomId);
  }

  if (part === 1 && aPoser.length > 0) {
    await compterDusDemain(id);
    await marquerEspacementVu(id);
    if (signaux.length > 0) await reclamerSignalDeMaitrise(id, signaux);

    // Finie après minuit, la session suivante est celle d'un autre jour.
    if (utilisateur.jour === jourDOuverture) {
      const faits = livre.passages.filter(
        ({ mode, jour }) => mode === "SESSION" && jour === jourDOuverture,
      ).length;

      bilan.anomalies.push(
        ...controlerLaFin(await lireSessionDuJour(id), faits, profil.plafond, jourDOuverture),
      );
    }
  }

  return bilan;
}

async function declarerApresCoup(
  utilisateur: Utilisateur,
  { atomId, variantId, concept }: QuestionServie,
): Promise<void> {
  await compterUnGeste(utilisateur);

  if (!(await declarerLaMaitrise({ userId: utilisateur.id, atomId, variantId }))) {
    throw new Error(`Maîtrise refusée : ${court(concept)}`);
  }

  utilisateur.livre.noterLaMaitrise(atomId);
}

async function passerUneQuestion(
  utilisateur: Utilisateur,
  question: QuestionServie,
  impose: { note: ReviewRating; maitrise: boolean } | null,
): Promise<{ note: ReviewRating; signal: boolean }> {
  const { id, temps, livre, tirage } = utilisateur;
  const reponse = repondre(question, livre.sessionsDe(question.atomId).length, tirage);
  const { note, maitrise } = impose ?? { note: reponse.note, maitrise: false };

  await temps.passer(reponse.tempsMs);
  await compterUnGeste(utilisateur);

  const rendezVousManque = await aManqueUnRendezVous(utilisateur, question.atomId);
  const resultat = await enregistrerRevision({
    userId: id,
    atomId: question.atomId,
    variantId: question.variantId,
    note,
    tempsMs: reponse.tempsMs,
    maitrise,
  });

  if (!resultat) throw new Error(`Passage refusé : ${court(question.concept)}`);

  livre.noterLePassage(
    {
      atomId: question.atomId,
      facette: question.facet,
      note,
      mode: "SESSION",
      instant: temps.maintenant,
      jour: utilisateur.jour,
      maitrise,
    },
    rendezVousManque,
  );
  await temps.passer(entier(tirage, 2_000, 9_000));

  return { note, signal: resultat.signal !== null };
}

/** Un jour sauté alors qu'un concept attendait : c'est ce qui casse la série. */
async function aManqueUnRendezVous(
  { id, livre, temps, jour, profil }: Utilisateur,
  atomId: string,
): Promise<boolean> {
  if (livre.joursSautes(jour) === 0) return false;

  const enAttente = await prisma.atom.findMany({
    where: {
      userId: id,
      OR: [
        { id: atomId },
        {
          uncertain: false,
          state: { not: "ARCHIVED" },
          due: { lte: temps.maintenant },
          variants: { some: { retiredAt: null } },
        },
      ],
    },
    select: { due: true },
  });

  return enAttente.some(({ due }) => jourLocal(due, profil.fuseau) < jour);
}
