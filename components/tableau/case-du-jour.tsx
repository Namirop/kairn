import type { ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Une case du tableau de bord. Sa place dans la composition vient de `zone`,
 * que lit `app/styles/aujourdhui.css` ; sa matière, de `surface`.
 *
 * `nue` se pose à même la craie : le compteur, qui est le titre de l'écran, et
 * les dépôts, qui sont déjà des feuilles. `feuille` est un objet posé, détaché
 * par son ombre. `roche` est le seul panneau sombre de l'écran, celui du cairn.
 */
export type ZoneDuJour = "jour" | "semaine" | "cairn" | "depots";

export function CaseDuJour({
  zone,
  surface = "feuille",
  className,
  children,
}: {
  zone: ZoneDuJour;
  surface?: "nue" | "feuille" | "roche";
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
        surface === "feuille" &&
          "rounded-carte bg-surface-feuille p-pas-6 md:p-pas-8 shadow-(--profondeur-carte)",
        roche &&
          "rounded-carte bg-surface-roche grain grain-clair p-pas-4 md:p-pas-6 overflow-hidden text-stone-50 shadow-(--profondeur-carte-haute)",
        className,
      )}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
