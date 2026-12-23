import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/components/coquille/lien";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { cn } from "@/lib/fusion-des-classes";
import type { ChargeDuJour } from "@/lib/domain/selection-session";

/**
 * Ce que le dépôt vient de changer à la journée, dit sur la page du dépôt, qui
 * se recharge quand le découpage aboutit (`SuivreLAvancement`). Sans lui, un
 * compteur « Aujourd'hui » inchangé se lirait comme une panne.
 *
 * Le chiffre est celui de la journée entière, pas de ce dépôt : la session ne
 * connaît pas les dépôts, et c'est elle qui servira. La journée pleine se dit
 * aussi : c'est le seul cas où un concept neuf n'entre pas dans la série.
 *
 * Une carte de roche, la seule de l'écran : c'est le geste qui fait suite au
 * dépôt, posé dans l'en-tête à côté du titre.
 */
export function EntreeDansLaSerie({
  charge,
  className,
}: {
  charge: ChargeDuJour;
  className?: string;
}) {
  const t = useTranslations("depots.depot.serie");

  if (charge.aujourdhui === 0 && charge.enAttente === 0) return null;

  return (
    <div
      data-surface="roche"
      className={cn(
        "rounded-carte bg-surface-roche grain grain-clair p-pas-6 relative overflow-hidden text-stone-50 shadow-(--profondeur-carte-haute)",
        className,
      )}
    >
      <div className="gap-pas-4 relative z-10 flex flex-col">
        {charge.aujourdhui > 0 ? (
          <>
            <p className="text-corps font-medium text-pretty">
              {t("aujourdhui", { nombre: charge.aujourdhui })}
            </p>
            <Button asChild variant="clair" size="lg" className="self-start">
              <Link href={ROUTES.reviser}>
                {t("commencer")}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </>
        ) : (
          <p className="text-corps">{t("journeeFaite", { nombre: charge.enAttente })}</p>
        )}
      </div>
    </div>
  );
}
