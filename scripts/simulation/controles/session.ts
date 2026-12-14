import type { QuestionServie } from "@/lib/db/question-servie";
import type { SessionDuJour } from "@/lib/db/session-du-jour";
import type { TableauDeBord } from "@/lib/db/tableau-de-bord";
import { jourLocal } from "@/lib/domain/jour-local";
import { reponseAcceptee } from "@/lib/domain/reponse-cloze";
import { court, type Anomalie } from "../anomalies";
import type { ConceptEnBase, EtatEnBase } from "../etat-en-base";
import type { Livre } from "../livre";

/** Ce qu'une session sert, jugé à l'instant où elle s'ouvre. */

export type Ouverture = {
  session: SessionDuJour;
  tableau: TableauDeBord;
  etat: EtatEnBase;
  livre: Livre;
  maintenant: Date;
  fuseau: string;
  plafond: number;
};

export function controlerLOuverture(ouverture: Ouverture): Anomalie[] {
  const { session, tableau, etat, livre, maintenant, fuseau, plafond } = ouverture;
  const jour = jourLocal(maintenant, fuseau);
  const faits = new Set(
    livre.passages
      .filter(
        (passage) =>
          passage.mode === "SESSION" &&
          passage.jour === jour &&
          !livre.supprimes.has(passage.atomId),
      )
      .map(({ atomId }) => atomId),
  );
  const ids = session.questions.map(({ atomId }) => atomId);
  const parId = new Map(etat.concepts.map((concept) => [concept.id, concept]));
  const compte = (regle: string, detail: string): Anomalie => ({
    gravite: "grave",
    regle,
    sujet: `session du ${jour}`,
    detail,
  });

  return [
    ...(new Set(ids).size === ids.length
      ? []
      : [compte("Une session pose un concept une seule fois", "un concept y revient")]),
    ...(faits.size + ids.length <= plafond || ids.length === 0
      ? []
      : [
          compte(
            "Une journée ne dépasse pas le plafond choisi",
            `${faits.size} faits et ${ids.length} servis pour ${plafond}`,
          ),
        ]),
    ...(tableau.charge.aujourdhui === ids.length
      ? []
      : [
          compte(
            "Le tableau de bord annonce ce que la session sert",
            `${tableau.charge.aujourdhui} annoncés, ${ids.length} servis`,
          ),
        ]),
    ...(tableau.grainesDuCairn.length === (tableau.stats?.atomsConsolidated ?? 0)
      ? []
      : [
          compte(
            "Le cairn dessine le nombre de pierres qu'il annonce",
            `${tableau.grainesDuCairn.length} dessinées, ${tableau.stats?.atomsConsolidated ?? 0} annoncées`,
          ),
        ]),
    ...session.questions.flatMap((question) => {
      const concept = parId.get(question.atomId);

      return [
        ...controlerLaQuestion(question),
        ...(concept ? controlerLeConceptServi(question, concept, ouverture, jour) : []),
      ];
    }),
  ];
}

function controlerLeConceptServi(
  question: QuestionServie,
  concept: ConceptEnBase,
  { livre, fuseau }: Ouverture,
  jour: string,
): Anomalie[] {
  const dernier = livre.sessionsDe(concept.id).at(-1);
  const facettes = new Set(
    concept.variants.filter(({ retiredAt }) => retiredAt === null).map(({ facet }) => facet),
  );
  const anomalie = (gravite: Anomalie["gravite"], regle: string, detail: string): Anomalie => ({
    gravite,
    regle,
    sujet: court(concept.concept),
    detail,
  });

  return [
    ...(jourLocal(concept.due, fuseau) <= jour
      ? []
      : [
          anomalie(
            "grave",
            "Un concept ne revient pas avant son échéance",
            `dû le ${jourLocal(concept.due, fuseau)}, servi le ${jour}`,
          ),
        ]),
    ...(dernier?.jour === jour
      ? [anomalie("grave", "Un concept ne revient pas deux fois le même jour", `le ${jour}`)]
      : []),
    ...(dernier?.facette === question.facet && facettes.size > 1
      ? [
          anomalie(
            "mineure",
            "Deux sessions de suite n'interrogent pas sous le même angle",
            `${question.facet} le ${dernier.jour} puis le ${jour}`,
          ),
        ]
      : []),
  ];
}

/** Une question à laquelle on peut répondre, et dont la bonne réponse est acceptée. */
function controlerLaQuestion(question: QuestionServie): Anomalie[] {
  const { format, options, correctIndex, cloze } = question;
  const anomalie = (detail: string): Anomalie => ({
    gravite: "grave",
    regle: "On peut répondre à toute question servie",
    sujet: court(question.question),
    detail,
  });

  if (question.question.trim() === "" || question.answerKey.trim() === "") {
    return [anomalie("énoncé ou réponse vide")];
  }

  if (format === "MCQ" || format === "TRUE_FALSE") {
    return options && correctIndex !== null && options[correctIndex]
      ? []
      : [anomalie(`${format} sans choix`)];
  }

  if (format !== "CLOZE") return [];
  if (!cloze) return [anomalie("texte à trou sans trou")];

  return reponseAcceptee(cloze.accepted[0] ?? "", cloze.accepted)
    ? []
    : [anomalie("le terme attendu est refusé")];
}

/** Après une session menée au bout, sans rien déposer entre-temps. */
export function controlerLaFin(
  suivante: SessionDuJour,
  faitsDuJour: number,
  plafond: number,
  jour: string,
): Anomalie[] {
  if (suivante.questions.length === 0 || faitsDuJour >= plafond) return [];

  return [
    {
      gravite: "grave",
      regle: "Une session menée au bout finit la journée",
      sujet: `session du ${jour}`,
      detail: `${suivante.questions.length} questions de plus`,
    },
  ];
}
