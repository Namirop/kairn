import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import type { Messages } from "@/lib/i18n/messages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tableau.commentCaMarche");

  return { title: t("titre") };
}

/**
 * Le fonctionnement en entier, pour qui veut le lire : elle évite que chaque
 * écran explique un bout du principe à qui ne l'a pas demandé. Le produit doit
 * rester compréhensible sans elle.
 */

/** Les sections, dans l'ordre de la page ; leurs textes vivent dans les messages. */
const SECTIONS: (keyof Messages["tableau"]["commentCaMarche"]["sections"])[] = [
  "oubli",
  "decoupage",
  "rotation",
  "maitrise",
  "entrainement",
  "compte",
];

/** Chaque section porte deux paragraphes. */
const PARAGRAPHES = ["un", "deux"] as const;

export default async function PageCommentCaMarche() {
  const t = await getTranslations("tableau.commentCaMarche");

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" mesure="colonne" remplit className="md:pt-pas-12 md:pb-pas-16">
        <header className="max-md:text-center">
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance">
            {t("titre")}
          </h1>
          <p className="mt-pas-4 text-corps max-w-prose leading-relaxed text-pretty text-stone-500 max-md:mx-auto">
            {t("intro")}
          </p>
        </header>

        {/* Une seule feuille, les sections en rangées : le titre et son rang à
            gauche, le texte à droite. Une carte par section ferait six objets
            là où il n'y a qu'une lecture. */}
        <ol className="mt-pas-8 md:mt-pas-12 rounded-feuille bg-surface-feuille px-pas-6 md:px-pas-12 divide-y divide-stone-900/8 shadow-(--profondeur-carte)">
          {SECTIONS.map((section, rang) => (
            <li
              key={section}
              className="py-pas-8 md:py-pas-12 gap-x-pas-12 gap-y-pas-4 grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
            >
              <div>
                <span
                  aria-hidden
                  className="font-display text-titre-bloc leading-none font-extrabold text-stone-300 tabular-nums"
                >
                  {rang + 1}
                </span>
                <h2 className="mt-pas-3 text-titre-bloc leading-snug font-bold text-balance text-stone-900">
                  {t(`sections.${section}.titre`)}
                </h2>
              </div>

              <div className="gap-pas-3 flex flex-col">
                {PARAGRAPHES.map((paragraphe) => (
                  <p
                    key={paragraphe}
                    className="text-corps leading-relaxed text-pretty text-stone-700"
                  >
                    {t(`sections.${section}.${paragraphe}`)}
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-pas-8 flex max-md:justify-center">
          <Button asChild variant="ghost" size="sm">
            <Link href={ROUTES.reglages}>
              <ArrowLeft aria-hidden />
              {t("retour")}
            </Link>
          </Button>
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
