"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ReviewRating } from "@/lib/db/types";

/**
 * La notation, lue comme une graduation : une rangée de largeurs égales dans
 * l'ordre, ses deux bouts nommés dessous.
 *
 * Aucun niveau n'est mis en avant : ce serait suggérer une réponse, et pousser
 * vers le haut fausserait la planification du concept.
 *
 * Sur mobile, deux colonnes : quatre boutons pleine largeur repousseraient la
 * question hors de l'écran.
 *
 * Au clavier, les chiffres 1 à 4 notent dans le même ordre, sans quitter la
 * réponse des yeux.
 */

/** Les quatre niveaux, dans l'ordre de la graduation. */
export const NIVEAUX: ReviewRating[] = ["AGAIN", "HARD", "GOOD", "EASY"];

/** La touche de chaque niveau, au même rang. */
const TOUCHES = ["1", "2", "3", "4"];

/**
 * Le rang que désigne une frappe, ou -1. Sur un clavier AZERTY, la rangée du
 * haut donne « & é " ' » sans Maj : c'est alors la position de la touche qui
 * dit le chiffre gravé dessus.
 */
function rangDeLaFrappe(evenement: KeyboardEvent): number {
  const parLeCaractere = TOUCHES.indexOf(evenement.key);

  if (parLeCaractere >= 0) return parLeCaractere;

  const chiffre = /^(?:Digit|Numpad)([1-4])$/.exec(evenement.code)?.[1];

  return chiffre ? Number(chiffre) - 1 : -1;
}

/**
 * Une frappe qui vise un champ n'est pas une note : le signalement ouvre une
 * zone de texte sous la question, et un « 3 » tapé dedans doit y rester.
 */
function viseUnChamp(cible: EventTarget | null): boolean {
  if (!(cible instanceof HTMLElement)) return false;

  return cible.isContentEditable || cible.closest("input, textarea, select") !== null;
}

export function BarreDeNotation({
  enCours,
  onNoter,
}: {
  enCours: boolean;
  onNoter: (note: ReviewRating) => void;
}) {
  const t = useTranslations("revision.question.notation");

  useEffect(() => {
    if (enCours) return;

    function auClavier(evenement: KeyboardEvent) {
      if (evenement.repeat || evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;
      if (viseUnChamp(evenement.target)) return;

      const note = NIVEAUX[rangDeLaFrappe(evenement)];

      if (!note) return;

      evenement.preventDefault();
      onNoter(note);
    }

    window.addEventListener("keydown", auClavier);
    return () => window.removeEventListener("keydown", auClavier);
  }, [enCours, onNoter]);

  return (
    <div>
      <p className="text-corps font-semibold text-stone-900">{t("question")}</p>

      <div className="gap-pas-2 mt-pas-3 grid grid-cols-2 sm:grid-cols-4">
        {NIVEAUX.map((note, rang) => (
          <Button
            key={note}
            type="button"
            variant="outline"
            disabled={enCours}
            onClick={() => onNoter(note)}
            aria-keyshortcuts={TOUCHES[rang]}
            className="py-pas-4 px-pas-3 h-auto w-full text-center whitespace-normal pointer-coarse:h-auto"
          >
            {/* Le lecteur d'écran a la touche par `aria-keyshortcuts`. */}
            <kbd aria-hidden className="touche-de-note">
              {TOUCHES[rang]}
            </kbd>
            {t(note)}
          </Button>
        ))}
      </div>

      {/* Masqué au lecteur d'écran, qui a déjà les libellés dans l'ordre. */}
      <div
        aria-hidden
        className="mt-pas-2 text-petit hidden justify-between text-stone-500 sm:flex"
      >
        <span>{t("oublie")}</span>
        <span>{t("immediat")}</span>
      </div>
    </div>
  );
}
