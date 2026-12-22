import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import {
  attendreQueToutSoitPose,
  ouvrirUneFenetre,
  type Fenetre,
  type Navigateurs,
} from "./appareils";
import type { Constat, ConstatSitue } from "./constat";
import { controlerLaPage, mesurerCeQuiDepasse } from "./injection";
import type { Visite } from "./visites";

/** Ouvre chaque page, la contrôle, et la photographie de haut en bas. */

/** Au-delà, l'image devient illisible et n'apprend rien de plus. */
const HAUTEUR_MAXIMALE = 6000;
const FENETRES_ENSEMBLE = 9;

/**
 * La fenêtre s'allonge jusqu'à tout montrer : au bureau, c'est la feuille qui
 * défile et non la page, et une capture « pleine page » n'en verrait que le haut.
 */
export async function photographier(page: Page, fichier: string): Promise<void> {
  const taille = page.viewportSize();

  if (!taille) return;

  const cache = await mesurerCeQuiDepasse(page);

  mkdirSync(path.dirname(fichier), { recursive: true });
  await page.setViewportSize({
    width: taille.width,
    height: Math.min(taille.height + cache, HAUTEUR_MAXIMALE),
  });
  await page.waitForTimeout(250);
  await page.screenshot({ path: fichier, animations: "disabled" });
  await page.setViewportSize(taille);
}

/**
 * La page d'accueil règle ses panneaux sur la hauteur de la fenêtre : l'allonger
 * les étirerait. On la descend d'abord, pour que ses apparitions aient eu lieu.
 */
async function photographierEnDescendant(page: Page, fichier: string): Promise<void> {
  const pas = page.viewportSize()?.height ?? 800;
  const total = await page.evaluate(() => document.documentElement.scrollHeight);

  for (let y = 0; y < total; y += pas) {
    await page.evaluate((haut) => scrollTo({ top: haut, behavior: "instant" }), y);
    await page.waitForTimeout(250);
    await page.screenshot({
      path: fichier.replace(".png", `-${String(y / pas).padStart(2, "0")}.png`),
    });
  }
}

/** Une page censée manquer répond 404 : ce n'est pas un défaut. */
function attendu(constat: Constat, visite: Visite): boolean {
  return visite.absente && constat.detail.startsWith("404");
}

async function regarder(
  fenetre: Fenetre,
  visite: Visite,
  dossier: string,
): Promise<ConstatSitue[]> {
  const { page } = fenetre;
  const vue = `${visite.nom} · ${visite.appareil.cle} · ${visite.langue}`;

  fenetre.relever();

  try {
    await page.goto(visite.chemin, { waitUntil: "load", timeout: 20_000 });
    await attendreQueToutSoitPose(page);
    const constats = await controlerLaPage(page, visite.appareil.tactile);

    const fichier = path.join(dossier, visite.appareil.cle, `${visite.nom}-${visite.langue}.png`);

    mkdirSync(path.dirname(fichier), { recursive: true });
    await (visite.compte === null && visite.nom.endsWith("_accueil")
      ? photographierEnDescendant(page, fichier)
      : photographier(page, fichier));

    return [...constats, ...fenetre.relever()]
      .filter((constat) => !attendu(constat, visite))
      .map((constat) => ({ ...constat, vue }));
  } catch (erreur) {
    const detail = erreur instanceof Error ? erreur.message.split("\n")[0] : String(erreur);

    return [
      { regle: "Toute page s'ouvre", gravite: "grave", ou: "page", detail: detail ?? "", vue },
    ];
  }
}

/** Une fenêtre par appareil et par compte, plusieurs de front. */
export async function regarderToutesLesPages(
  navigateurs: Navigateurs,
  visites: readonly Visite[],
  dossier: string,
): Promise<ConstatSitue[]> {
  const lots = [
    ...Map.groupBy(visites, ({ appareil, compte }) => `${appareil.cle}/${compte}`).values(),
  ];
  const constats: ConstatSitue[] = [];

  const servir = async () => {
    for (let lot = lots.shift(); lot; lot = lots.shift()) {
      const premiere = lot[0];

      if (!premiere) continue;

      const fenetre = await ouvrirUneFenetre(navigateurs, premiere.appareil, premiere.compte);

      for (const visite of lot) constats.push(...(await regarder(fenetre, visite, dossier)));

      await fenetre.contexte.close();
    }
  };

  await Promise.all(Array.from({ length: FENETRES_ENSEMBLE }, servir));

  return constats;
}
