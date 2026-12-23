import { Link } from "@/components/coquille/lien";
import { ROUTES } from "@/lib/auth/routes";
import { Marque } from "./marque";

/**
 * L'en-tête de l'application, sur téléphone seulement : la marque, et rien
 * d'autre. Sur bureau, la marque est en tête du rail, et un en-tête vide
 * mangerait la hauteur des écrans.
 *
 * Une feuille posée sur le haut de la craie, coins bas arrondis et ombre
 * courte : le même objet que la feuille du bureau, vu par son bord. La teinte
 * reste chaude, un cran plus claire que la page, et c'est l'ombre qui la
 * détache. Opaque : translucide, le texte défilant se lisait au travers.
 * `z-30`, le rang de la coquille : une page ne monte jamais au-dessus de
 * `z-20`, et à égalité le dernier dans le balisage gagne. Pendant une session,
 * c'est `app/styles/coquille.css` qui le retire, ce qui le garde composant serveur.
 */
const TAILLE_DE_LA_MARQUE = 32;

export function EnTete() {
  return (
    <header
      data-coquille="en-tete"
      className="px-pas-4 bg-surface-feuille rounded-b-feuille sticky top-0 z-30 flex h-14 items-center justify-center shadow-(--profondeur-en-tete) md:hidden"
    >
      <Link href={ROUTES.aujourdhui} className="rounded-galet">
        <Marque taille={TAILLE_DE_LA_MARQUE} />
      </Link>
    </header>
  );
}
