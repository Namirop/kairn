import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/components/coquille/lien";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { GrilleDepots } from "@/components/depots/grille-depots";
import { InviteInstallation } from "@/components/pwa/invite-installation";
import { CaseDuJour } from "@/components/tableau/case-du-jour";
import { ColonneCairn } from "@/components/tableau/colonne-cairn";
import { CompteurDu } from "@/components/tableau/compteur-du";
import { ProgressionDuCairn } from "@/components/tableau/progression-du-cairn";
import { RetoursDeLaSemaine } from "@/components/tableau/retours-de-la-semaine";
import { TitreDuCairn } from "@/components/tableau/titre-du-cairn";
import { SignalDeDette } from "@/components/tableau/signal-de-dette";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { lireTableauDeBord } from "@/lib/db/tableau-de-bord";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tableau.aujourdhui");

  return { title: t("titre") };
}

/**
 * Le tableau de bord : ce qu'il y a à faire aujourd'hui, ce qui revient dans la
 * semaine, ce qu'on a déposé, et le cairn qui ferme l'écran. La composition vit
 * dans `app/styles/aujourdhui.css`.
 */
export default async function PageAujourdhui() {
  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const maintenant = new Date();
  const tableau = await lireTableauDeBord(utilisateur.id, maintenant);
  const t = await getTranslations("tableau.aujourdhui.cairn");
  const tDepots = await getTranslations("tableau.aujourdhui.depots");
  // `atomsConsolidated` compte aussi les archivés, qui posent une pierre : le
  // nom de colonne est resté pour éviter une migration.
  const retenus = tableau.stats?.atomsConsolidated ?? 0;
  const semaineVide = tableau.retours.every((retour) => retour.nombre === 0);

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" remplit className="md:pt-pas-16 md:pb-pas-12 bento-du-jour">
        <CaseDuJour zone="jour" surface="nue" className="lg:pr-pas-8 lg:py-pas-4">
          <CompteurDu
            charge={tableau.charge}
            aDesAtoms={tableau.totalAtoms > 0}
            conceptsSansQuestions={tableau.conceptsSansQuestions}
            plafond={tableau.plafond}
            faitsAujourdhui={tableau.faitsAujourdhui}
            detteSignalee={tableau.arriere.signaler}
          />

          {tableau.arriere.signaler ? (
            <div className="mt-pas-8 max-w-xl">
              <SignalDeDette
                enAttente={tableau.charge.enAttente}
                jours={tableau.arriere.jours}
                plafond={tableau.plafond}
              />
            </div>
          ) : null}

          {/* Sous le compteur, encore dans le premier écran d'un téléphone. Ici
              seulement : à l'entrée, proposer d'installer ne coupe rien. */}
          <InviteInstallation />
        </CaseDuJour>

        {/* Sans retour, la case n'a qu'une phrase : étirée à la hauteur du
            compteur, elle ne serait qu'un grand cadre vide. */}
        <CaseDuJour zone="semaine" className={semaineVide ? "self-start" : undefined}>
          <RetoursDeLaSemaine retours={tableau.retours} />
        </CaseDuJour>

        <CaseDuJour zone="depots" surface="nue">
          <section aria-labelledby="titre-depots">
            <div className="mb-pas-4 gap-pas-4 flex items-baseline justify-between">
              <h2
                id="titre-depots"
                className="font-display text-titre-bloc leading-tight font-bold"
              >
                {tDepots("titre")}
              </h2>
              {tableau.depots.length > 0 ? (
                <Link
                  href={ROUTES.depots}
                  className="text-petit cible-au-doigt rounded-galet gap-pas-1 inline-flex items-center font-semibold text-stone-700 transition-colors hover:text-stone-900"
                >
                  {tDepots("toutVoir")}
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              ) : null}
            </div>
            <GrilleDepots depots={tableau.depots} maintenant={maintenant} fuseau={tableau.fuseau} />
          </section>
        </CaseDuJour>

        <CaseDuJour zone="cairn" surface="roche">
          {/* Le texte et les mesures à gauche, le dessin à droite, posé à même
              la roche et au bas de la case : un cairn repose sur le sol du
              panneau, il n'est pas encadré. Sous `lg`, le rail ne laisse pas
              la largeur de deux colonnes : tout s'empile, comme au téléphone. */}
          <div className="gap-pas-6 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="gap-pas-6 lg:p-pas-2 flex flex-col">
              <div>
                <TitreDuCairn retenus={retenus} />
                <p className="mt-pas-3 text-corps max-w-md leading-relaxed text-stone-300">
                  {t("promesse")}
                </p>
              </div>

              <div className="lg:mt-auto">
                <ProgressionDuCairn streak={tableau.serie} xp={tableau.stats?.xp ?? 0} />
              </div>
            </div>

            {/* Empilée, la boîte prend la hauteur du dessin : une hauteur
                minimale laissait un vide entre la progression et le cairn. */}
            <div className="lg:pt-pas-6 flex lg:min-h-56">
              <ColonneCairn retenus={retenus} graines={tableau.grainesDuCairn} />
            </div>
          </div>
        </CaseDuJour>
      </Panneau>
    </PileDePanneaux>
  );
}
