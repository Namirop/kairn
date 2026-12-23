import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/components/coquille/lien";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { GrilleDepots } from "@/components/depots/grille-depots";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { listerDepots } from "@/lib/db/depots";
import { lireFuseauUtilisateur } from "@/lib/db/reglages-du-compte";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("depots.liste");

  return { title: t("metaTitre") };
}

export default async function PageDepots() {
  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const t = await getTranslations("depots.liste");
  const maintenant = new Date();
  const [depots, fuseau] = await Promise.all([
    listerDepots(utilisateur.id),
    lireFuseauUtilisateur(utilisateur.id),
  ]);

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" remplit className="md:pt-pas-16 md:pb-pas-16">
        {/* Même largeur que la grille, pour que le bouton reste près de ce sur
            quoi il agit. Sur téléphone, centré comme les autres en-têtes, et à
            égale distance du titre et de la liste. */}
        <div className="gap-pas-8 md:gap-pas-4 flex flex-col max-md:text-center md:flex-row md:flex-wrap md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance">
              {t("titre")}
            </h1>
            <p className="mt-pas-3 text-corps text-pretty text-stone-500">{t("chapeau")}</p>
          </div>
          <Button asChild size="lg" className="w-full md:w-auto">
            <Link href={`${ROUTES.depots}/nouveau`}>
              <Plus aria-hidden className="size-5" />
              {t("deposer")}
            </Link>
          </Button>
        </div>

        <div className="mt-pas-8 md:mt-pas-12">
          <GrilleDepots depots={depots} maintenant={maintenant} fuseau={fuseau} />
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
