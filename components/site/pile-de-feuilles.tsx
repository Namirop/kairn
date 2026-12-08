"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/fusion-des-classes";

/**
 * La page publique en dossiers : une feuille colle une fois lue, reste un temps
 * seule à l'écran (la tenue, une marge avant la suivante), puis la suivante
 * monte, sa coupe de roche en tête, et s'arrête un onglet plus bas qu'elle. Au
 * pied de la page, le haut de chaque feuille passée reste visible, rangé au
 * sommet de la fenêtre dans l'ordre de lecture.
 *
 * Une feuille couvre la fenêtre depuis sa place, au moins : sous elle, rien ne
 * doit paraître pendant la tenue. Elle colle par son bas, son `top` valant la
 * hauteur de la fenêtre moins la sienne : plus courte que sa place, elle s'y
 * arrête ; plus haute, elle se lit en entier avant de s'arrêter, et recouvre
 * alors un peu des onglets d'au-dessus. Hauteur et `top` se mesurent, et se
 * remesurent à chaque changement de taille : l'essai grandit quand ses
 * concepts arrivent.
 *
 * La profondeur : chaque feuille posée sur une autre la fait reculer, un peu
 * plus petite et un peu plus sombre, et le fond de la pile paraît sur ses
 * côtés. Plus une feuille est ancienne, plus elle est loin.
 *
 * Un lien vers une ancre de la pile est rattrapé : le navigateur viserait la
 * place collée de la cible, pas sa place dans le flux.
 *
 * Mouvement réduit : les feuilles se rangent toujours au défilement, que la
 * main conduit, mais aucune ne recule ni ne s'assombrit.
 */

/**
 * La hauteur d'un onglet, en part de la fenêtre et bornée : assez pour qu'on
 * voie la surface d'une feuille sous la coupe de la suivante, assez peu pour
 * que la dernière tienne sous trois onglets.
 */
const ONGLET = { part: 0.08, minimum: 40, etroit: 52, large: 72 } as const;

/** Ce qu'une feuille perd de sa taille, puis de sa lumière, par feuille posée sur elle. */
const RECUL = 0.025;
const OMBRE = 0.11;
const OMBRE_MAXIMUM = 0.36;

function hauteurDOnglet(fenetre: number) {
  const maximum = window.matchMedia("(min-width: 48rem)").matches ? ONGLET.large : ONGLET.etroit;

  return Math.round(Math.min(maximum, Math.max(ONGLET.minimum, fenetre * ONGLET.part)));
}

export function PileDeFeuilles({ children }: { children: ReactNode }) {
  const pile = useRef<HTMLDivElement>(null);
  const immobile = useReducedMotion() ?? false;

  useEffect(() => {
    const racine = pile.current;

    if (!racine) return;

    const feuilles = Array.from(racine.querySelectorAll<HTMLElement>(":scope > [data-feuille]"));
    const derniere = feuilles.length - 1;
    let attente = 0;

    const placer = () => {
      const fenetre = window.innerHeight;
      const onglet = hauteurDOnglet(fenetre);

      feuilles.forEach((feuille, rang) => {
        if (rang > 0) feuille.style.minHeight = `${fenetre - rang * onglet}px`;
        if (rang < derniere) feuille.style.top = `${fenetre - feuille.offsetHeight}px`;
      });
    };

    const reculer = () => {
      attente = 0;
      if (immobile) return;

      const fenetre = window.innerHeight;

      // Chaque feuille, de 0 quand elle entre par le bas à 1 quand elle est à
      // sa place. Tout se lit avant d'écrire : une lecture après une écriture
      // forcerait la mise en page à chaque feuille.
      const poses = feuilles.map((feuille, rang) => {
        if (rang === 0) return 0;

        const parcours = feuille.offsetHeight;
        const entree = fenetre - feuille.getBoundingClientRect().top;

        return Math.min(1, Math.max(0, entree / parcours));
      });

      let dessus = 0;

      for (let rang = derniere; rang >= 0; rang -= 1) {
        const feuille = feuilles[rang];

        if (!feuille) continue;

        if (dessus > 0) {
          const ombre = Math.min(OMBRE_MAXIMUM, dessus * OMBRE);

          feuille.style.transform = `scale(${(1 - dessus * RECUL).toFixed(4)})`;
          feuille.style.filter = `brightness(${(1 - ombre).toFixed(3)})`;
        } else {
          feuille.style.removeProperty("transform");
          feuille.style.removeProperty("filter");
        }

        dessus += poses[rang] ?? 0;
      }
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

      // La place de la feuille dans le flux : les feuilles d'avant et les
      // tenues qui les séparent, la sienne comprise.
      const marge = (f: HTMLElement) => parseFloat(getComputedStyle(f).marginTop) || 0;
      const avant =
        feuilles.slice(0, rang).reduce((somme, f) => somme + marge(f) + f.offsetHeight, 0) +
        marge(feuille);
      const debut = racine.getBoundingClientRect().top + window.scrollY + avant;
      // Une feuille qui tient sous ses onglets se montre entière, posée à sa
      // place ; une plus haute, depuis la cible, avec sa marge.
      const colle = window.innerHeight - feuille.offsetHeight;
      const retenue = parseFloat(getComputedStyle(cible).scrollMarginTop) || 0;

      window.history.pushState(null, "", lien.hash);
      window.scrollTo({
        top: colle >= 0 ? debut - colle : debut + cible.offsetTop - retenue,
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
        feuille.style.removeProperty("filter");
        feuille.style.removeProperty("min-height");
        feuille.style.removeProperty("top");
      });
    };
  }, [immobile]);

  return (
    /* Remonte sous l'en-tête (`h-20` dans la coquille publique) : le ciel de la
       première feuille passe derrière la capsule. Le fond est celui du tiroir,
       qui paraît sur les côtés des feuilles qui reculent. */
    <div ref={pile} className="-mt-20 bg-stone-900">
      {children}
    </div>
  );
}

/**
 * Une feuille de la pile. `bord` est la coupe qui la sépare de la précédente :
 * posée au-dessus d'elle, elle monte avec elle et passe sur la feuille d'avant,
 * et c'est elle qui dessine l'onglet de la précédente une fois rangée.
 *
 * L'isolation fait de chaque feuille un plan à elle : sans elle, un contenu
 * en `z-10` de la feuille du dessous passerait devant celle qui la recouvre.
 *
 * La hauteur minimale de chaque feuille vient de `PileDeFeuilles`, qui connaît
 * son rang ; la première couvre la fenêtre dès le premier rendu. Le panneau
 * prend toute la hauteur de sa feuille et y centre son contenu. La dernière ne
 * colle pas : rien ne vient la recouvrir, la page finit sur son pied.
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
        "sticky top-0 isolate flex origin-top flex-col first:min-h-svh last:relative",
        // La tenue : la feuille d'avant reste seule le temps de cette marge,
        // deux crans de molette, plus la hauteur de la coupe qui arrive avant
        // la feuille.
        "not-first:mt-[calc(18svh+2rem)] md:not-first:mt-[calc(22svh+3rem)]",
        "[&>section]:flex [&>section]:grow [&>section]:flex-col [&>section>div:not([aria-hidden])]:my-auto",
        className,
      )}
    >
      {bord}
      {children}
    </div>
  );
}
