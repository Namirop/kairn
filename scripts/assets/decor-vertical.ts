import path from "node:path";
import type { Browser } from "@playwright/test";
import { CADRE_VERTICAL, URL_DE_L_APPLICATION } from "@/scripts/assets/config";
import { ECRAN_DANS_LE_CADRE } from "@/scripts/assets/montage";

/**
 * Le décor de la version verticale : la roche de l'application, sa lumière et
 * son grain, et l'ombre que l'écran y pose. Photographié dans l'application
 * plutôt que redessiné, pour suivre ses couleurs quand elles changent.
 */

/** Le rayon des coins de l'écran, en pixels du cadre. */
const RAYON = 56;

const { largeur, hauteur } = ECRAN_DANS_LE_CADRE;
const CADRE = "position:fixed;inset:0;z-index:100";
const ECRAN = `position:absolute;left:50%;top:50%;translate:-50% -50%;width:${largeur}px;height:${hauteur}px;border-radius:${RAYON}px`;
const FOND = `<div data-surface="roche" class="bg-surface-roche grain grain-clair" style="${CADRE}"><div style="${ECRAN};box-shadow:0 0 0 2px rgb(255 255 255 / 0.1),0 40px 90px -20px rgb(4 12 26 / 0.6)"></div></div>`;
const MASQUE = `<div style="position:fixed;inset:0;background:black"><div style="position:absolute;inset:0;border-radius:${RAYON}px;background:white"></div></div>`;

export async function photographierLeDecor(
  navigateur: Browser,
  dossier: string,
): Promise<{ fond: string; masque: string }> {
  const decor = { fond: path.join(dossier, "fond.png"), masque: path.join(dossier, "masque.png") };
  const page = await navigateur.newPage({ baseURL: URL_DE_L_APPLICATION, colorScheme: "light" });

  try {
    await page.goto("/connexion", { waitUntil: "networkidle" });
    for (const [fichier, contenu, width, height] of [
      [decor.fond, FOND, CADRE_VERTICAL.width, CADRE_VERTICAL.height],
      [decor.masque, MASQUE, largeur, hauteur],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate((html) => {
        document.body.innerHTML = html;
      }, contenu);
      await page.screenshot({ path: fichier });
    }
  } finally {
    await page.close();
  }

  return decor;
}
