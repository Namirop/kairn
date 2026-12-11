import { CoquilleSansNavigation } from "@/components/coquille/coquille-sans-navigation";

/**
 * Coquille des écrans d'entrée : celle de l'application, sans navigation. On
 * entre dans le même lieu que celui qu'on trouvera une fois connecté. Pas de
 * carte autour du formulaire : il se tient seul au milieu de la craie.
 */
export default function CoquilleAuth({ children }: { children: React.ReactNode }) {
  return <CoquilleSansNavigation>{children}</CoquilleSansNavigation>;
}
