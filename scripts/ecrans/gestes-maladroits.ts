import path from "node:path";
import type { BrowserContext, Page } from "@playwright/test";
import { ROUTES } from "@/lib/auth/routes";
import { prisma } from "@/lib/db/client";
import {
  APPAREILS,
  attendreQueToutSoitPose,
  ouvrirUneFenetre,
  type Navigateurs,
} from "./appareils";
import { deposerDesConcepts, ouvrirUnCompte } from "./comptes";
import type { ConstatSitue } from "./constat";
import { conceptsOrdinaires, type ConceptPose } from "./contenus";
import { jouerLaSession } from "./jouer-une-session";

/** Ce que fait quelqu'un de pressé, distrait ou mal connecté. Chaque geste a son compte. */

type Terrain = { page: Page; contexte: BrowserContext; userId: string };

type GesteMaladroit = {
  nom: string;
  /** Ce qui doit rester vrai : le constat reprend cette phrase. */
  regle: string;
  chemin: string;
  concepts?: readonly ConceptPose[];
  /** Rend ce qui ne va pas, ou `null`. */
  faire: (terrain: Terrain) => Promise<string | null>;
};

const QCM = conceptsOrdinaires(40)
  .filter(({ question }) => question.format === "MCQ")
  .slice(0, 4);
const OUVERTES = conceptsOrdinaires(40)
  .filter(({ question }) => question.format === "SHORT_ANSWER")
  .slice(0, 4);
const OPTIONS = "[data-passage] li button";
const PHRASE = "Le lichen est une symbiose entre un champignon et une algue. ";

const passages = (userId: string) => prisma.review.count({ where: { userId } });
const nomme = (page: Page, nom: RegExp) => page.getByRole("button", { name: nom }).first();

