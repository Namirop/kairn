import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BoutonDeconnexion } from "@/components/compte/bouton-deconnexion";
import { MesDonnees } from "@/components/compte/mes-donnees";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { ChoixDeLaLangue } from "@/components/reglages/choix-de-la-langue";
import { FormulaireDeReglages } from "@/components/reglages/formulaire-de-reglages";
import { ThemeDeReglages } from "@/components/reglages/theme-de-reglages";
import { TonOffre } from "@/components/reglages/ton-offre";
import { UnRetour } from "@/components/reglages/un-retour";
import { estAdministrateur } from "@/lib/auth/admin";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { lireLOffreDuCompte } from "@/lib/db/abonnement";
import { lireReglages } from "@/lib/db/reglages-du-compte";
import { termeLisible } from "@/lib/domain/terme-lisible";
import { langueDeLaRequete } from "@/lib/i18n/langue-de-la-requete";
import { ETIQUETTE_INTL } from "@/lib/i18n/langues";
import { PARAMETRE_DE_RETOUR, RETOUR_ACCEPTE } from "@/lib/paiement/achat";
import { lireDossierStripe } from "@/lib/db/ecriture-de-labonnement";
import { paiementOuvert } from "@/lib/paiement/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("compte.reglages");

  return { title: t("metaTitre") };
}

/**
 * La page est recalculée à chaque visite : les réglages viennent d'être écrits,
 * et une version en cache montrerait l'état d'avant.
 */
export const dynamic = "force-dynamic";

/**
 * La boîte des réglages. Sur grand écran, deux colonnes qui s'empilent chacune
 * à sa hauteur : les grands thèmes (les révisions, le signalement) à gauche,
 * les petits à droite. Sur téléphone, les colonnes s'effacent (`contents`) et
 * l'ordre des thèmes se lit par `order`.
 */
const BOITE = "mx-auto w-full max-w-6xl";
const COLONNE = "max-lg:contents lg:flex lg:flex-col lg:gap-pas-6";

/**
 * Une donnée du compte qu'on ne change pas ici, et pourquoi : une valeur
 * intouchable sans raison écrite ressemble à une fonctionnalité oubliée.
 */
function Ligne({ intitule, valeur, raison }: { intitule: string; valeur: string; raison: string }) {
  return (
    <div className="p-pas-4 rounded-champ bg-surface-craie">
      <div className="gap-pas-4 flex flex-wrap items-baseline justify-between">
        <dt className="text-corps font-semibold text-stone-900">{intitule}</dt>
        <dd className="text-petit font-mono text-stone-700 tabular-nums">{valeur}</dd>
      </div>
      <p className="mt-pas-1 text-petit text-stone-500">{raison}</p>
    </div>
  );
}

