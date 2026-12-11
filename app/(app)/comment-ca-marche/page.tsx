import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Panneau } from "@/components/coquille/panneau";
import { Principes } from "@/components/aide/principes";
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

export default async function PageCommentCaMarche() {
  const t = await getTranslations("tableau.commentCaMarche");

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" mesure="page" remplit className="md:pt-pas-12 md:pb-pas-16">
        <header className="max-md:text-center">
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance">
            {t("titre")}
          </h1>
          <p className="mt-pas-4 text-corps max-w-prose leading-relaxed text-pretty text-stone-500 max-md:mx-auto">
            {t("intro")}
          </p>
        </header>

        <div className="mt-pas-8 md:mt-pas-12">
          <Principes sections={SECTIONS} />
        </div>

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
