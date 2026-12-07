"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";
import { useTranslations } from "next-intl";
import type { ExempleDeDepot } from "@/lib/domain/invites-de-depot";

/**
 * Le plateau posé à côté du champ de l'essai : ce qu'un dépôt peut donner, sur
 * l'exemple choisi — un concept, une question, son retour. Il remplit la
 * colonne du titre et dit le résultat avant qu'on dépose quoi que ce soit.
 *
 * Les trois pièces sont posées à des profondeurs différentes : au défilement,
 * la plus proche bouge le plus. Elles se reposent, décalées, quand l'exemple
 * change (`key`) : un remplacement sec se lirait comme un rechargement.
 *
 * Mouvement réduit : les pièces sont posées, rien ne flotte ni ne glisse.
 */

/** Le déplacement de chaque pièce sur une traversée de l'écran, en pixels. */
const PROFONDEURS = [14, 28, 40] as const;

export function ApercuDuDepot({ exemple }: { exemple: ExempleDeDepot }) {
  const t = useTranslations("site.essai");
  const plateau = useRef<HTMLElement>(null);
  const immobile = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: plateau, offset: ["start end", "end start"] });
  const { apercu } = exemple;

  return (
    <figure ref={plateau} className="plateau-de-lessai" aria-label={t("apercu.titre")}>
      <figcaption className="text-mono top-pas-6 left-pas-6 right-pas-6 absolute font-mono text-stone-500">
        {t("apercu.legende", { etiquette: exemple.etiquette })}
      </figcaption>

      <Piece
        key={`concept-${exemple.etiquette}`}
        profondeur={PROFONDEURS[0]}
        defilement={scrollYProgress}
        immobile={immobile}
        rang={0}
        className="piece-concept"
      >
        <span className="text-mono mb-pas-1 block font-mono text-stone-500">
          {t("apercu.concept")}
        </span>
        <p className="text-petit leading-snug text-stone-900">{apercu.concept}</p>
      </Piece>

      <Piece
        key={`question-${exemple.etiquette}`}
        profondeur={PROFONDEURS[1]}
        defilement={scrollYProgress}
        immobile={immobile}
        rang={1}
        className="piece-question"
      >
        <span className="text-mono mb-pas-1 block font-mono text-stone-500">
          {t(`libelleFormat.${apercu.format}`)}
        </span>
        <p className="leading-snug font-medium text-stone-900">
          {apercu.enonce[0]}
          {apercu.enonce.length === 2 ? (
            <>
              {" "}
              <span aria-hidden className="trou-de-lapercu" /> <span className="sr-only">…</span>
              {apercu.enonce[1]}
            </>
          ) : null}
        </p>

        {apercu.options ? (
          <ul className="mt-pas-3 gap-pas-2 flex flex-wrap">
            {apercu.options.map((option) => (
              <li
                key={option}
                className="rounded-galet px-pas-3 py-pas-1 text-petit border border-stone-100"
              >
                {option}
              </li>
            ))}
          </ul>
        ) : null}
      </Piece>

      <Piece
        key={`retour-${exemple.etiquette}`}
        profondeur={PROFONDEURS[2]}
        defilement={scrollYProgress}
        immobile={immobile}
        rang={2}
        className="piece-retour"
      >
        <span className="rounded-galet px-pas-4 py-pas-2 text-petit gap-pas-2 inline-flex items-center bg-stone-900 font-medium text-stone-50">
          <span aria-hidden className="bg-lichen size-2 rounded-full" />
          {t("apercu.retour", { jours: apercu.retour })}
        </span>
      </Piece>
    </figure>
  );
}

function Piece({
  profondeur,
  defilement,
  immobile,
  rang,
  className,
  children,
}: {
  profondeur: number;
  defilement: MotionValue<number>;
  immobile: boolean;
  rang: number;
  className: string;
  children: ReactNode;
}) {
  const y = useTransform(defilement, [0, 1], [profondeur, -profondeur]);

  return (
    <motion.div
      className={`piece-de-lapercu ${className}`}
      style={immobile ? undefined : { y, animationDelay: `${rang * 110}ms` }}
    >
      {children}
    </motion.div>
  );
}
