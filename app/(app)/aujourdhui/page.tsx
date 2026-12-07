import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { InviteInstallation } from "@/components/pwa/invite-installation";
import { CaseDuJour } from "@/components/tableau/case-du-jour";
import { ColonneCairn } from "@/components/tableau/colonne-cairn";
import { CompteurDu } from "@/components/tableau/compteur-du";
import { ListeDepots } from "@/components/tableau/liste-depots";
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
 * Le tableau de bord, en cases autour du cairn : ce qu'il y a à faire
 * aujourd'hui, ce qui revient dans la semaine, ce qu'on a déposé, et le cairn
 * qui tient toute la hauteur. La composition vit dans `app/styles/aujourdhui.css`.
 */
export default async function PageAujourdhui() {
  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const maintenant = new Date();
  const tableau = await lireTableauDeBord(utilisateur.id, maintenant);
  const t = await getTranslations("tableau.aujourdhui.cairn");
  // `atomsConsolidated` compte aussi les archivés, qui posent une pierre : le
  // nom de colonne est resté pour éviter une migration.
  const retenus = tableau.stats?.atomsConsolidated ?? 0;

  return (
    <PileDePanneaux>
      <Panneau surface="papier" remplit className="md:py-pas-12 bento-du-jour">
        <CaseDuJour zone="jour" surface="nue">
          <CompteurDu
            charge={tableau.charge}
            aDesAtoms={tableau.totalAtoms > 0}
            conceptsSansQuestions={tableau.conceptsSansQuestions}
            plafond={tableau.plafond}
            faitsAujourdhui={tableau.faitsAujourdhui}
            detteSignalee={tableau.arriere.signaler}
          />

          {tableau.arriere.signaler ? (
            <div className="mt-pas-8">
              <SignalDeDette
                enAttente={tableau.charge.enAttente}
                jours={tableau.arriere.jours}
                plafond={tableau.plafond}
              />
            </div>
          ) : null}

          {/* Sous le compteur, qui reste la première chose lue, mais encore
              dans le premier écran d'un téléphone. Ici seulement : c'est
              l'écran d'entrée, où proposer d'installer ne coupe rien. */}
          <InviteInstallation />
        </CaseDuJour>

        <CaseDuJour zone="semaine">
          <RetoursDeLaSemaine retours={tableau.retours} />
        </CaseDuJour>

        <CaseDuJour zone="cairn" surface="roche">
          <div className="gap-pas-8 flex h-full flex-col">
            <div>
              <TitreDuCairn retenus={retenus} />
              <p className="mt-pas-3 text-petit max-w-md leading-relaxed text-stone-300">
                {t("promesse")}
              </p>
            </div>

            <ColonneCairn retenus={retenus} graines={tableau.grainesDuCairn} />

            <ProgressionDuCairn
              streak={tableau.stats?.currentStreak ?? 0}
              xp={tableau.stats?.xp ?? 0}
            />
          </div>
        </CaseDuJour>

        <CaseDuJour zone="depots">
          <ListeDepots
            depots={tableau.depots}
            maintenant={maintenant}
            fuseau={tableau.fuseau}
            surface="ombre"
          />
        </CaseDuJour>
      </Panneau>
    </PileDePanneaux>
  );
}
