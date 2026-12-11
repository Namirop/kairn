import type { ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";
import { SURFACES, type Surface } from "./surfaces";

/**
 * Le sol reprend la surface du dernier panneau et remplit la hauteur, sinon une
 * page courte montre le fond du corps. Le dégagement de la barre basse porte
 * son propre grain (sans lui la teinte se lirait plus claire) : en
 * pseudo-élément de la pile, il se peindrait par-dessus les panneaux.
 */
export function PileDePanneaux({
  sol = "papier",
  graine = true,
  className,
  children,
}: {
  sol?: Surface;
  /**
   * Le grain du dégagement suit celui des panneaux. Un écran sans panneau (la
   * session) n'en a pas : grainé, le dégagement s'y lirait en bande plus sombre.
   */
  graine?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        // Prend ce qui reste sous l'en-tête, sans connaître sa hauteur.
        "flex flex-1 flex-col",
        SURFACES[sol].fond,
        className,
      )}
    >
      {children}

      {/* Le dégagement de la barre basse appartient à la pile : sur la
          coquille, il prendrait la couleur du corps. Il a la hauteur exacte de
          la barre, qui flotte dessus : plus haut, il laissait un vide au bas
          de chaque page. */}
      <div
        aria-hidden
        className={cn(
          "relative h-(--barre-basse) shrink-0 overflow-hidden md:hidden",
          SURFACES[sol].fond,
          graine && SURFACES[sol].grain,
        )}
      />
    </div>
  );
}
