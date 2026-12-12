"use client";

import { useTranslations } from "next-intl";
import { CarteQuestion } from "@/components/revision/carte-question";
import { EnonceDeQuestion } from "@/components/revision/enonce-de-question";
import { EnTeteDeScene } from "@/components/revision/en-tete-de-scene";
import { EtatDeSession } from "@/components/revision/etat-de-session";
import { SceneDeSession } from "@/components/revision/scene-de-session";
import type { TexteATrou } from "@/components/revision/use-suite-de-questions";
import { ZoneDeReponse } from "@/components/revision/zone-de-reponse";
import type { QuestionServie } from "@/lib/db/question-servie";

/**
 * Même composition que `SessionDeRevision` et `DerouleQuestions`, l'état posé
 * en accessoire : `question` avant toute réponse, puis répondu juste, faux, ou
 * révélé. La première question de la session du jour, rien n'est encore fait.
 */

export type EtatDApercu = "question" | "juste" | "faux" | "revele";

export function ApercuQuestion({
  question,
  etat,
  jour,
  total,
  serie,
}: {
  question: QuestionServie;
  etat: EtatDApercu;
  jour: string;
  total: number;
  serie: number;
}) {
  const t = useTranslations("revision.session");
  const ferme = question.options !== null && question.correctIndex !== null;
  const repondue = etat !== "question";
  const choisi =
    ferme && repondue ? (etat === "juste" ? question.correctIndex : mauvaisIndex(question)) : null;
  // Répondus, les formats ouverts (réponse courte, explication, code) se montrent révélés.
  const revelee = repondue && !ferme && question.cloze === null;
  const trou = trouFige(question, etat);
  const rien = () => {};

  return (
    <SceneDeSession
      enTete={
        <EnTeteDeScene
          intitule={t("intitule")}
          precision={jour}
          sortie={{ titre: t("arreterTitre"), consequence: t("consequence") }}
        />
      }
      rail={<EtatDeSession faites={0} total={total} serie={serie} rappel={null} />}
    >
      <CarteQuestion
        rang={0}
        total={total}
        tags={question.tags}
        enonce={<EnonceDeQuestion question={question} comble={trou.comble} />}
        vuIlYaJours={question.vuIlYaJours}
        variantId={question.variantId}
      >
        <ZoneDeReponse
          question={question}
          choisi={choisi}
          revelee={revelee}
          trou={trou}
          enCours={false}
          dernier={total === 1}
          onChoisir={rien}
          onReveler={rien}
          onVerifier={rien}
          onNoter={rien}
        />
      </CarteQuestion>
    </SceneDeSession>
  );
}

/** L'option cliquée à tort. */
function mauvaisIndex(question: QuestionServie): number {
  const bon = question.correctIndex ?? 0;
  const total = question.options?.length ?? 0;

  for (let i = 0; i < total; i += 1) {
    if (i !== bon) return i;
  }

  return 0;
}

/** Requis même hors CLOZE, où `ZoneDeReponse` ne le lit pas. */
function trouFige(question: QuestionServie, etat: EtatDApercu): TexteATrou {
  const attendu = question.cloze?.accepted[0] ?? "";
  const verdict =
    question.cloze === null || etat === "question"
      ? null
      : etat === "faux"
        ? "RATE"
        : etat === "juste"
          ? "JUSTE"
          : null;
  // Un leurre généré fait une saisie ratée plausible.
  const saisie = verdict === "RATE" ? (question.cloze?.leurres[0] ?? "…") : "";

  return {
    saisie,
    saisir: () => {},
    verdict,
    attendu,
    comble: verdict !== null ? attendu : saisie.trim() || null,
    pistes: [],
    aide: false,
    demanderDeLaide: () => {},
    juger: () => {},
  };
}
