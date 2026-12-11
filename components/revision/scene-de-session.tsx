import type { ReactNode } from "react";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";

/**
 * La scène d'un passage de questions : la colonne où l'on répond, et la bande
 * qui dit où l'on en est.
 *
 * La bande vient en premier dans le document : un lecteur d'écran entend le
 * cadre avant la question. Elle passe à droite (`lg:order-2`) dès qu'il y a la
 * largeur d'une colonne.
 *
 * La colonne tient une carte, au milieu : une question à la fois. Elle reste
 * plus large que la mesure de lecture, car une question est un titre, et serrée
 * à 65 caractères elle se casse en lignes de trois mots.
 *
 * La colonne est une pile en hauteur : l'en-tête en haut, le pied de la carte
 * en bas, et la question au milieu de ce qui reste (`my-auto` dans
 * `CarteQuestion`, et non `justify-center` : quand une question dépasse la
 * fenêtre, les marges tombent à zéro, alors qu'un centrage par le conteneur
 * couperait le haut, devenu inatteignable). Rien ne défile tant que tout tient.
 *
 * Sur grand écran, la bande devient une carte de roche posée dans la feuille,
 * à droite, de toute sa hauteur : la même matière que la carte du cairn de
 * l'accueil, puisqu'elle montre la pile qui monte. Elle colle au haut de la
 * feuille quand une question longue fait défiler.
 */
export function SceneDeSession({
  enTete,
  rail,
  children,
}: {
  /** Ce qui nomme le passage en cours et permet de s'en aller. Facultatif. */
  enTete?: ReactNode;
  /**
   * L'état à montrer à côté des questions. Absent, la scène n'a qu'une colonne :
   * c'est le cas de l'entraînement, qui n'a pas de fin à situer.
   */
  rail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PileDePanneaux sol="session" graine={false}>
      {/* La déclaration que lit la coquille pour se retirer — voir
          `app/styles/coquille.css`. */}
      <div data-passage className="lg:gap-pas-6 lg:p-pas-6 flex flex-1 flex-col lg:flex-row">
        {rail ? (
          // En bande, elle colle au défilement pour rester visible sur une
          // question longue. Elle colle au bord : la coquille s'est retirée.
          <aside
            data-surface="roche"
            className="bg-surface-roche grain grain-clair lg:rounded-carte lg:top-pas-6 relative overflow-hidden text-stone-50 max-lg:sticky max-lg:top-0 max-lg:z-20 lg:sticky lg:order-2 lg:h-[calc(100dvh-2*var(--pas-3)-2*var(--pas-6))] lg:w-80 lg:shrink-0 lg:shadow-(--profondeur-carte-haute) xl:w-88"
          >
            <div className="relative z-10 h-full">{rail}</div>
          </aside>
        ) : null}

        <div className="px-pas-4 md:px-pas-8 pt-pas-4 pb-pas-4 lg:py-pas-4 @container relative flex flex-1 lg:order-1">
          <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col">
            {enTete ? <div className="mb-pas-4 lg:mb-pas-6 shrink-0">{enTete}</div> : null}
            <div className="flex flex-1 flex-col">{children}</div>
          </div>
        </div>
      </div>
    </PileDePanneaux>
  );
}
