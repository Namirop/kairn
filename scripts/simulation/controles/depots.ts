import type { Anomalie } from "../anomalies";
import { court } from "../anomalies";
import type { EtatEnBase } from "../etat-en-base";
import type { Livre } from "../livre";

/** Rien de déposé ne se perd, et aucun dépôt n'annonce un travail qui n'aura pas lieu. */

const JOUR_MS = 24 * 60 * 60 * 1000;
const FACETTES_PAR_CONCEPT = 4;

export function controlerLesDepots(etat: EtatEnBase, livre: Livre, maintenant: Date): Anomalie[] {
  const anomalies: Anomalie[] = [];
  const parId = new Map(etat.depots.map((depot) => [depot.id, depot]));

  for (const attendu of livre.depots) {
    const depot = parId.get(attendu.inputId);

    if (!depot) {
      anomalies.push({
        regle: "Un dépôt accepté reste en base",
        gravite: "grave",
        sujet: attendu.jour,
        detail: "absent de la base",
      });
      continue;
    }

    const sujet = court(depot.rawContent) || "capture";
    const jobs = etat.jobs.filter((job) => job.inputId === depot.id);
    const enRoute = jobs.some((job) => job.status === "QUEUED" || job.status === "RUNNING");

    if (depot.imageData !== null && depot.status !== "PENDING" && depot.status !== "PROCESSING") {
      anomalies.push({
        regle: "Une capture lue s'efface",
        gravite: "grave",
        sujet,
        detail: "les octets de l'image sont encore en base",
      });
    }

    if (!enRoute && depot.status !== attendu.statutAttendu) {
      anomalies.push({
        regle: "Un dépôt traité finit dans l'état prévu",
        gravite: "grave",
        sujet,
        detail: `${depot.status} au lieu de ${attendu.statutAttendu}`,
      });
    }
  }

  return [...anomalies, ...controlerLaFile(etat, maintenant), ...controlerLesQuestions(etat)];
}

function controlerLaFile(etat: EtatEnBase, maintenant: Date): Anomalie[] {
  return etat.jobs.flatMap((job): Anomalie[] => {
    const depuis = maintenant.getTime() - (job.notBefore ?? job.createdAt).getTime();
    const sujet = `${job.kind} du ${job.createdAt.toISOString().slice(0, 10)}`;

    if (job.status === "FAILED") {
      return [
        {
          regle: "Aucun travail n'échoue avec un modèle qui répond",
          gravite: "grave",
          sujet,
          detail: job.lastError ?? "sans motif",
        },
      ];
    }

    if ((job.status === "QUEUED" || job.status === "RUNNING") && depuis > JOUR_MS) {
      return [
        {
          regle: "Aucun travail n'attend plus d'un jour",
          gravite: "grave",
          sujet,
          detail: `${job.status} depuis ${Math.floor(depuis / JOUR_MS)} jours`,
        },
      ];
    }

    return [];
  });
}

function controlerLesQuestions(etat: EtatEnBase): Anomalie[] {
  const attendus = new Set(
    etat.jobs
      .filter((job) => job.status === "QUEUED" || job.status === "RUNNING")
      .flatMap((job) => job.atomIds),
  );

  return etat.concepts.flatMap((concept): Anomalie[] => {
    const actives = concept.variants.filter((variante) => variante.retiredAt === null).length;

    if (actives > FACETTES_PAR_CONCEPT) {
      return [
        {
          regle: "Un concept porte un seul jeu de questions",
          gravite: "moyenne",
          sujet: court(concept.concept),
          detail: `${actives} questions actives`,
        },
      ];
    }

    if (actives === 0 && !concept.uncertain && !attendus.has(concept.id)) {
      return [
        {
          regle: "Un concept sûr a des questions, ou un travail qui les écrit",
          gravite: "grave",
          sujet: court(concept.concept),
          detail: "aucune question, aucun travail en file : il ne reviendra jamais",
        },
      ];
    }

    return [];
  });
}
