import { useId } from "react";
import { LARGEUR_VUE } from "@/lib/domain/cairn-empilement";

/**
 * L'ombre d'un cairn posé dehors, sur la terre de l'ouverture. Deux taches : une
 * courte et dense, au ras de la pierre de base, qui dit qu'elle touche ; une
 * large et pâle, qui dit que le sol continue.
 *
 * Dessinée dans la vue du cairn, au niveau zéro où la base repose : une ombre
 * posée à côté du dessin glisserait sous lui dès que la boîte change de
 * proportions, et le cairn flotterait. Un dégradé plutôt qu'un flou : il suit
 * la taille du dessin.
 */
export function OmbreAuSol() {
  const id = useId();
  const milieu = LARGEUR_VUE / 2;

  return (
    <>
      <radialGradient id={id}>
        <stop offset="0%" stopColor="var(--ombre-du-cairn)" />
        <stop offset="55%" stopColor="var(--ombre-du-cairn)" stopOpacity={0.6} />
        <stop offset="100%" stopColor="var(--ombre-du-cairn)" stopOpacity={0} />
      </radialGradient>
      <ellipse cx={milieu} cy={0.6} rx={46} ry={4.6} fill={`url(#${id})`} opacity={0.34} />
      <ellipse cx={milieu} cy={-0.4} rx={34} ry={2.2} fill={`url(#${id})`} opacity={0.75} />
    </>
  );
}
