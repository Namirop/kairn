"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SignalerLaQuestion } from "@/components/revision/signaler-la-question";

/**
 * La carte de révision.
 *
 * Elle ne montre ni le concept (ce serait donner la réponse) ni la facette,
 * vocabulaire de génération inutile à qui répond. La carte ne contient que ce
 * qu'on lit avant de répondre ; les réponses vivent dessous, et sous le trait
 * les gestes qui portent sur le concept ou la question elle-même.
 */

export function CarteQuestion({
  rang,
  total,
  chiffree,
  tags,
  enonce,
  vuIlYaJours = null,
  variantId,
  actions,
  children,
}: {
  rang: number;
  total: number;
  /** Le compte de la session. L'entraînement ne tient pas de longueur. */
  chiffree?: boolean;
  tags: string[];
  /** L'énoncé, composé par le format : son titre, et ce qu'il descend dessous. */
  enonce: ReactNode;
  /** L'intervalle tenu depuis le dernier passage, quand il y en a eu un. */
  vuIlYaJours?: number | null;
  /** La question qu'on peut signaler. Absent, l'action ne s'affiche pas. */
  variantId?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("revision.question");

  return (
    <section className="flex w-full flex-col">
      {/* Une carte par question, posée sur celles qui restent : la clé la fait
          monter de la pile à chaque question. Voir `app/styles/revision.css`. */}
      <div
        key={rang}
        className="carte-en-pile"
        data-reste={Math.min(2, Math.max(0, total - rang - 1))}
      >
        {/* `--pas-dedans` suit la hauteur de fenêtre et serait trop large autour
            de la colonne étroite d'un téléphone : un cran de moins y suffit. */}
        <div className="carte-du-dessus rounded-carte bg-surface-feuille p-pas-6 md:p-pas-dedans">
          {/* Le thème situe la question ; l'intervalle tenu depuis le dernier
              passage explique l'effort demandé. Les deux se lisent avant. */}
          <div className="mb-pas-6 gap-x-pas-4 gap-y-pas-2 flex flex-wrap items-center justify-between max-md:justify-center">
            <p className="gap-pas-2 flex flex-wrap max-md:justify-center">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-galet bg-craie-creux px-pas-3 text-petit py-0.5 font-medium text-stone-700"
                >
                  {tag.replaceAll("-", " ")}
                </span>
              ))}
            </p>

            {chiffree ? (
              <p className="text-petit shrink-0 font-medium text-stone-500 tabular-nums">
                {rang + 1} / {total}
              </p>
            ) : vuIlYaJours === null ? null : (
              <p className="text-petit text-stone-500">
                {t("dernierPassage", { jours: vuIlYaJours })}
              </p>
            )}
          </div>

          {/* L'énoncé porte son propre titre, et parfois un extrait de code en
              bloc qui ne peut pas vivre dans un `h1`. Voir `EnonceDeQuestion`. */}
          {enonce}
        </div>
      </div>

      {children}

      {/* Le pied de la scène : les gestes qui portent sur le concept ou la
          question, en retrait de la réponse. Sur téléphone, un pas de scène
          au-dessus creuserait une centaine de pixels de vide. */}
      <div className="mt-pas-8 md:mt-pas-scene pt-pas-6 gap-pas-4 flex flex-wrap items-center justify-between border-t border-stone-900/10">
        {actions}

        {/* Le signalement est le plus léger des gestes : un défaut à remonter,
            pas une décision sur la mémoire. */}
        {variantId ? <SignalerLaQuestion key={variantId} variantId={variantId} /> : null}
      </div>
    </section>
  );
}
