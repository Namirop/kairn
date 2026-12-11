"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * L'écrin d'une scène du sentier : une démonstration muette, qui joue sous la
 * main. Avec une souris, elle tourne au survol de sa carte, une seule à la
 * fois ; sur un écran tactile, qui n'a pas de survol, elle tourne tant qu'elle
 * est dans la vue. Elle repart de son début à chaque fois.
 *
 * Le mouvement lui-même vit dans `accueil.css`, sous `data-joue`.
 */
export function EcrinDeScene({ className, children }: { className?: string; children: ReactNode }) {
  const ecrin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ecrin.current;

    if (!element) return;

    const jouer = (oui: boolean) => element.toggleAttribute("data-joue", oui);

    // La carte est celle que `Sentier` compose autour de l'écrin.
    const carte = element.closest<HTMLElement>(".carte-de-geste");

    if (carte && window.matchMedia("(hover: hover)").matches) {
      const entrer = () => jouer(true);
      const sortir = () => jouer(false);

      carte.addEventListener("pointerenter", entrer);
      carte.addEventListener("pointerleave", sortir);

      return () => {
        carte.removeEventListener("pointerenter", entrer);
        carte.removeEventListener("pointerleave", sortir);
      };
    }

    const observateur = new IntersectionObserver(
      ([entree]) => jouer(entree?.isIntersecting ?? false),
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
