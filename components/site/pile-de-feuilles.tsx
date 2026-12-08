"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * La page publique en feuilles posées les unes sur les autres : une feuille
 * colle une fois lue, reste un temps à l'écran (la tenue, une marge avant la
 * suivante), puis la suivante monte et la recouvre, sa coupe de roche en tête.
 *
 * La profondeur vient de l'écart de vitesse : la feuille recouverte remonte
 * encore un peu pendant qu'on la couvre, bien moins vite que celle qui arrive,
 * et s'assombrit davantage vers le bas, là où l'autre la recouvre. Rien ne
 * rétrécit ni ne se découpe : aucun bord de feuille ne paraît à l'écran.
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
 * main conduit, mais celle du dessous ne bouge ni ne s'assombrit.
 */

/**
 * Ce que la feuille recouverte remonte pendant qu'on la couvre, en part de la
 * fenêtre : la suivante parcourt la fenêtre entière dans le même temps.
 */
const DERIVE = 0.16;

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

    const recouvrir = () => {
      attente = 0;
      if (immobile) return;

      const fenetre = window.innerHeight;

      feuilles.forEach((feuille, rang) => {
        const suivante = feuilles[rang + 1];

        if (!suivante) return;

        // Collée, la feuille finit au bas de la fenêtre, ou plus haut si elle
        // est plus courte qu'elle : c'est de là que la suivante la recouvre.
        const bas = Math.min(fenetre, feuille.offsetHeight);
        const part = Math.min(1, Math.max(0, (bas - suivante.getBoundingClientRect().top) / bas));

        feuille.style.transform =
          part > 0 ? `translateY(${(-part * DERIVE * fenetre).toFixed(1)}px)` : "";
        feuille.style.setProperty("--recouvrement", part.toFixed(3));
      });
    };

    const demander = () => {
      if (!attente) attente = requestAnimationFrame(recouvrir);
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

      // La place de la feuille dans le flux : les feuilles d'avant et les
      // tenues qui les séparent, la sienne comprise.
      const marge = (f: HTMLElement) => parseFloat(getComputedStyle(f).marginTop) || 0;
      const avant =
        feuilles.slice(0, rang).reduce((somme, f) => somme + marge(f) + f.offsetHeight, 0) +
        marge(feuille);
      const dedans = cible.offsetTop;
      const retenue = parseFloat(getComputedStyle(cible).scrollMarginTop) || 0;
      const debut = racine.getBoundingClientRect().top + window.scrollY;

      window.history.pushState(null, "", lien.hash);
      window.scrollTo({
        top: debut + avant + dedans - retenue,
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
       première feuille passe derrière la capsule. */
    <div ref={pile} className="-mt-20">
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
 *
 * Une feuille couvre au moins la fenêtre : pendant la tenue, rien ne doit
 * paraître sous elle. Son panneau prend toute sa hauteur et y centre son
 * contenu. La dernière, que rien ne vient recouvrir, garde la sienne : la
 * page finit sur son pied, pas sur du vide.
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
        "sticky top-0 isolate flex flex-col not-last:min-h-svh last:relative",
        // La tenue : la feuille d'avant reste seule à l'écran le temps de cette marge.
        "not-first:mt-[30svh] md:not-first:mt-[45svh]",
        "[&>section]:flex [&>section]:grow [&>section]:flex-col [&>section>div:not([aria-hidden])]:my-auto",
        // Le voile de la feuille recouverte, plus dense vers le bas, où l'autre arrive.
        "after:pointer-events-none after:absolute after:inset-0 after:z-30 after:bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--stone-900)_30%,transparent),color-mix(in_oklab,var(--stone-900)_75%,transparent))] after:opacity-(--recouvrement,0) after:content-['']",
        className,
      )}
    >
      {bord}
      {children}
    </div>
  );
}
