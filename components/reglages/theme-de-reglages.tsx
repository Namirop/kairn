import type { ReactNode } from "react";

/**
 * Un thème de la page des réglages : son nom, et ce qu'on y décide.
 *
 * Sur grand écran, le nom tient une colonne à gauche et reste en vue tant
 * qu'on parcourt le thème : celui du signalement est plus haut qu'une fenêtre.
 * Sur téléphone, il vient au-dessus.
 */
export function ThemeDeReglages({
  id,
  titre,
  children,
}: {
  /** L'ancre du thème, qui nomme aussi la section pour un lecteur d'écran. */
  id: string;
  titre: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="gap-pas-4 lg:gap-x-pas-12 grid lg:grid-cols-[12rem_minmax(0,1fr)]"
    >
      <h2
        id={id}
        className="text-corps lg:top-pas-8 leading-snug font-semibold text-stone-900 lg:sticky lg:self-start"
      >
        {titre}
      </h2>

      <div className="min-w-0">{children}</div>
    </section>
  );
}
