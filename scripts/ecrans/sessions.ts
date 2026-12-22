import path from "node:path";
import { ROUTES } from "@/lib/auth/routes";
import { prisma } from "@/lib/db/client";
import {
  APPAREILS,
  attendreQueToutSoitPose,
  ouvrirUneFenetre,
  type Appareil,
  type Navigateurs,
} from "./appareils";
import { deposerDesConcepts, ouvrirUnCompte } from "./comptes";
import type { ConstatSitue } from "./constat";
import { conceptsOrdinaires, type ConceptPose } from "./contenus";
import { CONCEPTS_PIEGES } from "./contenus-pieges";
import { controlerLaPage } from "./injection";
import { jouerLaSession } from "./jouer-une-session";
import { photographier } from "./regarder";

/** Des sessions et des entraînements entiers, contrôlés à chaque état de chaque question. */

type Partie = {
  nom: string;
  appareil: Appareil;
  concepts: readonly ConceptPose[];
  chemin: string;
};

function listerLesParties(): Partie[] {
  const { petit, iphone, bureau } = APPAREILS;

  return [
    ...[petit, iphone, bureau].map((appareil) => ({
      nom: "session-pieges",
      appareil,
      concepts: CONCEPTS_PIEGES,
      chemin: ROUTES.reviser,
    })),
    ...[petit, bureau].map((appareil) => ({
      nom: "session-ordinaire",
      appareil,
      concepts: conceptsOrdinaires(8),
      chemin: ROUTES.reviser,
    })),
    {
      nom: "entrainement",
      appareil: iphone,
      concepts: conceptsOrdinaires(6),
      chemin: ROUTES.entrainement,
    },
  ];
}

/** Une réponse, un passage : deux lignes pour un concept fausseraient sa mémoire. */
async function compterLesPassages(userId: string, vue: string): Promise<ConstatSitue[]> {
  const parConcept = await prisma.review.groupBy({
    by: ["atomId"],
    where: { userId, mode: "SESSION" },
    _count: true,
  });

  return parConcept
    .filter(({ _count }) => _count > 1)
    .map(({ atomId, _count }) => ({
      regle: "Une réponse n'écrit qu'un passage",
      gravite: "grave",
      ou: atomId,
      detail: `${_count} passages pour une seule question`,
      vue,
    }));
}

async function jouer(
  navigateurs: Navigateurs,
  { nom, appareil, concepts, chemin }: Partie,
  dossier: string,
): Promise<ConstatSitue[]> {
  const userId = await ouvrirUnCompte(`${nom}-${appareil.cle}`);

  await deposerDesConcepts(userId, concepts);
  const { contexte, page, relever } = await ouvrirUneFenetre(navigateurs, appareil, userId);
  const constats: ConstatSitue[] = [];
  let vue = `${nom} · ${appareil.cle}`;

  try {
    await page.goto(chemin);
    await attendreQueToutSoitPose(page);
    // L'entraînement s'ouvre sur une page qui l'explique.
    if (chemin === ROUTES.entrainement) {
      await page.getByRole("button", { name: "Commencer" }).click();
      await page.locator("[data-passage]").waitFor();
    }
    const faites = await jouerLaSession(page, async (moment, rang) => {
      const etape = moment === "fin" ? "fin" : `${String(rang + 1).padStart(2, "0")}-${moment}`;

      vue = `${nom} · ${appareil.cle} · ${etape}`;
      const releves = await controlerLaPage(page, appareil.tactile);

      await photographier(
        page,
        path.join(dossier, "sessions", `${nom}-${appareil.cle}-${etape}.png`),
      );
      constats.push(...[...releves, ...relever()].map((constat) => ({ ...constat, vue })));
    });

    if (faites < concepts.length) {
      constats.push({
        regle: "La session sert tous les concepts dus",
        gravite: "grave",
        ou: "session",
        detail: `${faites} question(s) sur ${concepts.length}`,
        vue,
      });
    }
  } catch (erreur) {
    const detail = erreur instanceof Error ? (erreur.message.split("\n")[0] ?? "") : String(erreur);

    await page.screenshot({
      path: path.join(dossier, "sessions", `${nom}-${appareil.cle}-panne.png`),
    });
    constats.push({
      regle: "La session va à son terme",
      gravite: "grave",
      ou: "session",
      detail,
      vue,
    });
  } finally {
    await contexte.close();
  }

  return [...constats, ...(await compterLesPassages(userId, `${nom} · ${appareil.cle}`))];
}

export async function jouerToutesLesSessions(
  navigateurs: Navigateurs,
  dossier: string,
): Promise<ConstatSitue[]> {
  const parties = listerLesParties();

  return (await Promise.all(parties.map((partie) => jouer(navigateurs, partie, dossier)))).flat();
}
