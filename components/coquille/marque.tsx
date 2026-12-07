import { SymboleDeMarque } from "@/components/coquille/symbole-de-marque";
import { MotDeMarque } from "@/components/coquille/mot-de-marque";
import { densiteDuSymbole } from "@/lib/design/marque";

/**
 * La marque : un empilement, un mot, ou les deux.
 *
 * Tout ce qui affiche la marque passe par ici ; la géométrie vient
 * d'`empiler()`. Seule exception : `app/opengraph-image.tsx` recompose le
 * verrouillage en styles en ligne, son moteur de rendu ne lisant pas de classes.
 * Le symbole y reste partagé (`symboleSeul()`).
 *
 * La pierre sur le i et le symbole ne coexistent jamais : le point du i en
 * pierre n'existe que pour le mot seul.
 */

/**
 * `pile` est le verrouillage debout, le mot sous le symbole : la seule forme qui
 * tienne dans le rail, trop étroit pour les deux côte à côte.
 */
export type VarianteDeMarque = "symbole" | "mot" | "verrouillage" | "pile";
export type TonDeMarque = "encre" | "papier";

/** La hauteur du symbole, en pixels, quand l'appelant n'en demande pas d'autre. */
const TAILLE_PAR_DEFAUT = 24;

export function Marque({
  variante = "verrouillage",
  ton = "encre",
  taille = TAILLE_PAR_DEFAUT,
}: {
  variante?: VarianteDeMarque;
  ton?: TonDeMarque;
  /**
   * La hauteur du symbole, en pixels. Elle décide de sa densité — cinq pierres
   * au-dessus du seuil, trois en dessous — et le mot s'aligne dessus.
   */
  taille?: number;
}) {
  const clair = ton === "papier";

  if (variante === "mot") {
    return <MotDeMarque clair={clair} taille={taille} avecPierre />;
  }

  if (variante === "symbole") {
    return <SymboleDeMarque clair={clair} taille={taille} pierres={densiteDuSymbole(taille)} />;
  }

  // Debout, le mot prend la moitié du corps du symbole : à corps égal, il
  // serait plus large que le rail.
  if (variante === "pile") {
    return (
      <span className="gap-pas-2 inline-flex flex-col items-center">
        <SymboleDeMarque clair={clair} taille={taille} pierres={densiteDuSymbole(taille)} />
        <MotDeMarque clair={clair} taille={Math.round(taille / 2)} />
      </span>
    );
  }

  // Le verrouillage suit la même règle de densité que le symbole seul : il se
  // pose aussi dans un en-tête, où cinq pierres sur vingt-quatre pixels feraient
  // un pâté.
  return (
    <span className="gap-pas-2 inline-flex items-center">
      <SymboleDeMarque clair={clair} taille={taille} pierres={densiteDuSymbole(taille)} />
      <MotDeMarque clair={clair} taille={taille} />
    </span>
  );
}
