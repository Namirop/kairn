"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * La page publique en feuilles posées les unes sur les autres : une feuille
 * colle une fois lue, la suivante monte et la recouvre, et celle du dessous
 * recule, un peu plus petite et un peu plus sombre. C'est l'écart de
 * profondeur qui dit qu'on change de sujet.
 *
 * Une feuille colle par son bas : son `top` vaut la hauteur de la fenêtre moins
 * la sienne, pour qu'une feuille plus haute que l'écran se lise en entier avant
 * de s'arrêter. Ce `top` se mesure, et se remesure à chaque changement de
 * taille : l'essai grandit quand ses concepts arrivent.
 *
 * Un lien vers une ancre de la pile est rattrapé : le navigateur viserait la
 * place collée de la cible, pas sa place dans le flux.
 *
 * Mouvement réduit : les feuilles se recouvrent toujours au défilement, que la
 * main conduit, mais rien ne recule.
 */

/** Ce que perd la feuille du dessous, entièrement recouverte. */
const RECUL = 0.05;

export function PileDeFeuilles({ children }: { children: ReactNode }) {
  const pile = useRef<HTMLDivElement>(null);
  const immobile = useReducedMotion() ?? false;

  useEffect(() => {
    const racine = pile.current;

    if (!racine) return;

    const feuilles = Array.from(racine.querySelectorAll<HTMLElement>(":scope > [data-feuille]"));
    let attente = 0;

    const placer = () => {
      const fenetre = window.innerHeight;

      for (const feuille of feuilles.slice(0, -1)) {
        feuille.style.top = `${Math.min(0, fenetre - feuille.offsetHeight)}px`;
      }
    };

    const reculer = () => {
      attente = 0;
      if (immobile) return;

      const fenetre = window.innerHeight;

      feuilles.forEach((feuille, rang) => {
        const suivante = feuilles[rang + 1];

        if (!suivante) return;

        // Collée, la feuille finit au bas de la fenêtre, ou plus haut si elle
        // est plus courte qu'elle : c'est de là que la suivante la recouvre.
        // Mesuré sur sa hauteur et non sur sa boîte, déjà réduite.
        const bas = Math.min(fenetre, feuille.offsetHeight);
        const part = (bas - suivante.getBoundingClientRect().top) / bas;
        const recouvre = Math.min(1, Math.max(0, part));
        const centre = Math.max(feuille.offsetHeight - fenetre, 0) + bas / 2;

        feuille.style.transformOrigin = `50% ${centre}px`;
        feuille.style.transform = recouvre > 0 ? `scale(${1 - recouvre * RECUL})` : "";
        feuille.style.setProperty("--recouvrement", recouvre.toFixed(3));
      });
    };

    const demander = () => {
      if (!attente) attente = requestAnimationFrame(reculer);
    };

    const remesurer = () => {
      placer();
      demander();
    };

    const rattraperLAncre = (evenement: MouseEvent) => {
      if (!(evenement.target instanceof Element)) return;

      const lien = evenement.target.closest("a");

      if (!lien?.hash || lien.pathname !== window.location.pathname) return;

      const cible = document.getElementById(decodeURIComponent(lien.hash.slice(1)));
      const feuille = cible?.closest<HTMLElement>("[data-feuille]");
      const rang = feuille ? feuilles.indexOf(feuille) : -1;

      if (!cible || !feuille || rang < 0) return;

      evenement.preventDefault();

      const avant = feuilles.slice(0, rang).reduce((somme, f) => somme + f.offsetHeight, 0);
      const dedans = cible.offsetTop;
      const marge = parseFloat(getComputedStyle(cible).scrollMarginTop) || 0;
      const debut = racine.getBoundingClientRect().top + window.scrollY;

      window.history.pushState(null, "", lien.hash);
      window.scrollTo({
        top: debut + avant + dedans - marge,
        behavior: immobile ? "auto" : "smooth",
      });
    };

    const observateur = new ResizeObserver(remesurer);

    feuilles.forEach((feuille) => observateur.observe(feuille));
    remesurer();
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", remesurer);
    document.addEventListener("click", rattraperLAncre);

    return () => {
      cancelAnimationFrame(attente);
      observateur.disconnect();
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", remesurer);
      document.removeEventListener("click", rattraperLAncre);
      feuilles.forEach((feuille) => {
        feuille.style.removeProperty("transform");
        feuille.style.removeProperty("--recouvrement");
      });
    };
  }, [immobile]);

  return (
    /* Remonte sous l'en-tête (`h-20` dans la coquille publique) : le ciel de la
       première feuille passe derrière la capsule. Le fond de nuit est ce que
       découvre une feuille qui recule. */
    <div ref={pile} className="-mt-20 bg-stone-900">
      {children}
    </div>
  );
}

/**
 * Une feuille de la pile. `bord` est la coupe qui la sépare de la précédente :
 * posée au-dessus d'elle, elle monte avec elle et passe sur la feuille d'avant.
 *
 * L'isolation fait de chaque feuille un plan à elle : sans elle, un contenu
 * en `z-10` de la feuille du dessous passerait devant celle qui la recouvre.
 */
export function Feuille({
  bord,
  className,
  children,
}: {
  bord?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-feuille
      className={cn(
        "sticky top-0 isolate flex flex-col last:relative",
        // Le voile de la feuille qui recule, au-dessus de tout son contenu.
        "after:pointer-events-none after:absolute after:inset-0 after:z-30 after:bg-stone-900 after:opacity-[calc(var(--recouvrement,0)*0.42)] after:content-['']",
        className,
      )}
    >
      {bord}
      {children}
    </div>
  );
}
