import type { ReactNode } from "react";
import { Link } from "@/components/coquille/lien";
import { Marque } from "@/components/coquille/marque";
import { ROUTES } from "@/lib/auth/routes";

/**
 * La coquille de l'application sans sa navigation, pour les écrans qu'on voit
 * hors de l'application (l'entrée, une erreur, une adresse perdue). Sur
 * téléphone, la craie sous l'en-tête en feuille ; sur bureau, la feuille de
 * craie dans son cadre de roche. La marque ramène à la page publique.
 *
 * Posée dans l'application (une 404 sous la coquille), elle s'efface : cadre,
 * en-tête et grain sont déjà là, seul le contenu reste. Les `!` : sans eux, les
 * variantes `md:` passent après `in-data-ecran:` et rétablissent le cadre.
 */
export function CoquilleSansNavigation({
  marque = true,
  children,
}: {
  /** Sans elle, l'écran pose lui-même la marque, au centre (l'entrée). */
  marque?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-sol="craie"
      className="bg-surface-craie md:bg-surface-roche md:p-pas-3 flex min-h-dvh flex-1 flex-col in-data-ecran:min-h-0 in-data-ecran:bg-transparent! in-data-ecran:p-0!"
    >
      {marque ? (
        <header
          data-coquille="en-tete"
          className="bg-surface-feuille rounded-b-feuille sticky top-0 z-30 flex h-14 items-center justify-center shadow-(--profondeur-en-tete) in-data-ecran:hidden! md:hidden"
        >
          <Link href={ROUTES.accueil} className="rounded-galet">
            <Marque taille={32} />
          </Link>
        </header>
      ) : null}

      <div className="md:rounded-feuille md:bg-surface-craie grain relative flex flex-1 flex-col in-data-ecran:rounded-none! in-data-ecran:bg-transparent! in-data-ecran:shadow-none! in-data-ecran:after:hidden md:shadow-(--profondeur-feuille)">
        {marque ? (
          <Link
            href={ROUTES.accueil}
            className="rounded-galet left-pas-8 top-pas-8 absolute z-10 hidden in-data-ecran:hidden! md:block"
          >
            <Marque taille={36} />
          </Link>
        ) : null}

        <div className="px-pas-4 py-pas-8 md:py-pas-16 relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col justify-center max-md:in-data-ecran:pb-[calc(var(--barre-basse)+var(--pas-8))]">
          {children}
        </div>
      </div>
    </div>
  );
}
