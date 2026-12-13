"use client";

import type { ReactNode } from "react";
import { useVenirEnVue } from "@/components/revision/use-venir-en-vue";

/**
 * La réponse et le geste qui suit, amenés en vue ensemble : sur téléphone,
 * « Continuer » resterait sinon sous le pli. Ce qui flotte en bas d'un téléphone
 * et masquerait le bouton est retranché par la page (`app/styles/coquille.css`).
 */
export function SuiteDeLaQuestion({ children }: { children: ReactNode }) {
  const suite = useVenirEnVue<HTMLDivElement>();

  return (
    <div ref={suite} className="mt-pas-scene md:scroll-mb-[var(--pas-8)]">
      {children}
    </div>
  );
}
