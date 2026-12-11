import { CoquilleSansNavigation } from "@/components/coquille/coquille-sans-navigation";

/**
 * Coquille des écrans d'entrée : celle de l'application, sans navigation. On
 * entre dans le même lieu que celui qu'on trouvera une fois connecté. La
 * marque n'y est pas en coin : l'écran la pose lui-même, au centre.
 */
export default function CoquilleAuth({ children }: { children: React.ReactNode }) {
  return <CoquilleSansNavigation marque={false}>{children}</CoquilleSansNavigation>;
}
