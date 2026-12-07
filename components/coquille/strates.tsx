"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HAUTEUR_STRATES, LARGEUR_STRATES, strates } from "@/lib/domain/strates";
import { cn } from "@/lib/fusion-des-classes";
import { SURFACES, variableDe, type Surface } from "./surfaces";

/**
 * La jointure entre deux panneaux : une coupe de roche, étirée sur toute la
 * largeur (`preserveAspectRatio="none"`).
 *
 * Les veines se mêlent à `--stone-500` par `color-mix` plutôt que d'interpoler
 * entre les deux surfaces : entre le papier et l'ombre, l'écart est trop faible
 * pour se voir. Elles ne bougent qu'au défilement, jamais seules, et la plus
 * haute dérive deux fois plus que l'autre : c'est l'écart de vitesse qui fait
 * la profondeur.
 */

/** Dérive de chaque veine sur une traversée complète, en unités de viewBox. */
const DERIVE_HAUTE = 1.3;
const DERIVE_BASSE = 0.6;

/**
 * La coupe, elle, ne bouge pas : elle porte la surface du dessous jusqu'en bas
 * de la bande, et la décaler découvrirait une couture d'un pixel.
 *
 * `enBord` : la coupe est le bord haut d'une feuille de la page publique (voir
 * `PileDeFeuilles`). La bande se pose alors au-dessus de la feuille, sans fond
 * à elle : c'est la feuille d'avant qu'on voit entre les veines. Elle porte une
 * ombre vers le haut, qui dit que la feuille passe par-dessus. Sa hauteur vient
 * de la feuille, qui en a besoin pour la découper.
 */
export function Strates({
  de,
  vers,
  graine,
  enBord = false,
}: {
  de: Surface;
  vers: Surface;
  graine: string;
  enBord?: boolean;
}) {
  const { coupe, veines } = strates(graine);
  const bande = useRef<HTMLDivElement>(null);
  const immobile = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: bande,
    offset: ["start end", "end start"],
  });

  const deriveHaute = useTransform(scrollYProgress, [0, 1], [DERIVE_HAUTE, -DERIVE_HAUTE]);
  const deriveBasse = useTransform(scrollYProgress, [0, 1], [DERIVE_BASSE, -DERIVE_BASSE]);

  const veine = (surface: Surface, part: number) =>
    `color-mix(in oklab, ${variableDe(surface)} ${part}%, var(--stone-500))`;

  return (
    <div
      ref={bande}
      aria-hidden
      className={
        enBord
          ? "pointer-events-none absolute bottom-[calc(100%-1px)] left-0 z-20 h-(--hauteur-du-bord) w-full"
          : `relative h-8 w-full md:h-14 ${SURFACES[de].fond}`
      }
    >
      <svg
        viewBox={`0 0 ${LARGEUR_STRATES} ${HAUTEUR_STRATES}`}
        preserveAspectRatio="none"
        className={cn(
          "absolute inset-0 h-full w-full",
          enBord &&
            "drop-shadow-[0_-6px_14px_color-mix(in_oklab,var(--stone-900)_22%,transparent)]",
        )}
      >
        <motion.path
          d={veines[0]}
          fill={veine(de, 78)}
          style={immobile ? undefined : { y: deriveHaute }}
        />
        <motion.path
          d={veines[1]}
          fill={veine(vers, 62)}
          style={immobile ? undefined : { y: deriveBasse }}
        />
        <path d={coupe} fill={variableDe(vers)} />
      </svg>
    </div>
  );
}
