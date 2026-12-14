import { compterReussitesConsecutives, etatApresRevision } from "@/lib/domain/etat-maitrise";
import { court, type Anomalie } from "../anomalies";
import { estRevisable, type ConceptEnBase, type EtatEnBase } from "../etat-en-base";
import type { Livre, PassageNote } from "../livre";

/** Chaque concept revient quand il doit, et son état dit ce que son histoire justifie. */

const JOUR_MS = 24 * 60 * 60 * 1000;
const JOURS_APRES_MAITRISE = 90;

/** Réussi quatre jours de suite et reposé le lendemain : l'espacement ne démarre pas. */
const REUSSITES_SANS_ESPACEMENT = 4;

/** Le plafond de session suffit à ce profil : deux semaines sans être posé est un oubli. */
const JOURS_AVANT_LA_PREMIERE_QUESTION = 14;

export function controlerLesEcheances(
  etat: EtatEnBase,
  livre: Livre,
  maintenant: Date,
): Anomalie[] {
  return etat.concepts.flatMap((concept) => {
    const reecritLe = livre.reecrits.get(concept.id);
    const sessions = livre.sessionsDe(concept.id);
    const depuisReecriture = sessions.filter(({ instant }) => !reecritLe || instant > reecritLe);

    return [
      ...controlerLHistoire(concept, livre),
      ...(depuisReecriture.length === 0
        ? controlerUnConceptNeuf(concept, reecritLe ?? concept.createdAt, maintenant)
        : controlerUnConceptRevu(concept, sessions, depuisReecriture, livre)),
    ];
  });
}

function anomalieDe(concept: ConceptEnBase) {
  const sujet = court(concept.concept);

  return (gravite: Anomalie["gravite"], regle: string, detail: string): Anomalie => ({
    gravite,
    regle,
    sujet,
    detail,
  });
}

function controlerLHistoire(concept: ConceptEnBase, livre: Livre): Anomalie[] {
  const notes = livre.passages.filter(({ atomId }) => atomId === concept.id);
  const ecrites = concept.reviews;
  const identiques =
    notes.length === ecrites.length &&
    notes.every(
      (passage, rang) =>
        ecrites[rang]?.rating === passage.note &&
        ecrites[rang]?.mode === passage.mode &&
        ecrites[rang]?.reviewedAt.getTime() === passage.instant.getTime(),
    );

  return identiques
    ? []
    : [
        anomalieDe(concept)(
          "grave",
          "Chaque réponse donnée est en base, une fois",
          `${ecrites.length} passages en base, ${notes.length} donnés`,
        ),
      ];
}

/** Réécrit, un concept repart de zéro : `depuis` est alors le jour de sa réécriture. */
function controlerUnConceptNeuf(
  concept: ConceptEnBase,
  depuis: Date,
  maintenant: Date,
): Anomalie[] {
  const anomalie = anomalieDe(concept);
  const attente = Math.floor((maintenant.getTime() - depuis.getTime()) / JOUR_MS);

  return [
    ...(concept.lastReview !== null || concept.reps !== 0
      ? [anomalie("grave", "Un concept jamais posé n'a pas d'histoire", `${concept.reps} passages`)]
      : []),
    ...(estRevisable(concept) && attente > JOURS_AVANT_LA_PREMIERE_QUESTION
      ? [
          anomalie(
            "moyenne",
            "Un concept neuf est posé dans les deux semaines",
            `${attente} jours sans question`,
          ),
        ]
      : []),
  ];
}

function controlerUnConceptRevu(
  concept: ConceptEnBase,
  sessions: PassageNote[],
  depuisReecriture: PassageNote[],
  livre: Livre,
): Anomalie[] {
  const anomalie = anomalieDe(concept);
  const anomalies: Anomalie[] = [];
  const dernier = sessions.at(-1);

  if (!dernier) return [];

  if (concept.lastReview?.getTime() !== dernier.instant.getTime()) {
    anomalies.push(
      anomalie(
        "grave",
        "Le dernier passage d'un concept est sa dernière session",
        `${concept.lastReview?.toISOString() ?? "vide"} au lieu de ${dernier.instant.toISOString()}`,
      ),
    );
  }

  if (concept.reps !== depuisReecriture.length) {
    anomalies.push(
      anomalie(
        "grave",
        "Seule la session fait avancer la planification",
        `${concept.reps} passages planifiés pour ${depuisReecriture.length} sessions`,
      ),
    );
  }

  if (!(concept.stability > 0) || concept.difficulty < 1 || concept.difficulty > 10) {
    anomalies.push(
      anomalie(
        "grave",
        "La carte garde des valeurs que l'algorithme accepte",
        `stabilité ${concept.stability}, difficulté ${concept.difficulty}`,
      ),
    );
  }

  if (!livre.remisDansLeCycle.has(concept.id)) {
    anomalies.push(...controlerLEcheance(concept, dernier), ...controlerLEtat(concept, sessions));
  }

  const doubles = sessions.filter(({ jour }, rang) => sessions[rang - 1]?.jour === jour);

  if (doubles[0]) {
    anomalies.push(
      anomalie(
        "moyenne",
        "Une question répondue compte une fois",
        `deux passages de session le ${doubles[0].jour}, dernière note ${doubles[0].note}`,
      ),
    );
  }

  const recentes = depuisReecriture.slice(-REUSSITES_SANS_ESPACEMENT);

  if (
    concept.scheduledDays === 0 &&
    recentes.length === REUSSITES_SANS_ESPACEMENT &&
    recentes.every(({ note, maitrise }) => note !== "AGAIN" && !maitrise)
  ) {
    anomalies.push(
      anomalie(
        "grave",
        "Un concept réussi quatre fois de suite s'espace",
        `reposé chaque jour, dernières notes : ${recentes.map(({ note }) => note).join(", ")}`,
      ),
    );
  }

  return anomalies;
}

function controlerLEcheance(concept: ConceptEnBase, dernier: PassageNote): Anomalie[] {
  const ecart = (concept.due.getTime() - dernier.instant.getTime()) / JOUR_MS;
  const promis = dernier.maitrise ? JOURS_APRES_MAITRISE : concept.scheduledDays;

  // Un intervalle nul est une reprise à quelques minutes ; les autres sont en jours pleins.
  const tenu = promis === 0 ? ecart > 0 && ecart < 1 : Math.abs(ecart - promis) < 0.01;

  return tenu
    ? []
    : [
        anomalieDe(concept)(
          "grave",
          "L'échéance suit l'intervalle promis",
          `due ${ecart.toFixed(2)} jours après, ${promis} promis`,
        ),
      ];
}

function controlerLEtat(concept: ConceptEnBase, sessions: PassageNote[]): Anomalie[] {
  const dernier = sessions.at(-1);
  const declare = dernier?.maitrise ?? false;
  const attendu = etatApresRevision(
    declare ? JOURS_APRES_MAITRISE : concept.scheduledDays,
    compterReussitesConsecutives(sessions.map(({ note }) => note)),
    declare,
  );
  const anomalie = anomalieDe(concept);

  return [
    ...(concept.state === attendu
      ? []
      : [
          anomalie(
            "moyenne",
            "L'état de maîtrise ne dépend que des sessions",
            `${concept.state} au lieu de ${attendu}`,
          ),
        ]),
    ...(concept.archivedByUser && !declare
      ? [
          anomalie(
            "moyenne",
            "Un concept revenu en session revient aussi à l'entraînement",
            "encore marqué « sorti du cycle » après une réponse normale",
          ),
        ]
      : []),
  ];
}
