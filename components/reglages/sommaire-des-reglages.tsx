"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/** La ligne de lecture : le thème dont le titre l'a franchie est celui qu'on lit. */
const LIGNE_DE_LECTURE = 160;

/**
 * Le sommaire des réglages, collant à gauche des cartes. Il suit la lecture :
 * le thème en cours de lecture y est marqué, comme le choix retenu d'une
 * langue, en encre pleine.
 *
 * La feuille défile dans son cadre sur bureau, la fenêtre sur téléphone : on
 * écoute le défilement à la capture, qui remonte de l'un comme de l'autre.
 */
export function SommaireDesReglages({
  intitule,
  sections,
}: {
  intitule: string;
  sections: { id: string; titre: string; icone: ReactNode }[];
}) {
  const [actif, setActif] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    function suivre() {
      const titres = sections
        .map(({ id }) => document.getElementById(id))
        .filter((titre): titre is HTMLElement => titre !== null);

      let lu = titres[0]?.id ?? "";

      for (const titre of titres) {
        if (titre.getBoundingClientRect().top <= LIGNE_DE_LECTURE) lu = titre.id;
      }

      // Au bas de la page, le dernier thème n'atteint jamais la ligne : il est
      // pourtant celui qu'on lit.
      const feuille = titres[0]?.closest("[data-feuille]");
      const defilant =
        feuille && feuille.scrollHeight > feuille.clientHeight
          ? feuille
          : document.scrollingElement;

      if (defilant && defilant.scrollTop + defilant.clientHeight >= defilant.scrollHeight - 4) {
        lu = titres.at(-1)?.id ?? lu;
      }

      setActif(lu);
    }

    suivre();
    document.addEventListener("scroll", suivre, { capture: true, passive: true });

    return () => document.removeEventListener("scroll", suivre, { capture: true });
  }, [sections]);

  return (
    <nav
      aria-label={intitule}
      className="lg:top-pas-8 rounded-carte bg-surface-feuille p-pas-2 hidden shadow-(--profondeur-carte) lg:sticky lg:block"
    >
      <ul className="gap-pas-1 flex flex-col">
        {sections.map(({ id, titre, icone }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={actif === id ? "location" : undefined}
              onClick={() => setActif(id)}
              className={cn(
                "gap-pas-3 px-pas-3 py-pas-2 rounded-champ text-petit flex items-center font-medium transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
                actif === id
                  ? "bg-stone-900 text-stone-50"
                  : "text-stone-700 hover:bg-stone-900/6 hover:text-stone-900",
              )}
            >
              {icone}
              {titre}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
