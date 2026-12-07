import type { ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Une case du tableau de bord. Sa place dans la composition vient de `zone`,
 * que lit `app/styles/aujourdhui.css` ; sa matière, de `surface`.
 *
 * `nue` est la case du jour : le compteur est le titre de l'écran, il se pose à
 * même le papier plutôt que dans un contenant. Les autres sont des objets
 * posés, et portent leur grain sous le contenu.
 */
export type ZoneDuJour = "jour" | "semaine" | "cairn" | "depots";

export function CaseDuJour({
  zone,
  surface = "ombre",
  className,
  children,
}: {
  zone: ZoneDuJour;
  surface?: "nue" | "ombre" | "roche";
  className?: string;
  children: ReactNode;
}) {
  const roche = surface === "roche";

  return (
    <div
      data-zone={zone}
      // L'anneau de focus et la lumière de la roche se règlent sur cette marque.
      data-surface={roche ? "roche" : undefined}
      className={cn(
        "relative",
        surface === "nue" ? "md:p-pas-8" : "rounded-carte grain p-pas-6 overflow-hidden",
        // Les cases d'ombre portent des listes, denses ; la roche porte un
        // dessin, qui veut de l'air autour.
        surface === "ombre" && "bg-surface-ombre",
        roche && "bg-surface-roche grain-clair md:p-pas-8 text-stone-50",
        className,
      )}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
