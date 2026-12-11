import type { ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Un thème de la page des réglages : une carte, son nom en tête, et ce qu'on y
 * décide. Le sommaire de la page vise son titre, qui garde de l'air au-dessus
 * de lui à l'arrivée.
 *
 * La roche est pour l'offre : une carte sombre qui porte des feuilles claires,
 * pour qu'elle se distingue des réglages sans parler plus fort qu'eux.
 */
export function ThemeDeReglages({
  id,
  titre,
  ton = "feuille",
  className,
  children,
}: {
  /** L'ancre du thème, qui nomme aussi la section pour un lecteur d'écran. */
  id: string;
  titre: string;
  ton?: "feuille" | "roche";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "rounded-carte p-pas-4 sm:p-pas-6 md:p-pas-8 min-w-0",
        ton === "roche"
          ? "bg-surface-roche grain grain-clair relative overflow-hidden shadow-(--profondeur-carte-haute)"
          : "bg-surface-feuille shadow-(--profondeur-carte)",
        className,
      )}
    >
      {/* Au-dessus du grain sur la roche seulement. Sur la feuille, un `z-10`
          ferait de chaque thème un contexte d'empilement, et la barre
          d'enregistrement, collée au bas de l'écran, passerait sous le thème
          suivant. */}
      <h2
        id={id}
        className={cn(
          "font-display text-titre-bloc scroll-mt-pas-16 leading-tight font-bold",
          ton === "roche" ? "relative z-10 text-stone-50" : "text-stone-900",
        )}
      >
        {titre}
      </h2>

      <div className={cn("mt-pas-4", ton === "roche" && "relative z-10")}>{children}</div>
    </section>
  );
}
