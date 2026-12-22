import type { Viewport } from "next";
import { Strates } from "@/components/coquille/strates";
import { CompteurDeVisite } from "@/components/site/compteur-de-visite";
import { Essai } from "@/components/site/essai";
import { Ouverture } from "@/components/site/ouverture";
import { PasCeci } from "@/components/site/pas-ceci";
import { Feuille, PileDeFeuilles } from "@/components/site/pile-de-feuilles";
import { Sentier } from "@/components/site/sentier";
import { visiteACompter } from "@/lib/auth/arrivee";
import { lireLUtilisateur } from "@/lib/auth/session";
import { lireLEssaiEnCours } from "@/lib/depots/essai-en-cours";
import { CIEL } from "@/lib/design/couleurs-hors-css";
import { inviteDeDepot } from "@/lib/domain/invites-de-depot";
import { langueDeLaRequete } from "@/lib/i18n/langue-de-la-requete";

/** L'accueil s'ouvre sur le ciel, jusque sous la barre d'état. */
export const viewport: Viewport = { themeColor: CIEL };

/**
 * La page publique : une pile de feuilles qui se recouvrent au défilement,
 * chacune bordée d'une coupe de roche (voir `PileDeFeuilles`). Chaque coupe a
 * sa propre graine, pour qu'aucune ne ressemble à un séparateur de gabarit. Le
 * pied de page vit dans la dernière feuille, celle de la roche.
 */
/** Rendue à la demande : l'invite du champ change à chaque chargement. */
export const dynamic = "force-dynamic";

export default async function PageAccueil() {
  const langue = await langueDeLaRequete();
  // Ici : qui revient retrouve ses concepts au premier rendu, sans aller-retour.
  const essaiPrecedent = await lireLEssaiEnCours();
  const connecte = (await lireLUtilisateur()) !== null;
  const aCompter = !connecte && (await visiteACompter()) !== null;
  // L'invite change à chaque visite, et c'est voulu. Un Server Component se rend
  // une fois par requête : la règle de pureté, qui ne le distingue pas d'un
  // composant client, ne s'applique pas ici.
  // eslint-disable-next-line react-hooks/purity
  const invite = inviteDeDepot(Math.random(), langue);

  return (
    <PileDeFeuilles>
      {/* Le hero porte le même titre et le même cairn pour tout le monde ; son
          geste mène à l'essai ou à la journée selon l'état. */}
      <Feuille>
        <Ouverture connecte={connecte} />
        {aCompter ? <CompteurDeVisite /> : null}
      </Feuille>

      {/* L'essai n'existe que pour un visiteur. */}
      {connecte ? null : (
        <Feuille bord={<Strates de="ombre" vers="papier" graine="accueil-essai" enBord />}>
          <Essai invite={invite} essaiPrecedent={essaiPrecedent} />
        </Feuille>
      )}

      {/* Trois scènes à regarder jouer : la tenue est plus longue. */}
      <Feuille
        tenue="longue"
        bord={<Strates de="papier" vers="lac" graine="accueil-sentier" enBord />}
      >
        <Sentier />
      </Feuille>

      <Feuille bord={<Strates de="lac" vers="roche" graine="accueil-pas-ceci" enBord />}>
        <PasCeci connecte={connecte} langue={langue} />
      </Feuille>
    </PileDeFeuilles>
  );
}
