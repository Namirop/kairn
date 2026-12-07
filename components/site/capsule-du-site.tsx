"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * La capsule de l'en-tête public. Sur une page à ciel, elle reste translucide
 * tant que le ciel occupe l'écran, puis prend l'encre de la nuit : translucide
 * sur une surface claire, elle serait illisible. Sans ciel, la feuille de style
 * la rend pleine d'emblée (`ciel.css`), sans attendre ce script.
 *
 * Elle s'efface quand on descend, pour laisser la page à ce qu'on lit, et
 * revient dès qu'on remonte : remonter, c'est chercher où aller. Jamais pendant
 * que le focus est dedans, où elle disparaîtrait sous le clavier.
 *
 * L'effet suit le chemin : la coquille survit à la navigation entre pages
 * publiques, et le ciel d'arrivée n'est pas celui du départ.
 */

/** La part du ciel passée ou recouverte au-delà de laquelle la capsule devient pleine. */
const PART_DU_CIEL = 0.55;

/**
 * Où le ciel finit à l'écran : son bas, ou plus haut le bord de la feuille qui
 * le recouvre. Dans la pile de l'accueil, le ciel reste collé en haut pendant
 * qu'on défile : c'est la feuille suivante qui le fait passer.
 */
function finDuCiel(ciel: HTMLElement): number {
  const bas = ciel.getBoundingClientRect().bottom;
  const recouvrante = ciel.closest("[data-feuille]")?.nextElementSibling;

  return recouvrante instanceof HTMLElement
    ? Math.min(bas, recouvrante.getBoundingClientRect().top)
    : bas;
}

/** En deçà, la capsule reste : en haut de page, elle est la seule navigation. */
const HAUT_DE_PAGE_PX = 96;

/** Le défilement en deçà duquel on ne lit pas de sens : un tremblé du pouce. */
const TREMBLE_PX = 6;

export function CapsuleDuSite({ children }: { children: ReactNode }) {
  const capsule = useRef<HTMLDivElement>(null);
  const chemin = usePathname();

  useEffect(() => {
    const element = capsule.current;
    const ciel = document.querySelector<HTMLElement>(".ciel");

    if (!element) return;

    let attente = 0;
    let precedent = window.scrollY;
    const mesurer = () => {
      attente = 0;
      const position = window.scrollY;
      const ecart = position - precedent;

      if (ciel) {
        element.toggleAttribute(
          "data-plein",
          finDuCiel(ciel) < ciel.offsetHeight * (1 - PART_DU_CIEL),
        );
      } else {
        element.removeAttribute("data-plein");
      }

      if (position < HAUT_DE_PAGE_PX || element.contains(document.activeElement)) {
        element.removeAttribute("data-cache");
      } else if (Math.abs(ecart) > TREMBLE_PX) {
        element.toggleAttribute("data-cache", ecart > 0);
      } else {
        return;
      }

      precedent = position;
    };
    const demander = () => {
      if (!attente) attente = requestAnimationFrame(mesurer);
    };

    mesurer();
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", demander);

    return () => {
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", demander);
    };
  }, [chemin]);

  return (
    <div
      ref={capsule}
      className="capsule-du-site rounded-galet gap-pas-3 px-pas-2 pointer-events-auto mx-auto flex h-14 w-full max-w-[56rem] items-center justify-between md:h-[3.75rem]"
    >
      {children}
    </div>
  );
}
