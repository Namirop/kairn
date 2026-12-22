import { prisma } from "@/lib/db/client";
import { enregistrerEntrainement, lireTourDentrainement } from "@/lib/db/entrainement";
import { court } from "./anomalies";
import { repondre } from "./reponses";
import { compterUnGeste, type BilanDeRevision } from "./revisions";
import type { Utilisateur } from "./utilisateur";

/** L'entraînement libre, et la preuve qu'il n'a rien déplacé de la mémoire. */

/** Un concept entraîné a déjà été vu : on répond à la vitesse d'un troisième passage. */
const PASSAGES_DEJA_FAITS = 2;

const PLANIFICATION = {
  id: true,
  due: true,
  stability: true,
  difficulty: true,
  scheduledDays: true,
  reps: true,
  state: true,
  lastReview: true,
} as const;

export async function sEntrainer(
  utilisateur: Utilisateur,
  tours: number,
): Promise<BilanDeRevision> {
  const { id, temps, livre, tirage } = utilisateur;
  const lirePlanification = () =>
    prisma.atom.findMany({ where: { userId: id }, orderBy: { id: "asc" }, select: PLANIFICATION });
  const avant = JSON.stringify(await lirePlanification());
  const bilan: BilanDeRevision = {
    servies: 0,
    justes: 0,
    ratees: 0,
    signalee: false,
    maitrisee: false,
    anomalies: [],
  };

  for (let tour = 0; tour < tours; tour += 1) {
    for (const question of await lireTourDentrainement(id)) {
      const { note, tempsMs } = repondre(question, PASSAGES_DEJA_FAITS, tirage);

      await temps.passer(tempsMs);
      await compterUnGeste(utilisateur);

      const ecrit = await enregistrerEntrainement({
        userId: id,
        atomId: question.atomId,
        variantId: question.variantId,
        note,
        tempsMs,
      });

      if (!ecrit) throw new Error(`Entraînement refusé : ${court(question.concept)}`);

      livre.noterLePassage(
        {
          atomId: question.atomId,
          facette: question.facet,
          note,
          mode: "TRAINING",
          instant: temps.maintenant,
          jour: utilisateur.jour,
          maitrise: false,
        },
        false,
      );
      bilan.servies += 1;
      if (note === "AGAIN") bilan.ratees += 1;
      else bilan.justes += 1;
    }
  }

  if (JSON.stringify(await lirePlanification()) !== avant) {
    bilan.anomalies.push({
      gravite: "grave",
      regle: "L'entraînement ne déplace rien de la mémoire",
      sujet: `entraînement du ${utilisateur.jour}`,
      detail: "une échéance ou un état a bougé",
    });
  }

  return bilan;
}
