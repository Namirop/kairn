import { Cairn } from "@/components/cairn/cairn";
import { PierreAVenir } from "@/components/cairn/pierre-a-venir";

/**
 * L'empilement seul, dans la case de roche : pierres claires, sommet en
 * lichen. La série et le niveau sont dans `ProgressionDuCairn`, le décompte
 * contre le titre dans `TitreDuCairn`.
 *
 * La colonne prend la hauteur que la case laisse entre le titre et la
 * progression, et pose le cairn au bas de cet espace : un cairn repose sur
 * quelque chose, il ne flotte pas au milieu.
 */
export function ColonneCairn({ retenus, graines }: { retenus: number; graines: string[] }) {
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-end">
      {/* À zéro, on marque la place de la première pierre (`PierreAVenir`),
          dans une boîte resserrée : une pierre seule est large et plate. */}
      {retenus === 0 ? (
        <div className="mx-auto h-28 w-full max-w-64 md:h-36">
          <PierreAVenir clair />
        </div>
      ) : (
        /* Le dessin donne sa hauteur : celle d'un empilement suit son nombre de
           pierres. C'est le SVG qui porte le ratio (`h-auto`, tiré du viewBox),
           pas un `aspect-ratio` sur la boîte : Safari iOS laisse cette hauteur à
           `auto` dans cette pile, et le SVG débordait sur la bande de
           progression. Les bornes `max-h` reprennent la main passé une dizaine
           de pierres. */
        <div className="mx-auto w-full max-w-72 md:max-w-[30rem]">
          <Cairn
            nombre={retenus}
            graines={graines}
            clair
            className="h-auto max-h-64 md:max-h-[22rem]"
          />
        </div>
      )}
    </div>
  );
}
