"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/components/coquille/lien";
import { ROUTES } from "@/lib/auth/routes";
import { destinationsPour, estActive, railInterne } from "./destinations";
import { Marque } from "./marque";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Navigation de bureau : un rail de roche, la marque en tête, icône et libellé
 * visibles. Sombre, il se lit comme un plan posé devant la page, quelle que soit
 * la surface du panneau qu'il borde.
 *
 * La destination active est une dalle plus claire que la roche, comme les
 * objets qu'on pose sur elle : sur une surface sombre, un objet capte la
 * lumière, il ne creuse pas.
 *
 * Le rail de l'administration compte dix entrées : resserré, et défilant sur un
 * écran bas, sinon « Quitter » sort de la fenêtre.
 */
const TAILLE_DE_LA_MARQUE = 40;

export function Rail({ administrateur }: { administrateur: boolean }) {
  const chemin = usePathname();
  const t = useTranslations("navigation");
  const interne = railInterne(chemin, administrateur);

  return (
    <nav
      aria-label={t("principale")}
      /* `data-coquille` dit que ce plan appartient à la coquille et non à la
         page : c'est ce que lit la règle qui l'efface pendant un passage — voir
         `app/styles/coquille.css`. `data-surface` lui donne l'anneau de focus et
         la lumière de la roche. */
      data-coquille="rail"
      data-surface="roche"
      className="w-rail fixed inset-y-0 left-0 z-30 hidden overflow-hidden text-stone-50 before:hidden md:block"
    >
      {/* Au-dessus du grain et de la lumière, pseudo-éléments positionnés qui
          passeraient sinon par-dessus. */}
      <div className="px-pas-3 py-pas-6 relative z-10 flex h-full flex-col items-center">
        <Link href={ROUTES.aujourdhui} className="rounded-carte p-pas-2 mb-pas-12 shrink-0">
          <Marque variante="pile" ton="papier" taille={TAILLE_DE_LA_MARQUE} />
        </Link>

        <ul
          className={cn(
            "gap-pas-1 flex w-full flex-col",
            interne &&
              "min-h-0 [scrollbar-width:none] overflow-y-auto [&::-webkit-scrollbar]:hidden",
          )}
        >
          {destinationsPour(chemin, administrateur).map((destination) => {
            const { href, libelle, icone: Icone } = destination;
            const actif = estActive(destination, chemin);

            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={actif ? "page" : undefined}
                  className={cn(
                    "gap-pas-2 px-pas-3 rounded-carte flex w-full flex-col items-center transition-colors",
                    interne ? "py-pas-2" : "py-pas-4",
                    actif
                      ? "bg-stone-700 text-stone-50"
                      : "text-stone-300 hover:bg-stone-800 hover:text-stone-50",
                  )}
                >
                  <Icone className="size-5" strokeWidth={1.75} aria-hidden />
                  {/* Le libellé tient sur une ligne avec de l'air de chaque
                      côté : c'est « Aujourd'hui » qui commande la largeur du
                      rail. */}
                  <span className="text-petit font-medium whitespace-nowrap">{t(libelle)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
