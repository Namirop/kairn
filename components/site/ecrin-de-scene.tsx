"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * L'écrin d'une scène du sentier : une démonstration muette, qui ne tourne que
 * dans la vue. Hors de la vue, la boucle s'arrête ; elle repart de son début
 * quand on y revient, pour qu'on la voie toujours commencer.
 *
 * Le mouvement lui-même vit dans `accueil.css`, sous `data-en-vue`.
 */
export function EcrinDeScene({ className, children }: { className?: string; children: ReactNode }) {
  const ecrin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ecrin.current;

    if (!element) return;

    const observateur = new IntersectionObserver(
      ([entree]) => {
        element.toggleAttribute("data-en-vue", entree?.isIntersecting ?? false);
      },
      { threshold: 0.35 },
    );

    observateur.observe(element);

    return () => observateur.disconnect();
  }, []);

  return (
    <div ref={ecrin} aria-hidden className={cn("ecrin-de-scene", className)}>
      {children}
    </div>
  );
}
