"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/fusion-des-classes";
import type { Messages } from "@/lib/i18n/messages";

/**
 * Les six principes, un à la fois. Sur grand écran, le sommaire sur la roche à
 * gauche et le principe ouvert sur une feuille à droite, comme le sommaire des
 * réglages ; sur téléphone, le sommaire s'ouvre sur place, principe par
 * principe. On choisit ce qu'on veut comprendre au lieu de dérouler six blocs.
 *
 * Le rang et le titre se tiennent sur la même ligne : le titre va à la ligne
 * sous lui-même, jamais sous le chiffre.
 */

type Section = keyof Messages["tableau"]["commentCaMarche"]["sections"];

/** Chaque section porte deux paragraphes. */
const PARAGRAPHES = ["un", "deux"] as const;

export function Principes({ sections }: { sections: Section[] }) {
  const t = useTranslations("tableau.commentCaMarche");
  const [ouverte, setOuverte] = useState(0);
  const [repliee, setRepliee] = useState(false);
  const courante = sections[ouverte];

  // Grand écran compris : l'article y reste affiché, seul le téléphone replie.
  const choisir = (rang: number) => {
    setRepliee(rang === ouverte && !repliee);
    setOuverte(rang);
  };

  return (
    <div className="gap-pas-6 lg:gap-pas-8 grid lg:grid-cols-12 lg:items-start">
      <nav
        aria-label={t("sommaire")}
        className="rounded-carte bg-surface-roche grain grain-clair p-pas-2 relative overflow-hidden shadow-(--profondeur-carte-haute) lg:col-span-5"
      >
        <ol className="gap-pas-1 relative z-10 flex flex-col">
          {sections.map((section, rang) => {
            const active = rang === ouverte;
            const depliee = active && !repliee;

            return (
              <li key={section}>
                <button
                  type="button"
                  aria-expanded={depliee}
                  aria-controls={`principe-${section}`}
                  onClick={() => choisir(rang)}
                  className={cn(
                    "rounded-champ px-pas-4 py-pas-3 gap-pas-3 flex w-full items-baseline text-left transition-colors",
                    active
                      ? "bg-stone-700 text-stone-50"
                      : "text-stone-300 hover:bg-stone-50/8 hover:text-stone-50",
                  )}
                >
                  <Rang rang={rang} actif={active} />
                  <span className="text-corps min-w-0 flex-1 font-semibold text-pretty">
                    {t(`sections.${section}.titre`)}
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      "size-4 shrink-0 self-center transition-transform lg:hidden",
                      depliee && "rotate-180",
                    )}
                  />
                </button>

                {/* Sur téléphone, le principe s'ouvre sous son titre. */}
                {depliee ? (
                  <div className="px-pas-4 pb-pas-4 pt-pas-2 lg:hidden">
                    <Texte section={section} clair />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>

      {courante ? (
        <article
          id={`principe-${courante}`}
          aria-live="polite"
          className="rounded-carte bg-surface-feuille p-pas-8 md:p-pas-12 hidden shadow-(--profondeur-carte) lg:col-span-7 lg:block"
        >
          <h2 className="gap-pas-4 flex items-baseline">
            <span
              aria-hidden
              className="font-display text-titre-page leading-none font-extrabold tracking-[-0.04em] text-stone-300 tabular-nums"
            >
              {ouverte + 1}
            </span>
            <span className="font-display text-titre-bloc min-w-0 leading-tight font-bold text-balance text-stone-900">
              {t(`sections.${courante}.titre`)}
            </span>
          </h2>

          <div className="mt-pas-6">
            <Texte section={courante} />
          </div>

          {ouverte < sections.length - 1 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-pas-8"
              onClick={() => setOuverte(ouverte + 1)}
            >
              {t("suivant")}
              <ArrowRight aria-hidden />
            </Button>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}

/** Le rang dans le sommaire : un petit galet chiffré. */
function Rang({ rang, actif }: { rang: number; actif: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "text-petit rounded-galet grid size-6 shrink-0 translate-y-[0.1em] place-items-center font-bold tabular-nums",
        actif ? "bg-lichen text-stone-900" : "bg-stone-50/10 text-stone-300",
      )}
    >
      {rang + 1}
    </span>
  );
}

function Texte({ section, clair = false }: { section: Section; clair?: boolean }) {
  const t = useTranslations("tableau.commentCaMarche");

  return (
    <div className="gap-pas-3 flex flex-col">
      {PARAGRAPHES.map((paragraphe) => (
        <p
          key={paragraphe}
          className={cn(
            "text-corps leading-relaxed text-pretty",
            clair ? "text-stone-300" : "text-stone-700",
          )}
        >
          {t(`sections.${section}.${paragraphe}`)}
        </p>
      ))}
    </div>
  );
}
