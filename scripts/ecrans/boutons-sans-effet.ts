import type { Page } from "@playwright/test";
import { ROUTES } from "@/lib/auth/routes";
import {
  APPAREILS,
  attendreQueToutSoitPose,
  ouvrirUneFenetre,
  type Navigateurs,
} from "./appareils";
import { deposerDesConcepts, ouvrirUnCompte } from "./comptes";
import type { ConstatSitue } from "./constat";
import { conceptsOrdinaires } from "./contenus";

/** Appuie sur chaque bouton de chaque page : il doit se passer quelque chose à l'écran. */

const PAGES = [
  ROUTES.aujourdhui,
  ROUTES.reviser,
  ROUTES.entrainement,
  ROUTES.depots,
  ROUTES.depotNouveau,
  ROUTES.reglages,
  ROUTES.commentCaMarche,
  ROUTES.signalements,
] as const;
const PAGES_SANS_COMPTE = [ROUTES.accueil, ROUTES.tarifs, ROUTES.connexion, ROUTES.inscription];

const DELAI_DE_REACTION_MS = 1200;

/** Un choix déjà retenu, une pièce jointe (fenêtre du système) : rien à voir, c'est normal. */
const SANS_EFFET_VISIBLE =
  "[aria-pressed='true'], [aria-checked='true'], [aria-selected='true'], [aria-current], [data-state='on']";

async function reagit(page: Page, rang: number): Promise<{ nom: string; reagi: boolean } | null> {
  const bouton = page.locator("button:visible:enabled").nth(rang);

  if ((await bouton.count()) === 0) return null;

  const nom = ((await bouton.getAttribute("aria-label")) ?? (await bouton.innerText())).trim();

  if (await bouton.evaluate((element, choisi) => element.matches(choisi), SANS_EFFET_VISIBLE)) {
    return { nom, reagi: true };
  }

  const fenetreDuSysteme = page.waitForEvent("filechooser", { timeout: DELAI_DE_REACTION_MS }).then(
    () => true,
    () => false,
  );
  const depart = page.url();

  await page.evaluate(() => {
    document.documentElement.removeAttribute("data-a-bouge");
    new MutationObserver((_, veilleur) => {
      veilleur.disconnect();
      document.documentElement.setAttribute("data-a-bouge", "");
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      // Le survol et le focus changent ceux-là sans que rien ne se passe.
      attributeFilter: [
        "aria-expanded",
        "aria-pressed",
        "aria-checked",
        "open",
        "hidden",
        "disabled",
        "value",
      ],
    });
  });
  const defilement = await page.evaluate(() => scrollY);

  await bouton.click();
  const parLeSysteme = await fenetreDuSysteme;
  const reagi = await page
    .evaluate(
      (avant) =>
        document.documentElement.hasAttribute("data-a-bouge") || Math.abs(scrollY - avant) > 2,
      defilement,
    )
    // La page a changé pendant la lecture : c'est un effet.
    .catch(() => true);

  return { nom, reagi: reagi || parLeSysteme || page.url() !== depart };
}

async function essayerLaPage(
  navigateurs: Navigateurs,
  chemin: string,
  connecte: boolean,
): Promise<ConstatSitue[]> {
  // Un compte par page : un bouton peut vider la liste que la suivante visite.
  const userId = connecte ? await ouvrirUnCompte(`boutons${chemin.replaceAll("/", "-")}`) : null;

  if (userId) await deposerDesConcepts(userId, conceptsOrdinaires(6));

  const { contexte, page } = await ouvrirUneFenetre(navigateurs, APPAREILS.petit, userId);
  const vue = `boutons · ${chemin}`;
  const constats: ConstatSitue[] = [];
  const signaler = (ou: string, detail: string) =>
    constats.push({ regle: "Tout bouton a un effet", gravite: "moyenne", ou, detail, vue });

  try {
    for (let rang = 0; rang < 30; rang += 1) {
      await page.goto(chemin);
      await attendreQueToutSoitPose(page);
      const essai = await reagit(page, rang).catch((erreur: unknown) => ({
        nom: `bouton ${rang + 1}`,
        reagi: false,
        panne: erreur instanceof Error ? erreur.message.split("\n")[0] : String(erreur),
      }));

      if (!essai) break;
      if (!essai.reagi) signaler(essai.nom, "panne" in essai ? `${essai.panne}` : "rien ne bouge");
    }
  } finally {
    await contexte.close();
  }

  return constats;
}

export async function essayerTousLesBoutons(navigateurs: Navigateurs): Promise<ConstatSitue[]> {
  const lots = await Promise.all([
    ...PAGES.map((chemin) => essayerLaPage(navigateurs, chemin, true)),
    ...PAGES_SANS_COMPTE.map((chemin) => essayerLaPage(navigateurs, chemin, false)),
  ]);

  return lots.flat();
}
