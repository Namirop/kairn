import { CairnRenversable } from "@/components/cairn/cairn-renversable";
import { useTranslations } from "next-intl";
import { Link } from "@/components/coquille/lien";
import { ROUTES } from "@/lib/auth/routes";
import { Button } from "@/components/ui/button";
import { Panneau } from "@/components/coquille/panneau";
import { Apparition, Temps } from "@/components/site/apparition";
import { PaysageDeCairns } from "@/components/site/paysage-de-cairns";

/**
 * L'ouverture. La seconde ligne du titre arrive pleine et se vide
 * (`ligne-oubli`) : elle perd son encre en disant qu'on oublie.
 *
 * Sur bureau, les deux colonnes partagent `--hauteur-cairn` : le cairn plafonne,
 * le titre prend sa hauteur et s'y centre. Le rembourrage bas est posé sur les
 * deux ; n'en décaler qu'une désaligne le cairn et le titre.
 *
 * Sur téléphone, le titre prend le ciel, sur quatre lignes, et le cairn la
 * terre : il se cale au bas du panneau, `pb` étant la hauteur de son pied. Elle
 * reste sous la crête proche (`PLANS_TELEPHONE`), sans quoi il quitterait le
 * sol.
 */
export function Ouverture({ connecte }: { connecte: boolean }) {
  const t = useTranslations("site.accueil.hero");

  return (
    <Panneau
      surface="papier"
      /* Le seul panneau qui porte le ciel plutôt que sa surface. */
      ciel
      aere
      mesure="large"
      /* Le panneau passe sous la capsule de l'en-tête : son rembourrage haut
         lui ajoute les 5 rem de l'en-tête. `--hauteur-cairn` vit ici parce
         qu'aucune des deux colonnes ne peut la lire chez l'autre. */
      className="md:gap-pas-12 max-md:gap-pas-6 grid pt-[calc(var(--pas-campagne)+5rem)] [--hauteur-cairn:clamp(20rem,52vh,36rem)] max-md:my-0! max-md:grow max-md:grid-rows-[auto_1fr] max-md:pt-[calc(var(--pas-6)+5rem)] max-md:pb-[12svh] md:min-h-svh md:grid-cols-[1.7fr_1fr] md:items-end"
      fond={<PaysageDeCairns />}
    >
      {/* `z-10` : renversé, le cairn (après dans le balisage) traverse l'écran
          et effacerait la phrase. `min-h` : un titre long pousse sa boîte. */}
      <Apparition className="md:pb-pas-24 relative z-10 md:flex md:min-h-[var(--hauteur-cairn)] md:flex-col md:justify-center">
        <h1 className="font-display text-ouverture leading-[0.9] font-bold tracking-[-0.03em] text-balance md:leading-[0.84] md:tracking-[-0.045em]">
          <Temps balise="span" className="block">
            {t("constat")}
          </Temps>

          {/* Le creux tient le flux, le plein s'y superpose : la hauteur ne
              dépend pas de l'animation. Seule la copie `sr-only` est lue. */}
          <Temps balise="span" className="ligne-oubli block">
            <span aria-hidden className="titre-creux block">
              {t("retournement")}
            </span>
            <span aria-hidden className="oubli-plein">
              {t("retournement")}
            </span>
            <span className="sr-only">{t("retournement")}</span>
          </Temps>
        </h1>

        {/* Le bouton en contour porte la surface du panneau, sans quoi une
            pierre renversée se verrait au travers. */}
        <Temps>
          <Button asChild variant="outline" size="lg" className="mt-pas-6 geste-du-ciel">
            {connecte ? (
              <Link href={ROUTES.aujourdhui}>{t("aujourdhui")}</Link>
            ) : (
              <a href="#depot">{t("essayer")}</a>
            )}
          </Button>
        </Temps>
      </Apparition>

      <div className="md:pb-pas-24 flex justify-center max-md:self-end">
        <div className="h-[clamp(10rem,31svh,18rem)] w-[min(70vw,18rem)] md:h-[var(--hauteur-cairn)] md:w-full">
          <CairnRenversable nombre={7} />
        </div>
      </div>
    </Panneau>
  );
}
