import { cn } from "@/lib/fusion-des-classes";
import type { Metadata } from "next";
import Link from "next/link";
import { Archive, BookOpen, Gem, Globe, MessageSquareText, Repeat, UserRound } from "lucide-react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BoutonDeconnexion } from "@/components/compte/bouton-deconnexion";
import { MesDonnees } from "@/components/compte/mes-donnees";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { ChoixDeLaLangue } from "@/components/reglages/choix-de-la-langue";
import { FormulaireDeReglages } from "@/components/reglages/formulaire-de-reglages";
import { GroupeDeReglages, RANGEE } from "@/components/reglages/reglage";
import { SommaireDesReglages } from "@/components/reglages/sommaire-des-reglages";
import { ThemeDeReglages } from "@/components/reglages/theme-de-reglages";
import { TonOffre } from "@/components/reglages/ton-offre";
import { UnRetour } from "@/components/reglages/un-retour";
import { Button } from "@/components/ui/button";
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
 * La page des réglages : le titre, puis un sommaire collant à gauche et une
 * seule colonne de cartes à droite, dans l'ordre où l'on vient les chercher —
 * les révisions, l'offre, la langue, le compte, les données, et la porte de
 * service. Une colonne plutôt qu'une mosaïque : chaque carte a la même largeur
 * et ses rangées s'alignent d'une carte à l'autre. Sur téléphone, le sommaire
 * s'efface.
 */
const BOITE = "mx-auto w-full max-w-5xl";

/**
 * Une donnée du compte qu'on ne change pas ici, et pourquoi : une valeur
 * intouchable sans raison écrite ressemble à une fonctionnalité oubliée.
 */
function Ligne({ intitule, valeur, raison }: { intitule: string; valeur: string; raison: string }) {
  return (
    // Sur téléphone, la valeur suit le nom : à droite, elle repoussait la
    // raison dans une colonne de trois mots.
    <dl
      className={`${RANGEE} gap-x-pas-4 gap-y-pas-1 grid items-center sm:grid-cols-[minmax(0,1fr)_auto]`}
    >
      <dt className="text-corps font-semibold text-stone-900">{intitule}</dt>
      <dd className="text-petit font-medium break-all text-stone-700 tabular-nums sm:col-start-2 sm:row-span-2 sm:row-start-1">
        {valeur}
      </dd>
      <dd className="text-petit text-stone-500">{raison}</dd>
    </dl>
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

  const icone = { "aria-hidden": true, strokeWidth: 1.75 };
  const sections = [
    { id: "theme-revisions", titre: t("themes.revisions"), icone: <Repeat {...icone} /> },
    { id: "theme-offre", titre: tOffre("titre"), icone: <Gem {...icone} /> },
    { id: "theme-langue", titre: t("themes.langue"), icone: <Globe {...icone} /> },
    { id: "theme-compte", titre: t("themes.compte"), icone: <UserRound {...icone} /> },
    ...(administrateur
      ? []
      : [{ id: "theme-donnees", titre: tDonnees("titre"), icone: <Archive {...icone} /> }]),
    {
      id: "theme-probleme",
      titre: t("probleme.titre"),
      icone: <MessageSquareText {...icone} />,
    },
  ];

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" remplit className="md:pt-pas-16 md:pb-pas-16">
        <div className={cn(BOITE, "max-md:text-center")}>
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em] text-balance">
            {t("titre")}
          </h1>
          <p className="mt-pas-3 text-corps text-pretty text-stone-500">{t("chapo")}</p>
        </div>

        <div
          className={`${BOITE} mt-pas-12 gap-pas-12 grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start`}
        >
          {/* Le sommaire suit la lecture : il colle au haut de la feuille
              pendant que les cartes défilent, et marque le thème lu. */}
          <SommaireDesReglages intitule={t("sommaire")} sections={sections} />

          <div className="gap-pas-6 flex min-w-0 flex-col">
            <ThemeDeReglages id="theme-revisions" titre={t("themes.revisions")}>
              <FormulaireDeReglages
                plafond={reglages.sessionCap}
                rappelActif={reglages.dailyReminderEnabled}
                heureDuRappel={reglages.dailyReminderHour}
                alerteActive={reglages.streakAlertEnabled}
                emailsActifs={reglages.emailOptOutAt === null}
              />
            </ThemeDeReglages>

            {/* Le geste d'achat est ici et pas sur la page de tarifs : là-bas on
                décide, ici on paie. */}
            <ThemeDeReglages id="theme-offre" titre={tOffre("titre")} ton="roche">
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
            <ThemeDeReglages id="theme-langue" titre={t("themes.langue")}>
              <GroupeDeReglages>
                <ChoixDeLaLangue langue={reglages.langue} />
                <Ligne
                  intitule={t("fuseau.intitule")}
                  valeur={reglages.timezone}
                  raison={t("fuseau.raison")}
                />
              </GroupeDeReglages>
            </ThemeDeReglages>

            <ThemeDeReglages id="theme-compte" titre={t("themes.compte")}>
              <GroupeDeReglages>
                <Ligne
                  intitule={t("adresse.intitule")}
                  valeur={utilisateur.email}
                  raison={t("adresse.raison")}
                />
              </GroupeDeReglages>
              <div className="mt-pas-4">
                <BoutonDeconnexion />
              </div>
            </ThemeDeReglages>

            {administrateur ? null : (
              <ThemeDeReglages id="theme-donnees" titre={tDonnees("titre")}>
                <MesDonnees />
              </ThemeDeReglages>
            )}

            {/* Le seul endroit où signaler autre chose qu'une question. Ici et pas
                dans la navigation : c'est une porte de service, trouvable sans
                occuper le devant. */}
            <ThemeDeReglages id="theme-probleme" titre={t("probleme.titre")}>
              <p className="text-petit -mt-pas-2 text-stone-500">{t("probleme.texte")}</p>

              <div className="mt-pas-4">
                <UnRetour />
              </div>

              {/* Pas de lien vers l'administration : il est dans le rail, et un
                  raccourci en double finit par mentir. */}
              {administrateur ? null : (
                <div className="mt-pas-6 pt-pas-4 border-t border-stone-900/8">
                  <Button asChild variant="outline" size="sm">
                    <Link href={ROUTES.commentCaMarche}>
                      <BookOpen aria-hidden />
                      {t("commentCaMarche")}
                    </Link>
                  </Button>
                </div>
              )}
            </ThemeDeReglages>
          </div>
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
