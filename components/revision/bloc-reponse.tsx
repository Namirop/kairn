"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/**
 * La réponse de référence, sur la roche : la carte de la question est claire et
 * demande, ce bloc est sombre et répond.
 *
 * Ce bloc ne se fait pas défiler à l'écran lui-même : c'est `SuiteDeLaQuestion`
 * qui s'en charge, pour amener aussi le bouton qui le suit au-dessus de la
 * barre du bas d'un téléphone.
 */
export function BlocReponse({
  intitule,
  children,
}: {
  /** Absent, le bloc s'intitule « La réponse ». */
  intitule?: string;
  children: ReactNode;
}) {
  const t = useTranslations("revision.question");

  return (
    <div className="rounded-carte bg-surface-roche grain grain-clair px-pas-6 py-pas-4 md:px-pas-8 md:py-pas-6 relative overflow-hidden shadow-(--profondeur-carte)">
      {/* Les jetons de code s'inversent ici, et seulement ici : de l'encre diluée
          sur la roche est plus sombre que la roche, donc invisible. */}
      {/* L'intitulé est un titre en tête de ligne : il ouvre le texte au lieu
          de lui prendre une rangée ou une colonne, et le bloc reste serré. */}
      <p className="[&_code]:bg-jeton-clair [&_code]:border-jeton-bord-clair text-corps relative z-10 leading-relaxed text-stone-50">
        <span className="font-semibold">{intitule ?? t("laReponse")}</span>
        <span aria-hidden className="text-stone-400">
          {" "}
          —{" "}
        </span>
        <span className="whitespace-pre-wrap">{children}</span>
      </p>
    </div>
  );
}
