import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { BlocDetache } from "@/components/coquille/bloc-detache";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";

/**
 * Le gabarit des deux pages légales : registre sobre, un sommaire et le texte.
 *
 * Les rubriques à compléter sont marquées visiblement plutôt que remplies d'un
 * texte plausible : une fausse adresse dans des mentions légales a l'air d'un
 * engagement.
 */

export type RubriqueLegale = {
  titre: string;
  /** Ce qui est déjà vrai du produit et se dit sans attendre. */
  corps?: string[];
  /**
   * Des couples à mettre en regard (une finalité et sa base légale, une durée et
   * ce qu'elle borne), rendus en liste de définitions : c'est une information
   * qu'on cherche par balayage.
   */
  couples?: { terme: string; valeur: string }[];
  /** Ce que Romain doit renseigner. Rendu comme un trou, pas comme du texte. */
  aRemplir?: string[];
};

/** L'ancre d'une rubrique, tirée de son titre : sans accents ni espaces. */
function ancre(titre: string): string {
  return titre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function PageLegale({
  titre,
  chapeau,
  rubriques,
  misAJour,
}: {
  titre: string;
  chapeau: string;
  rubriques: RubriqueLegale[];
  misAJour: ReactNode;
}) {
  const t = useTranslations("legal.gabarit");

  return (
    // La composition des écrans connectés, comme les réglages : un sommaire à
    // gauche, le texte posé sur une feuille. `-mt-20` : la pile remonte sous la
    // capsule de l'en-tête, pour que la craie passe derrière.
    <PileDePanneaux sol="craie" className="-mt-20">
      <Panneau
        surface="craie"
        mesure="page"
        remplit
        className="md:pb-pas-16 pt-[calc(var(--pas-8)+5rem)] md:pt-[calc(var(--pas-12)+5rem)]"
      >
        <header className="max-w-3xl">
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance text-stone-900">
            {titre}
          </h1>
          <p className="mt-pas-4 text-corps max-w-prose leading-relaxed text-pretty text-stone-500">
            {chapeau}
          </p>
        </header>

        <div className="mt-pas-8 md:mt-pas-12 gap-pas-8 grid lg:grid-cols-12 lg:items-start">
          {/* Le sommaire reste sous la main pendant la lecture ; sur téléphone,
              le texte suffit, il se lit d'un trait. */}
          <nav
            aria-label={t("sommaire")}
            className="top-pas-24 sticky hidden lg:col-span-4 lg:block"
          >
            <p className="text-petit font-semibold text-stone-500">{t("sommaire")}</p>
            <ol className="mt-pas-3 gap-pas-1 flex flex-col">
              {rubriques.map((rubrique) => (
                <li key={rubrique.titre}>
                  <a
                    href={`#${ancre(rubrique.titre)}`}
                    className="rounded-champ px-pas-3 py-pas-2 -mx-pas-3 text-corps block text-stone-700 transition-colors hover:bg-stone-900/5 hover:text-stone-900"
                  >
                    {rubrique.titre}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="rounded-carte bg-surface-feuille p-pas-6 md:p-pas-12 divide-y divide-stone-900/8 shadow-(--profondeur-carte) lg:col-span-8">
            {rubriques.map((rubrique) => (
              <section
                key={rubrique.titre}
                id={ancre(rubrique.titre)}
                className="py-pas-8 scroll-mt-pas-24 first:pt-0 last:pb-0"
              >
                <h2 className="font-display text-titre-bloc leading-tight font-bold text-stone-900">
                  {rubrique.titre}
                </h2>

                {rubrique.corps?.map((paragraphe) => (
                  <p
                    key={paragraphe}
                    className="mt-pas-3 text-corps max-w-prose leading-relaxed text-pretty text-stone-700"
                  >
                    {paragraphe}
                  </p>
                ))}

                {rubrique.couples ? (
                  <dl className="mt-pas-4 rounded-champ bg-craie-creux divide-y divide-stone-900/8 shadow-(--profondeur-creux)">
                    {rubrique.couples.map((couple) => (
                      <div
                        key={couple.terme}
                        className="px-pas-4 py-pas-3 gap-x-pas-4 gap-y-pas-1 flex flex-col sm:flex-row sm:items-baseline sm:justify-between"
                      >
                        <dt className="text-corps text-stone-800">{couple.terme}</dt>
                        <dd className="text-mono font-mono text-stone-500 sm:text-right">
                          {couple.valeur}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                {rubrique.aRemplir ? (
                  <BlocDetache ton="alerte" className="mt-pas-4">
                    <ul className="gap-pas-2 flex flex-col">
                      {rubrique.aRemplir.map((manque) => (
                        <li key={manque} className="text-petit text-stone-500">
                          {t("aCompleter", { manque })}
                        </li>
                      ))}
                    </ul>
                  </BlocDetache>
                ) : null}
              </section>
            ))}
          </article>
        </div>

        <div className="mt-pas-8 gap-pas-4 flex flex-wrap items-center justify-between lg:ml-[calc(100%/3)]">
          <p className="text-petit text-stone-500">{misAJour}</p>
          <Button asChild variant="ghost" size="sm">
            <Link href={ROUTES.accueil}>
              <ArrowLeft aria-hidden />
              {t("retourAccueil")}
            </Link>
          </Button>
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
