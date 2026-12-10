"use client";

import { useTranslations } from "next-intl";
import { EXEMPLES_DE_DEPOT } from "@/lib/domain/invites-de-depot";
import { useLangue } from "@/lib/i18n/use-langue";
import { cn } from "@/lib/fusion-des-classes";

/**
 * L'onboarding tient là : pas de visite guidée, le premier dépôt fait le
 * travail. Les trois exemples sont volontairement sans rapport entre eux, pour
 * dire qu'on peut déposer n'importe quoi. Ils remplissent le champ sans
 * l'envoyer : le dépôt reste le geste de l'utilisateur.
 */
export function ExemplesDeDepot({ onChoisir }: { onChoisir: (texte: string) => void }) {
  const t = useTranslations("depots.formulaire");

  return (
    <div>
      <p className="text-corps text-stone-900">{t("premierDepot")}</p>

      <PucesDExemples onChoisir={onChoisir} className="mt-pas-3" />
    </div>
  );
}

/**
 * Les trois puces seules, sans la phrase qui les introduit : elles servent au
 * premier dépôt de l'application et sous le champ de l'essai public, chacun
 * avec sa propre introduction.
 */
export function PucesDExemples({
  onChoisir,
  presse,
  className,
}: {
  onChoisir: (texte: string, rang: number) => void;
  /**
   * L'exemple dont le texte est dans le champ, tant qu'on ne l'a pas retouché.
   * Sans lui, les puces ne disent pas d'état.
   */
  presse?: number | null;
  className?: string;
}) {
  const langue = useLangue();

  return (
    <ul className={cn("gap-pas-2 flex flex-wrap", className)}>
      {EXEMPLES_DE_DEPOT[langue].map((exemple, rang) => (
        <li key={exemple.etiquette}>
          <button
            type="button"
            onClick={() => onChoisir(exemple.texte, rang)}
            aria-pressed={presse === undefined ? undefined : presse === rang}
            className="rounded-galet px-pas-3 py-pas-2 text-petit bg-surface-feuille focus-visible:border-accent border border-stone-900/15 text-stone-700 transition-colors hover:border-stone-900/40 hover:text-stone-900 aria-pressed:border-stone-900 aria-pressed:bg-stone-900 aria-pressed:text-stone-50 aria-pressed:hover:text-stone-50"
          >
            {exemple.etiquette}
          </button>
        </li>
      ))}
    </ul>
  );
}
