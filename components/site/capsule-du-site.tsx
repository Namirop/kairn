"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * La capsule de l'en-tête public. Sur une page à ciel, elle reste translucide
 * tant que le ciel occupe l'écran, puis prend l'encre de la nuit : translucide
 * sur une surface claire, elle serait illisible. Sans ciel, la feuille de style
 * la rend pleine d'emblée (`ciel.css`), sans attendre ce script.
 *
 * L'effet suit le chemin : la coquille survit à la navigation entre pages
 * publiques, et le ciel d'arrivée n'est pas celui du départ.
 */

/** La part du ciel à dépasser : au-delà, la capsule passe sur la feuille suivante. */
const PART_DU_CIEL = 0.55;

export function CapsuleDuSite({ children }: { children: ReactNode }) {
  const capsule = useRef<HTMLDivElement>(null);
  const chemin = usePathname();

  useEffect(() => {
    const element = capsule.current;
    const ciel = document.querySelector<HTMLElement>(".ciel");

    if (!element) return;
    if (!ciel) {
      element.removeAttribute("data-plein");

      return;
    }

    let attente = 0;
    const mesurer = () => {
      attente = 0;
      element.toggleAttribute("data-plein", window.scrollY > ciel.offsetHeight * PART_DU_CIEL);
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
      className="capsule-du-site rounded-galet gap-pas-3 px-pas-2 mx-auto flex h-14 w-full max-w-7xl items-center justify-between md:h-[3.75rem] 2xl:max-w-[96rem]"
    >
      {children}
    </div>
  );
}
