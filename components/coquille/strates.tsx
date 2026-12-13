"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HAUTEUR_STRATES, LARGEUR_STRATES, strates } from "@/lib/domain/strates";
import { cn } from "@/lib/fusion-des-classes";
import { SURFACES, variableDe, type Surface } from "./surfaces";

/**
 * La jointure entre deux panneaux. Les veines ne bougent qu'au défilement, la
 * haute deux fois plus : l'écart fait la profondeur.
 */

/**
 * Les deux veines, du haut vers le bas : un relief qui s'éclaire ou s'assombrit
 * d'un cran à la fois, jamais un gris. Au-dessus ou au-dessous d'un clair, les
 * terrasses de l'ouverture ; entre deux sombres, l'un qui se fond dans l'autre.
 */
function teintesDesVeines(de: Surface, vers: Surface): [string, string] {
  if (SURFACES[de].sombre && SURFACES[vers].sombre) {
    const fondu = (part: number) =>
      `color-mix(in oklab, ${variableDe(de)} ${part}%, ${variableDe(vers)})`;

    return [fondu(62), fondu(28)];
  }

  return SURFACES[de].sombre || SURFACES[vers].sombre
    ? ["var(--ciel-teinte)", "var(--terre)"]
    : ["var(--ciel-teinte)", "var(--surface-ombre)"];
}

/** Sur une traversée complète, en unités de viewBox. */
const DERIVE_HAUTE = 1.3;
const DERIVE_BASSE = 0.6;

/**
 * La coupe, elle, ne bouge pas : elle porte la surface du dessous jusqu'en bas
 * de la bande, et la décaler découvrirait une couture d'un pixel.
 *
 * `enBord` : la coupe est le bord haut d'une feuille de la page publique (voir
 * `PileDeFeuilles`). La bande se pose alors au-dessus de la feuille, sans fond
 * à elle : c'est la feuille d'avant qu'on voit entre les veines. Rangée, elle
 * dessine l'onglet de la feuille d'avant ; sa première veine en garde la
 * teinte, et c'est ce qui la lie à elle. Pour qu'elle se lise pourtant comme
 * le bord de la feuille de devant :
 * - une lisière claire sur sa crête, la tranche qui prend la lumière ;
 * - deux ombres vers le haut, une courte et dense au ras de la crête, une
 *   large et douce, portées sur la feuille d'avant ;
 * - le voile de sa feuille (`--voile`, voir `PileDeFeuilles`), qu'elle prend
 *   avec elle ;
 * - des coins arrondis aux deux bouts de la crête, qui en font le bord d'une
 *   feuille posée plutôt qu'une bande.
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
  const { coupe, veines, lisiere } = strates(graine);
  const bande = useRef<HTMLDivElement>(null);
  const immobile = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: bande,
    offset: ["start end", "end start"],
  });

  const deriveHaute = useTransform(scrollYProgress, [0, 1], [DERIVE_HAUTE, -DERIVE_HAUTE]);
  const deriveBasse = useTransform(scrollYProgress, [0, 1], [DERIVE_BASSE, -DERIVE_BASSE]);

  const [haute, basse] = teintesDesVeines(de, vers);

  return (
    <div
      ref={bande}
      aria-hidden
      className={
        enBord
          ? "bord-de-feuille pointer-events-none absolute bottom-[calc(100%-1px)] left-0 z-20 h-8 w-full md:h-12"
          : `relative h-8 w-full md:h-14 ${SURFACES[de].fond}`
      }
    >
      <svg
        viewBox={`0 0 ${LARGEUR_STRATES} ${HAUTEUR_STRATES}`}
        preserveAspectRatio="none"
        className={cn("absolute inset-0 h-full w-full", enBord && "coupe-en-bord")}
      >
        <motion.path d={veines[0]} fill={haute} style={immobile ? undefined : { y: deriveHaute }} />
        <motion.path d={veines[1]} fill={basse} style={immobile ? undefined : { y: deriveBasse }} />
        <path d={coupe} fill={variableDe(vers)} />
        {enBord ? (
          <>
            <motion.path
              d={lisiere}
              className="lisiere-de-coupe"
              data-sombre={SURFACES[de].sombre || undefined}
              vectorEffect="non-scaling-stroke"
              style={immobile ? undefined : { y: deriveHaute }}
            />
            {/* Descend sous la bande de ce que la dérive le fait monter. */}
            <motion.path
              d={`${lisiere} V ${HAUTEUR_STRATES + 2 * DERIVE_HAUTE} H 0 Z`}
              className="voile-de-coupe"
              style={immobile ? undefined : { y: deriveHaute }}
            />
          </>
        ) : null}
      </svg>
    </div>
  );
}
