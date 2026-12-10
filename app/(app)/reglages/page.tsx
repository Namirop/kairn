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
/** Les rangées d'une carte, séparées d'un filet d'encre diluée. */
const RANGEES = "divide-y divide-stone-900/8";

/**
 * Une donnée du compte qu'on ne change pas ici, et pourquoi : une valeur
 * intouchable sans raison écrite ressemble à une fonctionnalité oubliée.
 */
function Ligne({ intitule, valeur, raison }: { intitule: string; valeur: string; raison: string }) {
  return (
    <div>
      <div className="gap-pas-4 flex flex-wrap items-baseline justify-between">
        <dt className="text-corps font-semibold text-stone-900">{intitule}</dt>
        <dd className="text-petit font-medium text-stone-700 tabular-nums">{valeur}</dd>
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

  const sections = [
    { id: "theme-revisions", titre: t("themes.revisions"), icone: Repeat },
    { id: "theme-offre", titre: tOffre("titre"), icone: Gem },
    { id: "theme-langue", titre: t("themes.langue"), icone: Globe },
    { id: "theme-compte", titre: t("themes.compte"), icone: UserRound },
    ...(administrateur ? [] : [{ id: "theme-donnees", titre: tDonnees("titre"), icone: Archive }]),
    { id: "theme-probleme", titre: t("probleme.titre"), icone: MessageSquareText },
  ];

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" remplit className="md:pt-pas-16 md:pb-pas-16">
        <div className={BOITE}>
          <h1 className="font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em]">
            {t("titre")}
          </h1>
          <p className="mt-pas-3 text-corps text-stone-500">{t("chapo")}</p>
        </div>

        <div
          className={`${BOITE} mt-pas-12 gap-pas-12 grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start`}
        >
          {/* Le sommaire suit la lecture : il colle au haut de la feuille
              pendant que les cartes défilent. */}
          <nav aria-label={t("sommaire")} className="lg:top-pas-8 hidden lg:sticky lg:block">
            <ul className="gap-pas-1 flex flex-col">
              {sections.map(({ id, titre, icone: Icone }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="gap-pas-3 px-pas-3 py-pas-2 rounded-champ text-petit flex items-center font-medium text-stone-700 transition-colors hover:bg-stone-900/6 hover:text-stone-900"
                  >
                    <Icone aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                    {titre}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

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
              <div className={RANGEES}>
                <ChoixDeLaLangue langue={reglages.langue} />
                <dl className="py-pas-6 last:pb-0">
                  <Ligne
                    intitule={t("fuseau.intitule")}
                    valeur={reglages.timezone}
                    raison={t("fuseau.raison")}
                  />
                </dl>
              </div>
            </ThemeDeReglages>

            <ThemeDeReglages id="theme-compte" titre={t("themes.compte")}>
              <div className={RANGEES}>
                <dl className="pb-pas-6">
                  <Ligne
                    intitule={t("adresse.intitule")}
                    valeur={utilisateur.email}
                    raison={t("adresse.raison")}
                  />
                </dl>
                <div className="pt-pas-6">
                  <BoutonDeconnexion />
                </div>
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
              <p className="text-petit text-stone-500">{t("probleme.texte")}</p>

              <div className="mt-pas-6">
                <UnRetour />
              </div>

              {/* Pas de lien vers l'administration : il est dans le rail, et un
                  raccourci en double finit par mentir. */}
              {administrateur ? null : (
                <div className="mt-pas-8 pt-pas-6 border-t border-stone-900/8">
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
