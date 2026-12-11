import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Panneau } from "@/components/coquille/panneau";
import { Strates } from "@/components/coquille/strates";
import { Offres } from "@/components/site/offres";
import { Feuille, PileDeFeuilles } from "@/components/site/pile-de-feuilles";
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
    // Les feuilles et les surfaces de l'accueil : le lac porte les offres, la
    // roche ce que le prix ne change pas, et le geste en lichen, celui de la
    // page publique sur une surface sombre.
    <PileDeFeuilles>
      <Feuille>
        <Panneau surface="lac" aere mesure="large" className="pt-[calc(var(--pas-campagne)+4rem)]">
          <div className="gap-pas-12 lg:gap-pas-16 grid lg:grid-cols-12 lg:items-end">
            <div className="lg:pb-pas-4 max-md:text-center lg:col-span-5">
              <h1 className="font-display text-h1-site leading-[0.95] font-bold tracking-[-0.03em] text-balance">
                {t("titre")}
              </h1>
              <p className="mt-pas-6 text-corps max-w-md text-pretty text-stone-100 max-md:mx-auto">
                {t("chapeau", { plafond: PLAFOND_GRATUIT })}
              </p>
            </div>

            <div className="lg:col-span-7">
              <Offres />
            </div>
          </div>
        </Panneau>
      </Feuille>

      <Feuille bord={<Strates de="lac" vers="roche" graine="tarifs-precisions" enBord />}>
        <Panneau surface="roche" aere mesure="large" remplit>
          <h2 className="font-display text-h2-site leading-[1] font-bold tracking-[-0.02em] text-balance max-md:text-center">
            {t("precisions.titre")}
          </h2>

          {/* Ce qui suit doit rester vrai du code : chaque phrase se vérifie dans
              le produit. */}
          <div className="mt-pas-12 gap-x-pas-12 gap-y-pas-8 grid md:grid-cols-2">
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

          <div className="mt-pas-12 gap-pas-4 flex flex-wrap items-center max-md:flex-col max-md:text-center">
            {/* Sans compte, on commence par essayer ; connecté, on va là où l'on
                paie. */}
            <Button asChild size="lg" variant="lichen">
              <Link href={destination(connecte, vendable)}>
                {connecte
                  ? vendable
                    ? t("geste.choisir")
                    : t("geste.aujourdhui")
                  : t("geste.commencer")}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
            </Button>
            {connecte ? null : <p className="text-petit text-stone-300">{t("geste.sansCarte")}</p>}
          </div>
        </Panneau>
      </Feuille>
    </PileDeFeuilles>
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

/** Une précision : un filet clair au-dessus, comme les mesures de la roche. */
function Precision({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="pt-pas-4 border-t border-stone-50/12 max-md:text-center">
      <h3 className="text-corps font-semibold text-stone-50">{titre}</h3>
      <p className="mt-pas-2 text-petit max-w-prose text-pretty text-stone-300 max-md:mx-auto">
        {children}
      </p>
    </div>
  );
}
