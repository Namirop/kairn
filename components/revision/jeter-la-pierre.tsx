"use client";

import { useTranslations } from "next-intl";
import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Renoncer à une question : sans cette sortie, un terme qui ne revient pas
 * pousse à une saisie inventée, donc à un passage mensonger. Discret, pour que
 * renoncer reste moins confortable que chercher.
 */
export function JeterLaPierre({ enCours, onJeter }: { enCours: boolean; onJeter: () => void }) {
  const t = useTranslations("revision.question");

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={enCours}
      onClick={onJeter}
      /* Discret mais pas petit : 44 px de haut sur téléphone. */
      className="max-sm:px-pas-4 max-sm:h-11"
    >
      <Undo2 aria-hidden className="size-4" />
      {t("jeterLaPierre")}
    </Button>
  );
}
