import { chromium, webkit, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { cookiesDeSession } from "@/scripts/assets/session";
import type { Constat } from "./constat";
import { ADRESSE_DES_ECRANS } from "./environnement";
import { preparerLesControles } from "./injection";

/** Les écrans sur lesquels on regarde, et de quoi y ouvrir une page connectée. */

export type Appareil = {
  cle: string;
  moteur: "chromium" | "webkit";
  largeur: number;
  hauteur: number;
  tactile: boolean;
};

/** WebKit est le moteur de Safari : le plus proche d'un iPhone, sans son rebond. */
export const APPAREILS = {
  petit: { cle: "petit", moteur: "chromium", largeur: 360, hauteur: 640, tactile: true },
  iphone: { cle: "iphone", moteur: "webkit", largeur: 390, hauteur: 844, tactile: true },
  tablette: { cle: "tablette", moteur: "chromium", largeur: 768, hauteur: 1024, tactile: true },
  bureau: { cle: "bureau", moteur: "chromium", largeur: 1440, hauteur: 900, tactile: false },
} as const satisfies Record<string, Appareil>;

export type Navigateurs = Record<Appareil["moteur"], Browser>;

export async function ouvrirLesNavigateurs(): Promise<Navigateurs> {
  const [ouvertChromium, ouvertWebkit] = await Promise.all([chromium.launch(), webkit.launch()]);

  return { chromium: ouvertChromium, webkit: ouvertWebkit };
}

export type Fenetre = {
  contexte: BrowserContext;
  page: Page;
  /** Les erreurs du navigateur depuis le dernier relevé, qui les vide. */
  relever: () => Constat[];
};

/** Les échecs voulus par un geste (hors ligne, 404 demandée) se filtrent chez lui. */
function ecouter(page: Page): Fenetre["relever"] {
  let constats: Constat[] = [];
  const noter = (regle: string, detail: string) =>
    constats.push({ regle, gravite: "grave", ou: "navigateur", detail: detail.slice(0, 220) });

  page.on("pageerror", ({ message }) => {
    // WebKit nomme ainsi un préchargement de Next coupé par le changement de page.
    if (/_rsc=.*access control checks/.test(message)) return;

    noter("Aucune erreur dans la page", message);
  });
  page.on("console", (message) => {
    // Chaque réponse en échec écrit aussi une ligne ici : `response` la dit mieux.
    const texte = message.text();
    const deLHebergeur = texte.includes("/_vercel/");

    if (message.type() === "error" && !deLHebergeur && !/^Failed to load resource/.test(texte)) {
      noter("Aucune erreur dans la console", texte);
    }
  });
  page.on("response", (reponse) => {
    const { pathname } = new URL(reponse.url());

    // La mesure d'audience n'est servie que chez l'hébergeur.
    if (reponse.status() >= 400 && !pathname.startsWith("/_vercel/")) {
      noter("Aucune requête en échec", `${reponse.status()} ${pathname}`);
    }
  });

  return () => {
    const releves = constats;

    constats = [];
    return releves;
  };
}

export async function ouvrirUneFenetre(
  navigateurs: Navigateurs,
  appareil: Appareil,
  userId: string | null,
): Promise<Fenetre> {
  const contexte = await navigateurs[appareil.moteur].newContext({
    baseURL: ADRESSE_DES_ECRANS,
    viewport: { width: appareil.largeur, height: appareil.hauteur },
    hasTouch: appareil.tactile,
    isMobile: appareil.tactile,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    colorScheme: "light",
    // Son cache servirait un écran d'avant à la visite suivante.
    serviceWorkers: "block",
  });

  contexte.setDefaultTimeout(10_000);
  await preparerLesControles(contexte);
  if (userId) await contexte.addCookies(await cookiesDeSession(userId));

  const page = await contexte.newPage();

  return { contexte, page, relever: ecouter(page) };
}

/** Réseau calme, polices posées, animations finies ; les boucles infinies ne retiennent pas. */
export async function attendreQueToutSoitPose(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => undefined);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finies = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
      .map((animation) => animation.finished.catch(() => undefined));

    await Promise.race([Promise.all(finies), new Promise((suite) => setTimeout(suite, 2500))]);
  });
  await page.waitForTimeout(150);
}