const GESTES_MALADROITS: readonly GesteMaladroit[] = [
  {
    nom: "double-depot",
    regle: "Deux appuis sur « Déposer » ne font qu'un dépôt",
    chemin: ROUTES.depotNouveau,
    faire: async ({ page, userId }) => {
      await page.locator("textarea#texte").fill(PHRASE.repeat(4));
      await page.locator("button[type='submit']").dblclick();
      await page.waitForURL((url) => url.pathname !== ROUTES.depotNouveau);
      const depots = await prisma.input.count({ where: { userId } });

      return depots === 1 ? null : `${depots} dépôts`;
    },
  },
  {
    nom: "double-reponse",
    regle: "Deux appuis sur une réponse n'écrivent qu'un passage",
    chemin: ROUTES.reviser,
    concepts: QCM,
    faire: async ({ page, userId }) => {
      await page.locator(OPTIONS).first().dblclick();
      await page.waitForTimeout(1500);
      const ecrits = await passages(userId);

      return ecrits === 1 ? null : `${ecrits} passages`;
    },
  },
  {
    nom: "rechargement",
    regle: "Recharger la page ne repose pas une question déjà répondue",
    chemin: ROUTES.reviser,
    concepts: QCM,
    faire: async ({ page, userId }) => {
      await page.locator(OPTIONS).first().click();
      await page.waitForTimeout(1500);
      await page.reload();
      await attendreQueToutSoitPose(page);
      const restantes = await jouerLaSession(page, async () => undefined);
      const ecrits = await passages(userId);

      return restantes === QCM.length - 1 && ecrits === QCM.length
        ? null
        : `${restantes} questions après rechargement, ${ecrits} passages au total`;
    },
  },
  {
    nom: "retour-arriere",
    regle: "Le retour du navigateur sort de la session puis y revient",
    chemin: ROUTES.aujourdhui,
    concepts: QCM,
    faire: async ({ page }) => {
      await page.locator(`a[href='${ROUTES.reviser}']`).filter({ visible: true }).first().click();
      await page.waitForURL(`**${ROUTES.reviser}`);
      await page.locator(OPTIONS).first().click();
      await page.goBack();
      await page.waitForURL(`**${ROUTES.aujourdhui}`);
      await page.goForward();
      await page.waitForURL(`**${ROUTES.reviser}`);
      await attendreQueToutSoitPose(page);

      return (await page.locator(OPTIONS).count()) > 0 ? null : "aucune question au retour";
    },
  },
  {
    nom: "reseau-coupe-en-session",
    regle: "Sans réseau, une réponse le dit, et repart quand il revient",
    chemin: ROUTES.reviser,
    concepts: OUVERTES,
    faire: async ({ page, contexte, userId }) => {
      await nomme(page, /^Voir la réponse$/).click();
      await contexte.setOffline(true);
      await nomme(page, /^J'y étais$/).click();
      const prevenu = await page
        .getByText(/n'a pas pu être enregistré/)
        .waitFor({ timeout: 6000 })
        .then(
          () => true,
          () => false,
        );

      await contexte.setOffline(false);
      if (!prevenu) return "aucun message";

      await nomme(page, /^J'y étais$/).click();
      await page.waitForTimeout(1500);

      return (await passages(userId)) === 1 ? null : "la réponse ne repart pas";
    },
  },
  {
    nom: "reseau-coupe-au-depot",
    regle: "Sans réseau, le texte à déposer reste à l'écran, et repart avec son image",
    chemin: ROUTES.depotNouveau,
    faire: async ({ page, contexte }) => {
      const champ = page.locator("textarea#texte");

      await champ.fill(PHRASE.repeat(4));
      await page.locator("input#image").setInputFiles({
        name: "capture.png",
        mimeType: "image/png",
        buffer: await page.screenshot(),
      });
      await page.waitForTimeout(1500);
      await contexte.setOffline(true);
      await page.locator("button[type='submit']").click();
      await page.waitForTimeout(2500);

      if ((await champ.count()) === 0 || !(await champ.inputValue()).startsWith("Le lichen")) {
        return "le texte a disparu";
      }

      const image = await page
        .locator("input#image")
        .evaluate((element) => (element instanceof HTMLInputElement ? element.files?.length : 0));

      if (image !== 1) return "l'image jointe a disparu";

      await contexte.setOffline(false);
      await page.locator("button[type='submit']").click();

      return page.waitForURL(/\/depots\/(?!nouveau)/, { timeout: 8000 }).then(
        () => null,
        () => "le dépôt ne repart pas",
      );
    },
  },
  {
    nom: "session-expiree",
    regle: "Une connexion expirée se dit, et ramène à la connexion",
    chemin: ROUTES.reviser,
    concepts: OUVERTES,
    faire: async ({ page, contexte }) => {
      await nomme(page, /^Voir la réponse$/).click();
      await contexte.clearCookies();
      await nomme(page, /^J'y étais$/).click();
      await page.waitForTimeout(2500);

      const dit = await page.getByText(/expiré|Reconnecte-toi|n'a pas pu être enregistré/).count();

      if (dit > 0 || page.url().includes(ROUTES.connexion)) return null;

      return "ni message, ni page de connexion";
    },
  },
  {
    nom: "arreter-en-cours",
    regle: "Arrêter après avoir vu la réponse compte un seul passage",
    chemin: ROUTES.reviser,
    concepts: OUVERTES,
    faire: async ({ page, userId }) => {
      await nomme(page, /^Voir la réponse$/).click();
      await nomme(page, /^Arrêter là$/).click();
      await nomme(page, /^Arrêter$/).click();
      await page.waitForURL(`**${ROUTES.aujourdhui}`);
      const ecrits = await passages(userId);

      return ecrits === 1 ? null : `${ecrits} passages`;
    },
  },
  {
    nom: "texte-demesure",
    regle: "Un texte trop long est refusé avant l'envoi, avec sa raison",
    chemin: ROUTES.depotNouveau,
    faire: async ({ page }) => {
      await page.locator("textarea#texte").fill(PHRASE.repeat(1200));
      await page.waitForTimeout(300);
      const statut = await page.locator("form [role='status']").first().innerText();
      const actif = await page.locator("button[type='submit']").isEnabled();

      return !actif && statut.trim() ? null : `bouton actif : ${actif}, message « ${statut} »`;
    },
  },
  {
    nom: "depot-vide",
    regle: "Un dépôt vide ne part pas, et le dit",
    chemin: ROUTES.depotNouveau,
    faire: async ({ page, userId }) => {
      const envoi = page.locator("button[type='submit']");

      await page.locator("textarea#texte").fill("   ");
      if (await envoi.isDisabled()) return null;

      await envoi.click();
      await page.waitForTimeout(1200);
      const statut = await page.locator("form [role='status']").first().innerText();

      if ((await prisma.input.count({ where: { userId } })) > 0) return "dépôt créé";

      return statut.trim() ? null : "aucun message";
    },
  },
];

async function jouerLeGeste(
  navigateurs: Navigateurs,
  geste: GesteMaladroit,
  dossier: string,
): Promise<ConstatSitue[]> {
  const userId = await ouvrirUnCompte(`geste-${geste.nom}`);
  const vue = `geste · ${geste.nom}`;

  if (geste.concepts) await deposerDesConcepts(userId, geste.concepts);
  const { contexte, page, relever } = await ouvrirUneFenetre(navigateurs, APPAREILS.petit, userId);

  try {
    await page.goto(geste.chemin);
    await attendreQueToutSoitPose(page);
    const reproche = await geste
      .faire({ page, contexte, userId })
      .catch((erreur: unknown) =>
        erreur instanceof Error ? (erreur.message.split("\n")[0] ?? "") : String(erreur),
      );

    await page.screenshot({ path: path.join(dossier, "gestes", `${geste.nom}.png`) });

    // Une coupure voulue écrit ses propres échecs réseau dans la console.
    const erreurs = relever().filter(
      ({ regle, detail }) =>
        regle === "Aucune erreur dans la page" && !/fetch|network/i.test(detail),
    );
    const manques: ConstatSitue[] = reproche
      ? [{ regle: geste.regle, gravite: "grave", ou: geste.chemin, detail: reproche, vue }]
      : [];

    return [...manques, ...erreurs.map((constat) => ({ ...constat, vue }))];
  } finally {
    await contexte.close();
  }
}

export async function jouerLesGestesMaladroits(
  navigateurs: Navigateurs,
  dossier: string,
): Promise<ConstatSitue[]> {
  const lots = await Promise.all(
    GESTES_MALADROITS.map((geste) => jouerLeGeste(navigateurs, geste, dossier)),
  );

  return lots.flat();
}
