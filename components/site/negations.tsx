"use client";

import { motion, useReducedMotion } from "motion/react";

export type Negation = { chose: string; raison?: string };

/**
 * Ce que le produit n'est pas, rayé une chose après l'autre quand la liste
 * arrive dans la vue. Le trait est celui qu'on tire à la main : il part de la
 * gauche, accélère, se pose. Rayées ensemble, les trois se liraient comme un
 * style de texte, pas comme un refus.
 *
 * Le trait est un fond de la rature, pas une ligne posée dessus : sur une
 * chose qui passe à la ligne, il court d'une ligne à l'autre au lieu de
 * tomber entre les deux.
 *
 * Mouvement réduit : rayées d'emblée. Le trait n'est pas une décoration, il
 * porte le sens de la liste.
 */
export function Negations({ negations }: { negations: readonly Negation[] }) {
  const immobile = useReducedMotion() ?? false;

  return (
    <ul className="gap-pas-6 flex flex-col">
      {negations.map(({ chose, raison }, rang) => (
        <li key={chose} className="gap-pas-1 flex flex-col">
          <span className="text-[clamp(1.25rem,2vw,1.5rem)] font-medium text-stone-300">
            <motion.s
              className="rature no-underline"
              initial={immobile ? false : { backgroundSize: "0% 2px" }}
              whileInView={{ backgroundSize: "100% 2px" }}
              viewport={{ once: true, amount: 1 }}
              transition={{ duration: 0.7, ease: [0.6, 0, 0.3, 1], delay: 0.2 + rang * 0.5 }}
            >
              {chose}
            </motion.s>
          </span>
          {raison ? <span className="text-stone-400">{raison}</span> : null}
        </li>
      ))}
    </ul>
  );
}
