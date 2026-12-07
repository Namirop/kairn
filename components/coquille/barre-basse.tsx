"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { destinationsPour, estActive, railInterne } from "./destinations";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Navigation mobile : une barre basse de roche, dans la zone du pouce, traitée
 * comme le rail de bureau. Le rembourrage bas suit l'encoche gestuelle
 * (`safe-area-inset-bottom`).
 *
 * Sa hauteur totale est reprise par `--barre-basse` dans
 * `app/styles/tokens/echelle.css`, auquel se réfère ce qui se pose au-dessus
 * d'elle : une cible ou un rembourrage qui change ici se reporte là-bas.
 *
 * Le rail de l'administration a trop d'entrées pour des parts égales sur un
 * téléphone : ses onglets défilent plutôt que d'abréger. Leur largeur est un
 * plancher (`min-w-20`) et non une mesure, sinon un long libellé déborde de la
 * pastille qui marque l'état actif.
 */
export function BarreBasse({ administrateur }: { administrateur: boolean }) {
  const chemin = usePathname();
  const t = useTranslations("navigation");
  const interne = railInterne(chemin, administrateur);

  return (
    <nav
      aria-label={t("principale")}
      data-surface="roche"
      className="bg-surface-roche grain grain-clair p-pas-2 fixed inset-x-0 bottom-0 z-30 overflow-hidden pb-[calc(env(safe-area-inset-bottom)+var(--pas-2))] text-stone-50 md:hidden"
    >
      <ul className={cn("gap-pas-1 relative z-10 flex", interne && "overflow-x-auto")}>
        {destinationsPour(chemin, administrateur).map((destination) => {
          const { href, libelle, icone: Icone } = destination;
          const actif = estActive(destination, chemin);

          return (
            <li key={href} className={cn(interne ? "min-w-20 shrink-0" : "min-w-0 flex-1")}>
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={cn(
                  "gap-pas-1 px-pas-2 rounded-carte flex h-14 flex-col items-center justify-center transition-colors",
                  actif ? "bg-stone-700 text-stone-50" : "text-stone-300",
                )}
              >
                <Icone className="size-5" strokeWidth={1.75} aria-hidden />
                <span className="text-mono font-mono tracking-normal whitespace-nowrap">
                  {t(libelle)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
