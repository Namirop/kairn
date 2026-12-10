import Link from "next/link";
import { useTranslations } from "next-intl";
import { BlocDetache } from "@/components/coquille/bloc-detache";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import type { ChargeDuJour } from "@/lib/domain/selection-session";

/**
 * Ce que le dépôt vient de changer à la journée, dit sur la page du dépôt, qui
 * se recharge quand le découpage aboutit (`SuivreLAvancement`). Sans lui, un
 * compteur « Aujourd'hui » inchangé se lirait comme une panne.
 *
 * Le chiffre est celui de la journée entière, pas de ce dépôt : la session ne
 * connaît pas les dépôts, et c'est elle qui servira. La journée pleine se dit
 * aussi : c'est le seul cas où un concept neuf n'entre pas dans la série.
 */
export function EntreeDansLaSerie({ charge }: { charge: ChargeDuJour }) {
  const t = useTranslations("depots.depot.serie");

  if (charge.aujourdhui === 0 && charge.enAttente === 0) return null;

  return (
    <BlocDetache className="mt-pas-6">
      {charge.aujourdhui > 0 ? (
        // Une phrase et son geste sur une ligne dès qu'il y a la place : le
        // bloc reste un encart, pas une section.
        <div className="gap-pas-4 flex flex-col md:flex-row md:items-center md:justify-between">
          <p className="text-corps font-medium text-stone-900">
            {t("aujourdhui", { nombre: charge.aujourdhui })}
          </p>
          <Button asChild className="w-full md:w-auto">
            <Link href={ROUTES.reviser}>{t("commencer")}</Link>
          </Button>
        </div>
      ) : (
        <p className="text-corps text-stone-900">
          {t("journeeFaite", { nombre: charge.enAttente })}
        </p>
      )}
    </BlocDetache>
  );
}
