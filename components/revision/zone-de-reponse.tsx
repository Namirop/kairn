"use client";

import type { ReactNode } from "react";
import { CorrectionFermee } from "@/components/revision/correction-fermee";
import { ReponseCloze } from "@/components/revision/reponse-cloze";
import { ReponseFermee } from "@/components/revision/reponse-fermee";
import { ReponseOuverte } from "@/components/revision/reponse-ouverte";
import { SortiesDeSecours } from "@/components/revision/sorties-de-secours";
import type { TexteATrou } from "@/components/revision/use-suite-de-questions";
import type { QuestionServie } from "@/lib/db/question-servie";
import type { ReviewRating } from "@/lib/db/types";

/**
 * Le geste de réponse, choisi d'après le format de la question : le seul
 * endroit qui connaît les formats, le déroulé n'en sait rien.
 *
 * Un format dont la charge utile est abîmée retombe sur la question ouverte
 * plutôt que de bloquer l'écran : on peut toujours se juger contre l'étalon.
 */
export function ZoneDeReponse({
  question,
  choisi,
  revelee,
  trou,
  enCours,
  dernier,
  onChoisir,
  onReveler,
  onVerifier,
  onNoter,
  renoncer,
}: {
  question: QuestionServie;
  choisi: number | null;
  revelee: boolean;
  /** L'état du texte à trou, partagé avec l'énoncé qui porte la phrase. */
  trou: TexteATrou;
  enCours: boolean;
  dernier: boolean;
  onChoisir: (index: number) => void;
  onReveler: () => void;
  onVerifier: () => void;
  onNoter: (note: ReviewRating) => void;
  /** « Je jette la pierre », quand la question demande de produire et qu'on n'a pas répondu. */
  renoncer?: ReactNode;
}) {
  if (question.options && question.correctIndex !== null) {
    const correctIndex = question.correctIndex;

    return (
      <>
        <ReponseFermee
          options={question.options}
          correctIndex={correctIndex}
          choisi={choisi}
          onChoisir={onChoisir}
        />
        <SortiesDeSecours>{renoncer}</SortiesDeSecours>
        {choisi !== null ? (
          <CorrectionFermee
            juste={choisi === correctIndex}
            answerKey={question.answerKey}
            bonneOption={question.options[correctIndex] ?? ""}
            enCours={enCours}
            dernier={dernier}
            onSuite={() => onNoter(choisi === correctIndex ? "GOOD" : "AGAIN")}
          />
        ) : null}
      </>
    );
  }

  if (question.cloze) {
    return (
      // Le texte à trou note lui-même, par `trou.juger` : un coup de pouce
      // demandé fait descendre la note d'un cran (règle du domaine).
      <ReponseCloze
        trou={trou}
        enCours={enCours}
        dernier={dernier}
        onVerifier={onVerifier}
        renoncer={renoncer}
      />
    );
  }

  return (
    <ReponseOuverte
      answerKey={question.answerKey}
      revelee={revelee}
      enCours={enCours}
      onReveler={onReveler}
      onSeJuger={onNoter}
    />
  );
}