/** Ce que porte l'adresse au retour de Stripe. Rien d'autre n'est lu ici. */
type Parametres = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PageReglages({ searchParams }: Parametres) {
  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const [reglages, offre, dossier, parametres] = await Promise.all([
    lireReglages(utilisateur.id),
    lireLOffreDuCompte(utilisateur.id),
    // Un dossier chez Stripe, même sans abonnement en cours : c'est ce qui dit
    // s'il y a des factures et une carte à aller voir.
    lireDossierStripe(utilisateur.id),
    searchParams,
  ]);

  /**
   * L'exploitant ne voit ni « Comment ça marche », ni l'export, ni la
   * suppression : il détient déjà les données, et ce bouton qui efface tout
   * n'a rien à faire sur l'écran qu'il ouvre pour vérifier son fuseau.
   */
  const administrateur = estAdministrateur(utilisateur.email);
  const t = await getTranslations("compte.reglages");
  const tDonnees = await getTranslations("compte.donnees");
  const tOffre = await getTranslations("compte.offre");

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" remplit className="md:pb-pas-16">
        <div className={BOITE}>
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em]">
            {t("titre")}
          </h1>
          <p className="mt-pas-3 text-corps text-stone-500">{t("chapo")}</p>
        </div>

        <div
          className={`${BOITE} mt-pas-12 gap-pas-4 md:gap-pas-6 grid lg:grid-cols-12 lg:items-start`}
        >
          <div className={`${COLONNE} lg:col-span-7`}>
            <ThemeDeReglages
              id="theme-revisions"
              titre={t("themes.revisions")}
              className="max-lg:order-1"
            >
              <FormulaireDeReglages
                plafond={reglages.sessionCap}
                rappelActif={reglages.dailyReminderEnabled}
                heureDuRappel={reglages.dailyReminderHour}
                alerteActive={reglages.streakAlertEnabled}
                emailsActifs={reglages.emailOptOutAt === null}
              />
            </ThemeDeReglages>

            {/* Le seul endroit où signaler autre chose qu'une question. Ici et pas
                dans la navigation : c'est une porte de service, trouvable sans
                occuper le devant. */}
            <ThemeDeReglages
              id="theme-probleme"
              titre={t("probleme.titre")}
              className="max-lg:order-4"
            >
              <p className="text-petit text-stone-500">{t("probleme.texte")}</p>

              <div className="mt-pas-6">
                <UnRetour />
              </div>

              {/* Pas de lien vers l'administration : il est dans le rail, et un
                  raccourci en double finit par mentir. */}
              {administrateur ? null : (
                <p className="mt-pas-6">
                  <Link
                    href={ROUTES.commentCaMarche}
                    className="rounded-galet text-petit text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline focus-visible:underline"
                  >
                    {t("commentCaMarche")}
                  </Link>
                </p>
              )}
            </ThemeDeReglages>
          </div>

          <div className={`${COLONNE} lg:col-span-5`}>
            {/* Le geste d'achat est ici et pas sur la page de tarifs : là-bas on
                décide, ici on paie. */}
            <ThemeDeReglages
              id="theme-offre"
              titre={tOffre("titre")}
              ton="roche"
              className="max-lg:order-2"
            >
              <TonOffre
                plan={offre.plan}
                plafond={offre.plafond}
                terme={
                  offre.finDePeriode
                    ? termeLisible(
                        offre.finDePeriode,
                        reglages.timezone,
                        ETIQUETTE_INTL[await langueDeLaRequete()],
                      )
                    : null
                }
                resilieALaFin={offre.resilieALaFin}
                ouvert={paiementOuvert()}
                retourDePaiement={parametres[PARAMETRE_DE_RETOUR] === RETOUR_ACCEPTE}
                dossier={dossier.clientId !== null}
              />
            </ThemeDeReglages>

            {/* La langue s'enregistre au clic, hors du formulaire : elle vit avec
                le fuseau, l'autre donnée qui dit où et quand tu lis. */}
            <ThemeDeReglages
              id="theme-langue"
              titre={t("themes.langue")}
              className="max-lg:order-3"
            >
              <div className="gap-pas-2 flex flex-col">
                <ChoixDeLaLangue langue={reglages.langue} />
                <dl>
                  <Ligne
                    intitule={t("fuseau.intitule")}
                    valeur={reglages.timezone}
                    raison={t("fuseau.raison")}
                  />
                </dl>
              </div>
            </ThemeDeReglages>

            <ThemeDeReglages
              id="theme-compte"
              titre={t("themes.compte")}
              className="max-lg:order-5"
            >
              <div className="gap-pas-6 flex flex-col items-start">
                <dl className="w-full">
                  <Ligne
                    intitule={t("adresse.intitule")}
                    valeur={utilisateur.email}
                    raison={t("adresse.raison")}
                  />
                </dl>

                <BoutonDeconnexion />
              </div>
            </ThemeDeReglages>

            {administrateur ? null : (
              <ThemeDeReglages
                id="theme-donnees"
                titre={tDonnees("titre")}
                className="max-lg:order-6"
              >
                <MesDonnees />
              </ThemeDeReglages>
            )}
          </div>
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
