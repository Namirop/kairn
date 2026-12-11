"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { changerDeLangueAction } from "@/app/(app)/reglages/langue-action";
import type { Langue } from "@/lib/db/types";
import { LANGUES } from "@/lib/i18n/langues";
import { Reglage } from "./reglage";

/**
 * Chaque langue se nomme dans sa propre langue : quelqu'un qui ne lit pas
 * l'écran courant doit encore reconnaître la sienne.
 */
const NOMS: Record<Langue, string> = {
  // i18n-ignore — un nom de langue s'écrit dans cette langue, quelle que soit l'autre
  FR: "Français",
  EN: "English",
};

/**
 * La langue du compte, en radios natifs habillés. Le choix s'enregistre au
 * clic : un bouton « Enregistrer » pour un seul geste serait un péage.
 */
export function ChoixDeLaLangue({ langue }: { langue: Langue }) {
  const t = useTranslations("compte.reglages.langue");
  const router = useRouter();
  const [choisie, setChoisie] = useState(langue);
  const [enCours, demarrer] = useTransition();
  const [echec, setEchec] = useState(false);

  function choisir(suivante: Langue) {
    if (suivante === choisie) return;

    setChoisie(suivante);
    setEchec(false);
    demarrer(async () => {
      const { ok } = await changerDeLangueAction(suivante);

      if (!ok) {
        setChoisie(langue);
        setEchec(true);
        return;
      }

      router.refresh();
    });
  }

  return (
    <Reglage
      large
      nom="langue"
      intitule={t("intitule")}
      explication={echec ? t("echec") : t("explication")}
      controle={
        <fieldset id="langue" className="gap-pas-2 flex border-0 p-0" disabled={enCours}>
          <legend className="sr-only">{t("intitule")}</legend>
          {LANGUES.map((candidate) => (
            <label
              key={candidate}
              lang={candidate === "EN" ? "en" : "fr"}
              className={`rounded-champ px-pas-3 py-pas-2 text-petit has-[:focus-visible]:outline-accent cursor-pointer border transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                choisie === candidate
                  ? "border-stone-900 bg-stone-900 font-semibold text-stone-50"
                  : "bg-surface-feuille border-stone-900/15 text-stone-700 hover:border-stone-900/40 hover:text-stone-900"
              }`}
            >
              <input
                type="radio"
                name="langue"
                value={candidate}
                checked={choisie === candidate}
                onChange={() => choisir(candidate)}
                className="sr-only"
              />
              {NOMS[candidate]}
            </label>
          ))}
        </fieldset>
      }
    />
  );
}
