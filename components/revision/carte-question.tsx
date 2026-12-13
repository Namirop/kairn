"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SignalerLaQuestion } from "@/components/revision/signaler-la-question";
import { usePiedColle } from "@/components/revision/use-pied-colle";
import { CheminDeThemes } from "@/components/typographie/chemin-de-themes";

/**
 * La carte de révision : ce qu'on lit avant de répondre, ni le concept (ce
 * serait la réponse) ni la facette (vocabulaire de génération). Les réponses
 * vivent dessous ; sous le trait, les gestes sur le concept ou la question.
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
  /** Le compte de la session ; l'entraînement n'a pas de longueur. */
  chiffree?: boolean;
  tags: string[];
  /** Composé par le format : son titre, et ce qu'il descend dessous. */
  enonce: ReactNode;
  vuIlYaJours?: number | null;
  /** Absent, le signalement ne s'affiche pas. */
  variantId?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("revision.question");
  const pied = usePiedColle();

  return (
    <section className="flex w-full flex-1 flex-col">
      {/* La question et sa réponse, au milieu de la hauteur qui reste entre
          l'en-tête de la scène et le pied. */}
      <div className="my-auto">
        {/* Une carte par question, posée sur celles qui restent : la clé la fait
          monter de la pile à chaque question. Voir `app/styles/revision.css`. */}
        <div
          key={rang}
          className="carte-en-pile"
          data-reste={Math.min(2, Math.max(0, total - rang - 1))}
        >
          {/* `--pas-dedans` suit la hauteur de fenêtre et serait trop large autour
            de la colonne étroite d'un téléphone : un cran de moins y suffit. */}
          <div className="carte-du-dessus rounded-carte bg-surface-feuille p-pas-6 md:p-pas-8">
            {/* Le thème situe la question ; l'intervalle tenu depuis le dernier
              passage explique l'effort demandé. Les deux se lisent avant. */}
            <div className="mb-pas-4 md:mb-pas-6 gap-x-pas-4 flex items-center">
              <CheminDeThemes tags={tags} className="min-w-0" />

              {/* `ml-auto` : un thème qui donnerait la réponse est retiré, et ce
                groupe, seul sur sa ligne, doit rester à droite. */}
              <div className="gap-pas-2 -my-pas-2 -mr-pas-2 ml-auto flex shrink-0 items-center">
                {chiffree ? (
                  <p className="text-petit font-medium text-stone-500 tabular-nums">
                    {rang + 1} / {total}
                  </p>
                ) : vuIlYaJours === null ? null : (
                  <p className="text-petit text-right text-stone-500">
                    {t("dernierPassage", { jours: vuIlYaJours })}
                  </p>
                )}

                {/* Le signalement est le plus léger des gestes : un défaut à
                  remonter, pas une décision sur la mémoire. Il vit sur la carte,
                  comme ce qu'il signale. */}
                {variantId ? <SignalerLaQuestion key={variantId} variantId={variantId} /> : null}
              </div>
            </div>

            {/* L'énoncé porte son propre titre, et parfois un extrait de code en
              bloc qui ne peut pas vivre dans un `h1`. Voir `EnonceDeQuestion`. */}
            {enonce}
          </div>
        </div>

        {children}
      </div>

      {/* Le pied : le geste qui porte sur le concept lui-même, en retrait de
          la réponse, posé au bas de la scène. L'entraînement n'en a pas.

          Sur téléphone, il colle au-dessus de la barre basse : une question
          longue ou l'aide ouverte le poussaient sous le pli, coupé à moitié.
          Quand tout tient, il reste à sa place, au bas de la scène. */}
      {actions ? (
        <div
          ref={pied}
          className="mt-pas-8 pt-pas-6 gap-x-pas-4 gap-y-pas-2 max-md:-mx-pas-4 max-md:px-pas-4 max-md:py-pas-3 max-md:mt-pas-6 max-md:bg-surface-session flex flex-row items-center border-t border-stone-900/10 max-md:sticky max-md:bottom-(--barre-basse) max-md:z-20"
        >
          {actions}
        </div>
      ) : null}
    </section>
  );
}
