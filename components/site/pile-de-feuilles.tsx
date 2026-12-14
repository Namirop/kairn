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
 * arrête ; plus haute, elle se lit en entier avant de s'arrêter. Hauteur et
 * `top` se mesurent, et se remesurent à chaque changement de taille : l'essai
 * grandit quand ses concepts arrivent.
 *
 * Sur un écran trop bas pour qu'une feuille tienne sous ses onglets, elle
 * pousse en arrivant les feuilles rangées vers le haut, et leurs onglets se
 * partagent la place qui reste au-dessus d'elle : aucun ne disparaît.
 *
 * La profondeur : chaque feuille posée sur une autre la voile un peu, et la
 * crête de la suivante porte son ombre sur elle (voir `Strates`). Rien ne
 * rétrécit : une feuille garde toute la largeur, sans bord coupé sur les côtés.
 *
 * Un lien vers une ancre de la pile est rattrapé : le navigateur viserait la
 * place collée de la cible, pas sa place dans le flux.
 *
 * Mouvement réduit : les feuilles se rangent toujours au défilement, que la
 * main conduit, mais aucune n'est poussée ni ne se voile.
 */

/**
 * La hauteur d'un onglet, en part de la fenêtre et bornée : assez pour qu'on
 * voie la surface d'une feuille sous la coupe de la suivante, assez peu pour
 * que la dernière tienne sous trois onglets.
 */
const ONGLET = { part: 0.08, minimum: 40, etroit: 52, large: 72 } as const;

/** Ce que prend le voile d'une feuille (`accueil.css`) par feuille posée sur elle. */
const VOILE = 0.12;
const VOILE_MAXIMUM = 0.3;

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
    // Ce dont chaque feuille est poussée vers le haut, retiré de sa mesure à
    // l'image suivante : la page la pose, la poussée s'y ajoute.
    const poussees = feuilles.map(() => 0);
    let attente = 0;

    const placer = () => {
      const fenetre = window.innerHeight;
      const onglet = hauteurDOnglet(fenetre);

      feuilles.forEach((feuille, rang) => {
        if (rang > 0) feuille.style.minHeight = `${fenetre - rang * onglet}px`;
        if (rang < derniere) feuille.style.top = `${fenetre - feuille.offsetHeight}px`;
      });
    };

    const ranger = () => {
      attente = 0;
      if (immobile) return;

      const fenetre = window.innerHeight;

      // Tout se lit avant d'écrire : une lecture après une écriture forcerait
      // la mise en page à chaque feuille.
      const hauts = feuilles.map(
        (feuille, rang) => feuille.getBoundingClientRect().top - (poussees[rang] ?? 0),
      );
      // Chaque feuille, de 0 quand elle entre par le bas à 1 quand elle est à
      // sa place.
      const poses = feuilles.map((feuille, rang) =>
        rang === 0
          ? 0
          : Math.min(1, Math.max(0, (fenetre - (hauts[rang] ?? fenetre)) / feuille.offsetHeight)),
      );

      // Chaque feuille rangée garde au moins sa part de la place au-dessus de
      // la suivante : la feuille de rang n en est aux n / (n + 1), et les
      // onglets d'au-dessus se partagent le reste. Celle du dessus ne bouge pas.
      const places = [...hauts];

      for (let rang = derniere - 1; rang >= 1; rang -= 1) {
        const suivante = places[rang + 1] ?? fenetre;

        places[rang] = Math.min(hauts[rang] ?? 0, (rang * suivante) / (rang + 1));
      }

      let dessus = 0;

      for (let rang = derniere; rang >= 0; rang -= 1) {
        const feuille = feuilles[rang];

        if (!feuille) continue;

        const poussee = (places[rang] ?? 0) - (hauts[rang] ?? 0);

        poussees[rang] = poussee;
        feuille.style.transform = poussee < -0.5 ? `translateY(${poussee.toFixed(1)}px)` : "";
        feuille.style.setProperty("--voile", Math.min(VOILE_MAXIMUM, dessus * VOILE).toFixed(3));

        dessus += poses[rang] ?? 0;
      }
    };

    const demander = () => {
      if (!attente) attente = requestAnimationFrame(ranger);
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
      const tenue = (f: HTMLElement) => parseFloat(getComputedStyle(f).marginTop) || 0;
      const avant =
        feuilles.slice(0, rang).reduce((somme, f) => somme + tenue(f) + f.offsetHeight, 0) +
        tenue(feuille);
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
      poussees.fill(0);
      observateur.disconnect();
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", remesurer);
      document.removeEventListener("click", rattraperLAncre);
      feuilles.forEach((feuille) => {
        feuille.style.removeProperty("transform");
        feuille.style.removeProperty("--voile");
        feuille.style.removeProperty("min-height");
        feuille.style.removeProperty("top");
      });
    };
  }, [immobile]);

  return (
    /* Remonte sous l'en-tête (`h-20` dans la coquille publique) : le ciel de la
       première feuille passe derrière la capsule.
       Sur téléphone, les titres des feuilles se calent sur le plus long,
       « quelque chose. », 6,9 fois son corps,
       plus une garde pour un ascenseur : deux lignes partout. */
    <div ref={pile} className="-mt-20 max-md:[--t-h2-site:min(3.5rem,calc((100vw-3rem)/7.4))]">
      {children}
    </div>
  );
}

/**
 * La tenue : le temps qu'une feuille reste seule avant que la suivante monte.
 * Cinq à six crans de molette sur bureau, un bon geste du pouce sur téléphone :
 * moins, et l'élan du défilement emporte la feuille avant qu'on l'ait lue. Plus
 * long pour une feuille qui a plus à regarder.
 *
 * Elle se pose en marge haute de la feuille suivante, pas en marge basse de la
 * feuille tenue : la marge d'une feuille collante compte jusqu'au pied de la
 * pile, et y soulèverait les feuilles rangées.
 */
const TENUE_DE_LA_PRECEDENTE =
  "[[data-tenue=ordinaire]+&]:mt-[calc(45svh+2rem)] md:[[data-tenue=ordinaire]+&]:mt-[calc(55svh+3rem)] " +
  "[[data-tenue=longue]+&]:mt-[calc(60svh+2rem)] md:[[data-tenue=longue]+&]:mt-[calc(80svh+3rem)]";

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
  tenue = "ordinaire",
  className,
  children,
}: {
  bord?: ReactNode;
  tenue?: "ordinaire" | "longue";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-feuille
      data-tenue={tenue}
      className={cn(
        "sticky top-0 isolate flex flex-col first:min-h-svh last:relative",
        TENUE_DE_LA_PRECEDENTE,
        "[&>section]:flex [&>section]:grow [&>section]:flex-col [&>section>div:not([aria-hidden])]:my-auto",
        className,
      )}
    >
      {bord}
      {children}
    </div>
  );
}
