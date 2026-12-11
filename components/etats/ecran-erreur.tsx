import type { ReactNode } from "react";
import { PierreAVenir } from "@/components/cairn/pierre-a-venir";
import { CoquilleSansNavigation } from "@/components/coquille/coquille-sans-navigation";

/**
 * Écran d'erreur. Il dit ce qui s'est passé et comment continuer. Il ne
 * s'excuse pas, et il ne montre jamais la trace technique à l'utilisateur.
 *
 * Un palier comme ceux de la session, centré sur la craie, sous l'emplacement
 * vide d'une pierre : la page attendue n'est pas là.
 */
export function EcranErreur({
  code,
  titre,
  explication,
  actions,
}: {
  code: string;
  titre: string;
  explication: string;
  actions: ReactNode;
}) {
  return (
    <CoquilleSansNavigation>
      <div className="flex flex-col items-center text-center">
        <div aria-hidden className="h-28 w-72">
          <PierreAVenir />
        </div>
        <span className="mt-pas-6 text-mono font-mono tracking-[0.14em] text-stone-500 uppercase">
          {code}
        </span>
        <h1 className="mt-pas-3 font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance text-stone-900">
          {titre}
        </h1>
        <p className="mt-pas-4 text-corps max-w-sm leading-relaxed text-pretty text-stone-500">
          {explication}
        </p>
        <div className="mt-pas-8 gap-pas-3 flex flex-col items-center sm:flex-row">{actions}</div>
      </div>
    </CoquilleSansNavigation>
  );
}
