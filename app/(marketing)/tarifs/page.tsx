import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { Offres } from "@/components/site/offres";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { PLAFOND_GRATUIT } from "@/lib/domain/plafond-du-plan";
import { langueDeLaRequete } from "@/lib/i18n/langue-de-la-requete";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site.tarifs.meta");

  return { title: t("titre"), description: t("description") };
}

/**
 * Le prix, sur une page publique : elle se partage par lien et se relit sans
 * être connecté. Elle informe, elle n'encaisse pas : l'achat vit dans les
 * réglages, et la carte se saisit chez Stripe.
 */
export default async function PageTarifs() {
  const connecte = (await lireLUtilisateur()) !== null;
  const t = await getTranslations("site.tarifs");
  // Premium n'est pas vendu en anglais : ni geste vers l'achat, ni précisions
  // sur un abonnement qu'on ne peut pas prendre.
  const vendable = (await langueDeLaRequete()) === "FR";

  return (
    // La composition des écrans connectés : la craie, un titre au corps d'un
    // titre de page, des cartes posées. Une page qu'on lit pour décider, pas
    // une page qu'on parcourt. `-mt-20` : la pile remonte sous la capsule de
    // l'en-tête, dont elle reprend la hauteur, pour que la craie passe derrière.
    <PileDePanneaux sol="craie" className="-mt-20">
      <Panneau
        surface="craie"
        mesure="page"
        remplit
        className="md:pb-pas-16 pt-[calc(var(--pas-8)+5rem)] md:pt-[calc(var(--pas-12)+5rem)]"
      >
        <header className="max-md:text-center">
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance">
            {t("titre")}
          </h1>
          <p className="mt-pas-4 text-corps max-w-prose leading-relaxed text-pretty text-stone-500 max-md:mx-auto">
            {t("chapeau", { plafond: PLAFOND_GRATUIT })}
          </p>
        </header>

        <div className="mt-pas-8 md:mt-pas-12 gap-pas-6 lg:gap-pas-8 grid lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <Offres />
          </div>

          {/* Ce que le prix ne change pas, en liste encadrée comme les
              réglages. Ce qui suit doit rester vrai du code : chaque phrase se
              vérifie dans le produit. */}
          <section
            aria-labelledby="titre-precisions"
            className="rounded-carte bg-surface-feuille p-pas-6 md:p-pas-8 shadow-(--profondeur-carte) lg:col-span-5"
          >
            <h2
              id="titre-precisions"
              className="font-display text-titre-bloc leading-tight font-bold max-md:text-center"
            >
              {t("precisions.titre")}
            </h2>

            <div className="mt-pas-4 divide-y divide-stone-900/8">
              <Precision titre={t("precisions.identique.titre")}>
                {t("precisions.identique.texte")}
              </Precision>

              <Precision titre={t("precisions.mois.titre")}>{t("precisions.mois.texte")}</Precision>

              {vendable ? (
                <>
                  <Precision titre={t("precisions.arreter.titre")}>
                    {t("precisions.arreter.texte", { plafond: PLAFOND_GRATUIT })}
                  </Precision>

                  <Precision titre={t("precisions.quand.titre")}>
                    {t("precisions.quand.texte")}
                  </Precision>
                </>
              ) : null}
            </div>
          </section>
        </div>

        <div className="mt-pas-8 md:mt-pas-12 gap-pas-4 flex flex-wrap items-center max-md:flex-col max-md:text-center">
          {/* Sans compte, on commence par essayer ; connecté, on va là où l'on
              paie. */}
          <Button asChild size="lg">
            <Link href={destination(connecte, vendable)}>
              {connecte
                ? vendable
                  ? t("geste.choisir")
                  : t("geste.aujourdhui")
                : t("geste.commencer")}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </Button>
          {connecte ? null : <p className="text-petit text-stone-500">{t("geste.sansCarte")}</p>}
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}

/**
 * Où mène le geste du bas. Qui est connecté et ne peut pas acheter dans sa
 * langue retourne à sa journée : les réglages ne lui vendraient rien.
 */
function destination(connecte: boolean, vendable: boolean): string {
  if (!connecte) return ROUTES.inscription;

  return vendable ? ROUTES.reglages : ROUTES.aujourdhui;
}

/** Une précision : une rangée de la liste. */
function Precision({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="py-pas-4 last:pb-0">
      <h3 className="text-corps font-semibold text-stone-900">{titre}</h3>
      <p className="mt-pas-1 text-petit text-pretty text-stone-500">{children}</p>
    </div>
  );
}
