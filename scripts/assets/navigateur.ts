import "dotenv/config";
import { readFileSync } from "node:fs";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { Langue } from "@/lib/db/types";
import {
  assurerLeDossier,
  URL_DE_L_APPLICATION,
  cheminDeSortie,
  cheminRelatif,
  codeDeLangue,
  VIEWPORTS,
  type ReglageDeViewport,
  type Viewport,
} from "@/scripts/assets/config";
import { ajouterAuManifeste } from "@/scripts/assets/manifeste";
import { cookiesDeSession } from "@/scripts/assets/session";

/** Le pilotage du navigateur pour les captures. */

/**
 * Le Chromium de Playwright, ou un navigateur installé nommé par
 * `ASSETS_NAVIGATEUR` (`chrome`, `msedge`) quand celui de Playwright manque.
 */
export async function ouvrirLeNavigateur(): Promise<Browser> {
  const canal = process.env.ASSETS_NAVIGATEUR;

  return chromium.launch(canal ? { channel: canal } : {});
}

/** Un contexte réglé pour un viewport, connecté au compte de démo ou non. */
export async function contexte(
  navigateur: Browser,
  viewport: Viewport,
  connecte: boolean,
  reglage: ReglageDeViewport = VIEWPORTS[viewport],
): Promise<BrowserContext> {
  const ctx = await navigateur.newContext({
    viewport: { width: reglage.width, height: reglage.height },
    deviceScaleFactor: reglage.deviceScaleFactor,
    colorScheme: "light",
    hasTouch: viewport === "mobile",
    isMobile: viewport === "mobile",
    baseURL: URL_DE_L_APPLICATION,
  });

  if (connecte) await ctx.addCookies(await cookiesDeSession());

  return ctx;
}

/** Sans cette attente, une capture prendrait la police de repli de `display: swap`. */
export async function attendrePolices(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/**
 * Une interface au repos : polices chargées, animations finies (les boucles
 * infinies sont ignorées), sans le curseur de saisie ni la pastille de
 * l'outillage de dev de Next, qui reste affichée quand une alerte court.
 */
export async function attendreLeRepos(page: Page): Promise<void> {
  await attendrePolices(page);
  await page.addStyleTag({
    content: "*{caret-color:transparent !important} nextjs-portal{display:none !important}",
  });
  await page.evaluate(async () => {
    const finies = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
      .map((animation) => animation.finished.catch(() => undefined));
    await Promise.race([Promise.all(finies), new Promise((ok) => setTimeout(ok, 4000))]);
  });
  // Une image de plus : le dernier état peint avant la capture.
  await page.waitForTimeout(250);
}

export type OptionsDeTir = {
  /** La cible de contenu du dépôt montré, ou `SANS_CIBLE`. */
  cible: string;
  langue: Langue;
  ecran: string;
  viewport: Viewport;
  format?: string;
  depotSource?: string;
  /** Un sélecteur CSS pour ne tirer qu'un élément (recadrage serré). */
  selecteur?: string;
  /** Une zone de la fenêtre, en pixels CSS. */
  zone?: { x: number; y: number; width: number; height: number };
};

/** Largeur et hauteur d'un PNG, lues dans son en-tête IHDR. */
function dimensionsDuPng(fichier: string): { largeur: number; hauteur: number } {
  const entete = readFileSync(fichier).subarray(16, 24);

  return { largeur: entete.readUInt32BE(0), hauteur: entete.readUInt32BE(4) };
}

/** Tire une capture de la fenêtre, l'écrit sur disque, et pose son entrée au manifeste. */
export async function tirer(page: Page, options: OptionsDeTir): Promise<string> {
  await attendreLeRepos(page);

  const fichier = cheminDeSortie({ ...options, ext: "png" });
  assurerLeDossier(fichier);

  if (options.selecteur) {
    await page.locator(options.selecteur).first().screenshot({ path: fichier });
  } else {
    await page.screenshot({ path: fichier, ...(options.zone ? { clip: options.zone } : {}) });
  }

  ajouterAuManifeste({
    fichier: cheminRelatif(fichier),
    type: "capture",
    cible: options.cible,
    langue: codeDeLangue(options.langue),
    ecran: options.ecran,
    appareil: options.viewport,
    ...dimensionsDuPng(fichier),
    format: options.format ?? null,
    depotSource: options.depotSource ?? null,
    date: new Date().toISOString(),
  });

  return cheminRelatif(fichier);
}

/** Va à un chemin de l'application et attend que le réseau se calme. */
export async function aller(page: Page, chemin: string): Promise<void> {
  await page.goto(chemin, { waitUntil: "networkidle" });
}
