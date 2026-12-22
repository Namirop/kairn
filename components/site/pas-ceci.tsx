import { useTranslations } from "next-intl";
import { SilhouetteDeCairn } from "@/components/cairn/silhouette-de-cairn";
import { Link } from "@/components/coquille/lien";
import { PierreDuPoint } from "@/components/coquille/mot-de-marque";
import { Panneau } from "@/components/coquille/panneau";
import { Apparition, Temps } from "@/components/site/apparition";
import { LienDeLangue } from "@/components/site/lien-de-langue";
import { Negations } from "@/components/site/negations";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { espacesInsecables } from "@/lib/domain/espaces-insecables";
import type { LangueDuProduit } from "@/lib/domain/langue-du-produit";
import { adressePublique } from "@/lib/i18n/adresses";

/**
 * Ce que le produit n'est pas, et le pied de page qui le prolonge sur la même
 * roche : la page finit sur sa dernière feuille, pas sur une bande de plus.
 * L'une et l'autre tiennent ensemble sous les trois onglets des feuilles
 * d'avant : d'où le rythme serré et le mot du pied plus petit qu'ailleurs.
 *
 * La silhouette du cairn déborde du panneau par le haut, sous la coupe : une
 * forme entière, posée au milieu, redeviendrait une illustration.
 *
 * Les négations arrivent avant l'affirmation, qui en est la conclusion : lue en
 * même temps, elle deviendrait un élément de plus de la liste. Sur deux
 * colonnes, elle se pose sous le titre, au pied de la liste : le titre ouvre,
 * la liste se lit, l'affirmation ferme, sans colonne laissée vide.
 */
export function PasCeci({ connecte, langue }: { connecte: boolean; langue: LangueDuProduit }) {
  const t = useTranslations("site.accueil.pasCeci");

  return (
    <Panneau
      surface="roche"
      mesure="vitrine"
      aere
      className="gap-x-pas-16 gap-y-pas-8 py-pas-8 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:grid-rows-[auto_1fr]"
      fond={
        <SilhouetteDeCairn className="absolute -top-[12%] -right-10 h-[min(66%,32rem)] md:right-[2%]" />
      }
      pied={<PiedDePage langue={langue} />}
    >
      <Apparition ecart={0.26} className="md:col-start-1 md:row-start-1">
        <h2 className="font-display text-h2-site leading-[1] font-bold tracking-[-0.02em]">
          <Temps balise="span" pierre className="block">
            {t("titreHaut")}
          </Temps>
          <Temps balise="span" pierre className="block">
            {t("titreBas")}
          </Temps>
        </h2>
      </Apparition>

      <div className="md:pt-pas-2 md:col-start-2 md:row-span-2 md:row-start-1">
        <Negations
          negations={[
            { chose: t("negations.fiches.chose"), raison: t("negations.fiches.raison") },
            { chose: t("negations.notes.chose"), raison: t("negations.notes.raison") },
            { chose: t("negations.assistant.chose") },
          ]}
        />
      </div>

      <Apparition attente={0.9} className="md:col-start-1 md:row-start-2 md:self-end">
        <Temps>
          <p className="max-w-[22em] text-[clamp(1.25rem,1.9vw,1.5rem)] leading-[1.35] font-medium text-stone-50">
            {espacesInsecables(t("affirmation"))}
          </p>
        </Temps>

        <Temps>
          <Button asChild size="lg" variant="lichen" className="mt-pas-4">
            <Link href={connecte ? ROUTES.aujourdhui : ROUTES.connexion}>
              {connecte ? t("aujourdhui") : t("creerCompte")}
            </Link>
          </Button>
        </Temps>
      </Apparition>
    </Panneau>
  );
}

/**
 * Le pied de la page publique, sur la roche de « Ce que ce n'est pas » :
 * atteignable sans compte, parce que la confidentialité et les tarifs se
 * lisent avant de s'engager.
 */
function PiedDePage({ langue }: { langue: LangueDuProduit }) {
  const tPied = useTranslations("site.accueil.pied");

  return (
    <footer className="relative z-10">
      <div className="px-pas-6 md:px-pas-8 mx-auto w-full max-w-[68rem]">
        <div className="gap-x-pas-8 gap-y-pas-4 py-pas-6 flex flex-wrap items-baseline justify-between border-t border-stone-50/10">
          <p className="text-petit text-balance text-stone-400">{tPied("devise")}</p>

          <nav className="gap-x-pas-4 md:gap-x-pas-6 gap-y-pas-4 text-petit flex flex-wrap">
            <LienDuPied href={adressePublique(ROUTES.tarifs, langue)}>{tPied("tarifs")}</LienDuPied>
            <LienDuPied href={adressePublique(ROUTES.mentionsLegales, langue)}>
              {tPied("mentionsLegales")}
            </LienDuPied>
            <LienDuPied href={adressePublique(ROUTES.confidentialite, langue)}>
              {tPied("confidentialite")}
            </LienDuPied>
            <LienDeLangue />
          </nav>
        </div>

        {/* Le nom en très grand, qui ferme la page : déjà dit par la marque
            de l'en-tête, il est muet pour un lecteur d'écran. */}
        <div aria-hidden className="mot-geant">
          <span className="mot-geant-encre">
            Ka
            <span className="relative inline-block">
              {"ı"}
              <PierreDuPoint />
            </span>
            rn
          </span>
        </div>
      </div>
    </footer>
  );
}

function LienDuPied({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="cible-au-doigt rounded-galet inline-flex items-center text-stone-400 underline-offset-4 hover:text-stone-50 hover:underline focus-visible:underline"
    >
      {children}
    </Link>
  );
}
