import type { AtomState, ReviewRating } from "@/lib/db/types";
import { compterReussitesConsecutives, etatApresRevision } from "@/lib/domain/etat-maitrise";
import type {
  AtomDuCorpus,
  InputDuCorpus,
  ReviewDuCorpus,
  VariantDuCorpus,
} from "@/prisma/seed/types-du-corpus";
import { rejouer } from "@/prisma/seed/rejeu";
import type { DepotDAssets, VariantDAssets } from "@/scripts/assets/fige";
import { langueDuDepot } from "@/scripts/evaluation/corpus";

/**
 * Transforme le figé d'assets en corpus de seed pour le compte de
 * démonstration, avec un historique de révisions simulé.
 *
 * L'état de l'Atom n'est jamais posé à la main : l'historique est rejoué par
 * ts-fsrs et l'état dérivé par `etatApresRevision`, donc un concept n'est
 * consolidé que s'il l'aurait vraiment été. Les vieux dépôts portent les
 * concepts mûrs, et les jours récents sont couverts un à un pour que la série
 * soit continue.
 */

type Famille = "CONSOLIDE" | "REVISION" | "APPRENTISSAGE";
/** Les familles tournent d'un concept au suivant ; `recents[i]` est son dernier passage, en jours. */
type ProfilSujet = { familles: Famille[]; anchor: number; recents: number[]; archiver?: number };

/**
 * Chaque série de captures sème un seul dépôt : ses concepts mêlent les trois
 * familles, pour que le même dépôt pose des pierres au cairn et remplisse la
 * session du jour. Les passages récents couvrent chaque jour des deux
 * dernières semaines, d'où une série continue.
 */
const PROFIL: ProfilSujet = {
  familles: ["CONSOLIDE", "APPRENTISSAGE", "REVISION"],
  anchor: 48,
  recents: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
};

function jour(joursEcoules: number, note: ReviewRating): ReviewDuCorpus {
  return [Math.max(0, Math.round(joursEcoules)), note];
}

/** Un historique plausible pour la famille, ancré sur le dépôt et un jour récent. */
function historique(famille: Famille, anchor: number, recent: number): ReviewDuCorpus[] {
  if (famille === "CONSOLIDE") {
    return [
      jour(anchor, "GOOD"),
      jour(anchor * 0.66, "GOOD"),
      jour(anchor * 0.33, "GOOD"),
      jour(recent, "EASY"),
    ];
  }

  if (famille === "REVISION") {
    // Deux réussites rapprochées, sous `REUSSITES_POUR_CONSOLIDER` : l'Atom reste
    // en REVIEWING et son échéance tombe dans la semaine, que le tableau affiche.
    return [jour(recent + 1, "GOOD"), jour(recent, "GOOD")];
  }

  return [jour(recent + 3, "AGAIN"), jour(recent + 1, "HARD"), jour(recent, "GOOD")];
}

/** La charge utile attendue par `question-servie.ts`, selon le format. */
function payloadDe(v: VariantDAssets): VariantDuCorpus["payload"] {
  if (v.format === "MCQ" && v.options !== null && v.correctIndex !== null) {
    return { options: v.options, correctIndex: v.correctIndex };
  }

  if (v.format === "TRUE_FALSE" && v.estVraie !== null) return { expected: v.estVraie };

  if (v.format === "CLOZE" && v.cloze !== null) {
    return { sentence: v.cloze.sentence, accepted: v.cloze.accepted, leurres: v.cloze.leurres };
  }

  return undefined;
}

function versSeedVariant(v: VariantDAssets): VariantDuCorpus {
  const base = { format: v.format, facet: v.facet, question: v.question, answerKey: v.answerKey };
  const payload = payloadDe(v);

  return payload ? { ...base, payload } : base;
}

/** L'état dérivé de l'historique rejoué. */
function etatDe(passages: ReviewDuCorpus[], archive: boolean, maintenant: Date): AtomState {
  if (archive) return "ARCHIVED";

  const factice: AtomDuCorpus = {
    concept: "",
    tags: [],
    state: "LEARNING",
    historique: passages,
    variants: [],
  };
  const { card } = rejouer(factice, maintenant);
  const reussites = compterReussitesConsecutives(passages.map(([, note]) => note));

  return etatApresRevision(card.scheduledDays, reussites, false);
}

export function construireLeCorpus(depots: DepotDAssets[], maintenant: Date): InputDuCorpus[] {
  return depots.map((depot) => {
    const profil = PROFIL;
    const concepts = depot.concepts.filter((concept) => concept.variants.length > 0);
    let maxJour = 0;

    const atoms: AtomDuCorpus[] = concepts.map((concept, index) => {
      const recent = profil.recents[index % profil.recents.length] ?? 0;
      const famille = profil.familles[index % profil.familles.length] ?? "REVISION";
      const passages = historique(famille, profil.anchor, recent);
      const archive = profil.archiver !== undefined && index < profil.archiver;

      for (const [joursEcoules] of passages) maxJour = Math.max(maxJour, joursEcoules);

      return {
        concept: concept.concept,
        tags: concept.tags,
        state: etatDe(passages, archive, maintenant),
        historique: passages,
        ...(archive ? { archiveIlYAJours: recent } : {}),
        variants: concept.variants.map(versSeedVariant),
      };
    });

    return {
      rawContent: depot.texte,
      sourceType: depot.estImage ? "IMAGE" : "TEXT",
      ...(depot.estImage ? { extractedText: depot.texte } : {}),
      langue: langueDuDepot(depot.nom),
      deposeIlYAJours: maxJour + 2,
      atoms,
    };
  });
}
