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
 * Le geste du pied : un bouton dessiné, et sa conséquence, qui le suit sur la
 * même ligne (le pied, `CarteQuestion`, qui colle en bas sur téléphone).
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
        className="max-sm:px-pas-6 shrink-0 max-sm:h-11"
      >
        <Check aria-hidden className="size-4" />
        {t("geste")}
      </Button>

      <p className="text-petit min-w-0 leading-snug text-pretty text-stone-500">{t("precision")}</p>
    </>
  );
}
