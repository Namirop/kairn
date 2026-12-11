import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { FormulaireDesinscription } from "@/components/compte/formulaire-desinscription";
import { PierreAVenir } from "@/components/cairn/pierre-a-venir";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { lireLeJetonDeDesinscription } from "@/lib/email/desinscription";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site.desinscription");

  return { title: t("meta"), robots: { index: false } };
}

/**
 * Confirmation de désinscription.
 *
 * L'affichage ne modifie rien : les scanners de messagerie ouvrent les liens
 * des emails, et une désinscription déclenchée par un robot serait une
 * désinscription qu'on n'a pas demandée. Seul le bouton écrit.
 *
 * Un jeton invalide a son propre titre : l'écran dit d'abord ce qui s'est
 * passé, puis ouvre les réglages.
 */
export default async function PageDesinscription({
  searchParams,
}: {
  searchParams: Promise<{ jeton?: string }>;
}) {
  const { jeton } = await searchParams;
  const valide = jeton !== undefined && lireLeJetonDeDesinscription(jeton) !== null;
  const t = await getTranslations("site.desinscription");

  return (
    // Un palier sur la craie, comme l'écran d'erreur : l'emplacement vide d'une
    // pierre, puis ce qui se passe. `-mt-20` : la pile remonte sous la capsule
    // de l'en-tête, pour que la craie passe derrière.
    <PileDePanneaux sol="craie" className="-mt-20">
      <Panneau
        surface="craie"
        mesure="texte"
        remplit
        centre
        className="pb-pas-16 pt-[calc(var(--pas-8)+5rem)]"
      >
        <div aria-hidden className="h-28 w-72">
          <PierreAVenir />
        </div>

        <h1 className="mt-pas-6 font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance text-stone-900">
          {valide ? t("titre") : t("expireTitre")}
        </h1>

        <p className="mt-pas-4 text-corps max-w-md leading-relaxed text-pretty text-stone-500">
          {valide ? t("texte") : t("expireTexte")}
        </p>

        <div className="mt-pas-8">
          {valide && jeton !== undefined ? (
            <FormulaireDesinscription jeton={jeton} />
          ) : (
            <Button asChild>
              <Link href={ROUTES.reglages}>{t("reglages")}</Link>
            </Button>
          )}
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
