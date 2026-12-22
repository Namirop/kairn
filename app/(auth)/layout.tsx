import type { Viewport } from "next";
import { CoquilleSansNavigation } from "@/components/coquille/coquille-sans-navigation";
import { CRAIE } from "@/lib/design/couleurs-hors-css";

/** Sans en-tête, la barre d'état du téléphone touche le sol de l'écran. */
export const viewport: Viewport = { themeColor: CRAIE };

/**
 * Coquille des écrans d'entrée : celle de l'application, sans navigation. On
 * entre dans le même lieu que celui qu'on trouvera une fois connecté. La
 * marque n'y est pas en coin : l'écran la pose lui-même, au centre.
 */
export default function CoquilleAuth({ children }: { children: React.ReactNode }) {
  return <CoquilleSansNavigation marque={false}>{children}</CoquilleSansNavigation>;
}
