import type { ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Un thème de la page des réglages : une carte, son nom en tête, et ce qu'on y
 * décide. Les cartes se rangent en mosaïque sur grand écran (la page leur donne
 * leur place), l'une sous l'autre sur téléphone.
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
      <h2
        id={id}
        className={cn(
          "font-display text-titre-bloc relative z-10 leading-tight font-bold",
          ton === "roche" ? "text-stone-50" : "text-stone-900",
        )}
      >
        {titre}
      </h2>

      <div className="mt-pas-6 relative z-10">{children}</div>
    </section>
  );
}
