"use client";

import { useRef } from "react";
import { useInView } from "motion/react";

export type Negation = { chose: string; raison?: string };

/**
 * Ce que le produit n'est pas, rayé une chose après l'autre tant que la liste
 * est à l'écran. Le mouvement vit dans `accueil.css`, sous `data-en-vue` ;
 * mouvement réduit, les choses sont rayées d'emblée.
 *
 * La raison reste claire sous la chose rayée : c'est elle qu'on retient.
 */
export function Negations({ negations }: { negations: readonly Negation[] }) {
  const liste = useRef<HTMLUListElement>(null);
  const enVue = useInView(liste, { amount: 0.6 });

  return (
    <ul
      ref={liste}
      data-en-vue={enVue ? "" : undefined}
      className="liste-de-negations gap-pas-6 flex flex-col"
    >
      {negations.map(({ chose, raison }) => (
        <li key={chose} className="gap-pas-1 flex flex-col">
          <span className="font-display text-[clamp(1.375rem,2.2vw,1.875rem)] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">
            <s className="rature no-underline">{chose}</s>
          </span>
          {raison ? <span className="max-w-[34em] text-stone-300">{raison}</span> : null}
        </li>
      ))}
    </ul>
  );
}
