import { arrive, entier, type Tirage } from "./hasard";
import type { DepotParticulier } from "./contenus";

/** Qui est l'utilisateur simulé, et ce qu'il fait de chacune de ses journées. */

export type Geste =
  | { type: "DEPOSER"; quoi: "suivant" | DepotParticulier; laisseAuCron?: boolean }
  /** `part` : la proportion de la session faite avant de partir. */
  | { type: "REVISER"; part: number }
  | { type: "S_ENTRAINER"; tours: number }
  | { type: "CONFIRMER_UN_DOUTEUX" }
  | { type: "MODIFIER_UN_CONCEPT" }
  | { type: "SUPPRIMER_UN_CONCEPT" }
  | { type: "REMETTRE_DANS_LE_CYCLE" }
  /**
   * Pendant la session suivante. Le bouton reste offert une fois la question
   * répondue : `apres` le presse à ce moment-là, sur un format à choix.
   */
  | { type: "DECLARER_MAITRISE"; apres: "la question" | "la réponse" }
  /** Pendant la session suivante. */
  | { type: "SIGNALER_UNE_QUESTION" };

/** `minutes` après minuit, heure locale. Au-delà de 1440, la nuit qui suit. */
export type GesteDate = { minutes: number; geste: Geste };

export type Profil = {
  cle: string;
  description: string;
  fuseau: string;
  langue: "FR" | "EN";
  heureDuRappel: number;
  plafond: number;
  /** Vide : il ne vient pas ce jour-là. `jour` compte depuis 1. */
  journee: (jour: number, tirage: Tirage) => GesteDate[];
};

const heure = (h: number, m = 0) => h * 60 + m;

/**
 * Posés à jour fixe : chaque situation doit se produire, quelle que soit la
 * graine. Le reste (heures, absences, dépôts, réponses) est tiré au sort.
 */
const RENDEZ_VOUS: Record<number, GesteDate[]> = {
  1: [{ minutes: heure(18, 30), geste: { type: "DEPOSER", quoi: "suivant" } }],
  4: [{ minutes: heure(9), geste: { type: "DEPOSER", quoi: "douteux" } }],
  6: [{ minutes: heure(12, 15), geste: { type: "CONFIRMER_UN_DOUTEUX" } }],
  8: [{ minutes: heure(13), geste: { type: "DEPOSER", quoi: "fiction" } }],
  11: [{ minutes: heure(12, 40), geste: { type: "MODIFIER_UN_CONCEPT" } }],
  // Deux fois dans la semaine : la seconde réécriture est reportée.
  13: [{ minutes: heure(12, 40), geste: { type: "MODIFIER_UN_CONCEPT" } }],
  15: [{ minutes: heure(17), geste: { type: "SIGNALER_UNE_QUESTION" } }],
  19: [{ minutes: heure(17), geste: { type: "DECLARER_MAITRISE", apres: "la question" } }],
  22: [{ minutes: heure(8, 30), geste: { type: "DEPOSER", quoi: "rejet" } }],
  25: [{ minutes: heure(8, 30), geste: { type: "DEPOSER", quoi: "captureLisible" } }],
  29: [{ minutes: heure(8, 30), geste: { type: "DEPOSER", quoi: "captureIllisible" } }],
  31: [{ minutes: heure(12, 40), geste: { type: "SUPPRIMER_UN_CONCEPT" } }],
  42: [{ minutes: heure(17), geste: { type: "DECLARER_MAITRISE", apres: "la réponse" } }],
  45: [{ minutes: heure(12, 40), geste: { type: "REMETTRE_DANS_LE_CYCLE" } }],
};

/** Quatre jours d'affilée sans venir : la série casse, l'arriéré s'installe. */
const COUPURE = [34, 35, 36, 37];
/** Une session commencée avant minuit et finie après. */
const SOIRS_TARDIFS = [20, 48];

function sessionDuSoir(jour: number, tirage: Tirage): GesteDate[] {
  if (SOIRS_TARDIFS.includes(jour)) {
    return [{ minutes: heure(23, 58), geste: { type: "REVISER", part: 1 } }];
  }

  const debut = arrive(tirage, 0.25)
    ? heure(7, entier(tirage, 10, 59))
    : heure(entier(tirage, 18, 21), entier(tirage, 0, 59));

  // Une fois sur huit, il part au milieu et revient finir plus tard.
  if (arrive(tirage, 0.12)) {
    return [
      { minutes: debut, geste: { type: "REVISER", part: 0.5 } },
      { minutes: debut + 75, geste: { type: "REVISER", part: 1 } },
    ];
  }

  const entraine = arrive(tirage, 0.3);

  return [
    { minutes: debut, geste: { type: "REVISER", part: 1 } },
    ...(entraine
      ? [
          {
            minutes: debut + 25,
            geste: { type: "S_ENTRAINER" as const, tours: entier(tirage, 1, 3) },
          },
        ]
      : []),
  ];
}

const REGULIER: Profil = {
  cle: "regulier",
  description:
    "Il dépose deux fois par semaine, révise presque tous les jours, en loupe un sur dix, part quatre jours en milieu de parcours, répond le plus souvent juste.",
  fuseau: "Europe/Paris",
  langue: "FR",
  heureDuRappel: 19,
  plafond: 20,
  journee: (jour, tirage) => {
    const prevus = RENDEZ_VOUS[jour] ?? [];
    const absent = arrive(tirage, 0.1);

    if (COUPURE.includes(jour)) return [];
    if (absent && prevus.length === 0) return [];

    const depose = arrive(tirage, 0.3) && jour > 1;
    const depot: GesteDate[] = depose
      ? [
          {
            minutes: heure(entier(tirage, 10, 16), entier(tirage, 0, 59)),
            geste: { type: "DEPOSER", quoi: "suivant", laisseAuCron: arrive(tirage, 0.2) },
          },
        ]
      : [];

    return [...prevus, ...depot, ...(absent ? [] : sessionDuSoir(jour, tirage))].sort(
      (un, autre) => un.minutes - autre.minutes,
    );
  },
};

export const PROFILS: readonly Profil[] = [REGULIER];
