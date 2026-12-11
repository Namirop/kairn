import Link from "next/link";
import { ROUTES } from "@/lib/auth/routes";
import { Marque } from "./marque";

/**
 * L'en-tête de l'application, sur téléphone seulement : la marque, et rien
 * d'autre. Sur bureau, la marque est en tête du rail, et un en-tête vide
 * mangerait la hauteur des écrans.
 *
 * En roche, comme la barre basse : les deux bandes encadrent la craie, comme
 * le cadre de roche encadre la feuille sur bureau, et la marque s'y détache
 * en clair. Opaque : translucide, le texte défilant se lisait au travers.
 * `z-30`, le rang de la coquille : une page ne monte jamais au-dessus de
 * `z-20`, et à égalité le dernier dans le balisage gagne. Pendant une session,
 * c'est `app/styles/coquille.css` qui le retire, ce qui le garde composant serveur.
 */
const TAILLE_DE_LA_MARQUE = 32;

export function EnTete() {
  return (
    <header
      data-coquille="en-tete"
      data-surface="roche"
      className="px-pas-4 bg-surface-roche grain grain-clair sticky top-0 z-30 flex h-14 items-center justify-center overflow-hidden md:hidden"
    >
      {/* Au-dessus du grain, pseudo-élément positionné qui passerait sinon
          par-dessus la marque. */}
      <Link href={ROUTES.aujourdhui} className="rounded-galet relative z-10">
        <Marque ton="papier" taille={TAILLE_DE_LA_MARQUE} />
      </Link>
    </header>
  );
}
