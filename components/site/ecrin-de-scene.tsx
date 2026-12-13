"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * L'écrin d'une scène du sentier : une démonstration muette, jouée une fois
 * jusqu'au bout, qui s'arrête sur son image finale. Avec une souris, elle part
 * au survol de sa carte ; sur un écran tactile, qui n'a pas de survol, dès
 * qu'elle est bien dans la vue, et de nouveau au toucher.
 *
 * Quitter la carte ne coupe pas la scène : interrompue, elle sauterait à sa
 * fin. Le mouvement lui-même vit dans `accueil.css`, sous `data-joue`, retiré
 * quand la dernière de ses animations est finie.
 */
export function EcrinDeScene({ className, children }: { className?: string; children: ReactNode }) {
  const ecrin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ecrin.current;
    // La carte est celle que `Sentier` compose autour de l'écrin.
    const carte = element?.closest<HTMLElement>(".carte-de-geste");

    if (!element || !carte) return;

    const jouer = () => {
      if (element.hasAttribute("data-joue")) return;

      element.setAttribute("data-joue", "");

      const fins = element.getAnimations({ subtree: true }).map((animation) => animation.finished);

      void Promise.allSettled(fins).then(() => element.removeAttribute("data-joue"));
    };

    if (window.matchMedia("(hover: hover)").matches) {
      carte.addEventListener("pointerenter", jouer);

      return () => carte.removeEventListener("pointerenter", jouer);
    }

    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (entree?.isIntersecting) jouer();
      },
      { threshold: 0.6 },
    );

    observateur.observe(element);
    carte.addEventListener("click", jouer);

    return () => {
      observateur.disconnect();
      carte.removeEventListener("click", jouer);
    };
  }, []);

  return (
    <div ref={ecrin} aria-hidden className="ecrin-de-scene">
      <div className={cn("plateau-de-scene", className)}>{children}</div>
    </div>
  );
}
