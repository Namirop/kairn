"use client";

import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * « Je maîtrise ça », sous la question de la session du jour.
 *
 * Le geste appartient à la session : il repousse l'échéance et sort le concept
 * du cycle. L'entraînement ne le propose pas, il ne touche pas à la mémoire.
 *
 * Le geste le plus lourd du pied : un bouton dessiné, et sa conséquence. Il rend
 * deux enfants que la grille du pied place (voir `CarteQuestion`) : la phrase
 * suit le bouton sur grand écran, et passe sous la rangée sur téléphone, où
 * elle n'aurait que la largeur d'un mot.
 */
export function SortieDuCycleAction({
  enCours,
  onSortir,
}: {
  enCours: boolean;
  onSortir: () => void;
}) {
  const t = useTranslations("revision.question.maitrise");

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={enCours}
        onClick={onSortir}
        /* 44 px sur téléphone : à la hauteur `sm`, il se ratait au doigt. */
        className="max-sm:px-pas-6 justify-self-start max-sm:h-11"
      >
        <Check aria-hidden className="size-4" />
        {t("geste")}
      </Button>

      <p className="text-petit text-stone-500 max-sm:order-last max-sm:col-span-2">
        {t("precision")}
      </p>
    </>
  );
}
