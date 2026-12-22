"use client";

import { useTranslations } from "next-intl";
import { rejoindreListeDattenteAction } from "@/app/(app)/depots/actions";
import { useEnvoi } from "@/components/formulaires/use-envoi";
import { Button } from "@/components/ui/button";

/**
 * Quand aucune offre ne répond à la limite : qui paie déjà, ou bute sur les
 * dépôts. Le bouton nomme la limite : deux plafonds cohabitent sur l'écran.
 */

export function ListeDattente({
  inscrit,
  motif,
}: {
  inscrit: boolean;
  motif: "concepts" | "depots";
}) {
  const t = useTranslations("depots.formulaire.listeDattente");
  const [etat, rejoindre, enCours] = useEnvoi<{ fait: boolean; erreur?: string }>(
    async () => {
      await rejoindreListeDattenteAction();
      return { fait: true };
    },
    { fait: inscrit },
  );

  if (etat.fait) {
    return <p className="text-petit text-pretty text-stone-500">{t("note", { motif })}</p>;
  }

  return (
    <form action={rejoindre}>
      <Button type="submit" variant="outline" size="sm" disabled={enCours}>
        {t("prevenir", { motif })}
      </Button>
      {etat.erreur ? (
        <p role="status" className="text-petit text-alerte mt-pas-2">
          {etat.erreur}
        </p>
      ) : null}
    </form>
  );
}
