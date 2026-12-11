import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Marque } from "@/components/coquille/marque";
import { BoutonGoogle } from "@/components/compte/bouton-google";
import { FormulaireConnexion } from "@/components/compte/formulaire-connexion";
import { googleEstPropose } from "@/lib/auth/config";
import { PARAMETRE_DE_SUITE, ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { cheminDeSuite } from "@/lib/domain/chemin-de-suite";
import { adressePublique } from "@/lib/i18n/adresses";
import { langueDeLaRequete } from "@/lib/i18n/langue-de-la-requete";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("compte.connexion");

  return { title: t("metaTitre") };
}

export default async function PageConnexion({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parametres = await searchParams;
  const brut = parametres[PARAMETRE_DE_SUITE];
  const suite = cheminDeSuite(Array.isArray(brut) ? brut[0] : brut) ?? ROUTES.aujourdhui;

  // Déjà connecté : on le mène là où il allait, sans lui redemander un code.
  if (await lireLUtilisateur()) redirect(suite);

  const t = await getTranslations("compte.connexion");
  // La politique de confidentialité a sa version anglaise : on mène à celle qu'on lit.
  const confidentialite = adressePublique(ROUTES.confidentialite, await langueDeLaRequete());

  return (
    // La marque au centre, puis le formulaire sur une carte posée sur sa pile,
    // celle des questions de la session : le premier objet de Kairn qu'on
    // touche a déjà sa forme. Le consentement reste hors de la carte, sous elle.
    <div className="flex flex-col items-center text-center">
      <Link href={ROUTES.accueil} className="rounded-galet">
        <Marque variante="pile" taille={64} />
      </Link>

      <div className="carte-en-pile mt-pas-8 md:mt-pas-12 w-full text-left" data-reste="2">
        {/* Sur la feuille, les champs se creusent dans la craie : en feuille
            sur feuille, ils ne se verraient plus. */}
        <div className="carte-du-dessus rounded-carte bg-surface-feuille p-pas-6 md:p-pas-8 [&_input]:bg-craie-creux">
          {/* Sur une ligne : la carte est dimensionnée pour la tenir, du
              téléphone au bureau. */}
          <h1 className="font-display text-h1-app text-center leading-tight font-extrabold tracking-[-0.03em] whitespace-nowrap text-stone-900">
            {t("titre")}
          </h1>

          <div className="mt-pas-6 md:mt-pas-8">
            <FormulaireConnexion suite={suite} />
          </div>

          {googleEstPropose ? (
            <div className="mt-pas-6 gap-pas-4 flex flex-col items-center">
              <span className="text-mono font-mono tracking-[0.14em] text-stone-500 uppercase">
                {t("ou")}
              </span>
              <BoutonGoogle suite={suite} />
            </div>
          ) : null}
        </div>
      </div>

      {/* Le rappel quotidien est actif dès la création du compte (base légale :
          le contrat). Il s'annonce ici, au moment où l'on s'engage. */}
      <p className="mt-pas-8 md:mt-pas-12 text-petit max-w-sm text-pretty text-stone-500">
        {t.rich("consentement", {
          lien: (morceau) => (
            <Link
              href={confidentialite}
              className="rounded-xs text-stone-900 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-900"
            >
              {morceau}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}
