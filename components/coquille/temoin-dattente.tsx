"use client";

import { createPortal } from "react-dom";
import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";

/**
 * Le trait en haut de l'écran pendant que la page demandée arrive. Next garde
 * l'ancienne page en place jusque-là : sans lui, on croit avoir raté son appui.
 *
 * Dans `body` et non dans le lien : une capsule qui se transforme ou floute son
 * fond deviendrait le repère d'un élément fixe, et le trait s'y enfermerait.
 */
export function TemoinDAttente() {
  const { pending } = useLinkStatus();

  return pending ? <TraitDAttente /> : null;
}

function TraitDAttente() {
  const t = useTranslations("tableau.commun");

  return createPortal(
    <div role="status" className="trait-dattente">
      <span className="sr-only">{t("chargement")}</span>
    </div>,
    document.body,
  );
}
