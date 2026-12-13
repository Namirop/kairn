import "dotenv/config";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Browser, Page } from "@playwright/test";
import {
  assurerLeDossier,
  cheminDeSortie,
  CADRE_VERTICAL,
  cheminRelatif,
  codeDeLangue,
  URL_DE_L_APPLICATION,
  VIEWPORT_VIDEO,
} from "@/scripts/assets/config";
import { photographierLeDecor } from "@/scripts/assets/decor-vertical";
import { ajouterAuManifeste } from "@/scripts/assets/manifeste";
import { DIMENSIONS_DE_L_ECRAN, monterLaVerticale, monterLEcran } from "@/scripts/assets/montage";
import { cookiesDeSession } from "@/scripts/assets/session";
import type { Sujet } from "@/scripts/assets/sujets";
import { IMAGES_PAR_SECONDE, preparerLaPage, TempsPilote } from "@/scripts/assets/temps-pilote";

/**
 * L'enregistrement d'un écran de téléphone, image par image, à sa résolution
 * physique : ni agrandissement, ni cadence variable. Sans curseur ni halo : un
 * appui se lit à l'enfoncement du bouton. Les mêmes images donnent deux
 * fichiers, l'écran seul et sa version verticale à publier.
 */

/** Déroule la scène : navigue, agit, et filme par le temps piloté. */
export type Deroule = (page: Page, temps: TempsPilote) => Promise<void>;

/** Ni barre de défilement, ni curseur de saisie, ni pastille de l'outillage de Next. */
const STYLE_DE_TOURNAGE =
  "*{caret-color:transparent !important} ::-webkit-scrollbar{display:none} nextjs-portal{display:none !important}";

export async function enregistrer(
  navigateur: Browser,
  options: { sujet: Sujet; ecran: string; deroule: Deroule },
): Promise<{ fichiers: string[]; secondes: number }> {
  const travail = mkdtempSync(path.join(tmpdir(), "kairn-video-"));
  const ctx = await navigateur.newContext({
    viewport: { width: VIEWPORT_VIDEO.width, height: VIEWPORT_VIDEO.height },
    deviceScaleFactor: VIEWPORT_VIDEO.deviceScaleFactor,
    colorScheme: "light",
    hasTouch: true,
    isMobile: true,
    baseURL: URL_DE_L_APPLICATION,
  });

  try {
    await ctx.addCookies(await cookiesDeSession());

    const page = await ctx.newPage();
    let images = 0;
    const temps = new TempsPilote(page, async () => {
      const nom = `${String(images).padStart(5, "0")}.jpg`;

      images += 1;
      await page.screenshot({
        path: path.join(travail, nom),
        type: "jpeg",
        quality: 96,
        animations: "allow",
        caret: "initial",
        style: STYLE_DE_TOURNAGE,
      });
    });

    await preparerLaPage(page);
    await options.deroule(page, temps);

    const { sujet, ecran } = options;
    const decor = await photographierLeDecor(navigateur, travail);
    const fichiers = [
      produire(sujet, ecran, DIMENSIONS_DE_L_ECRAN, (sortie) => monterLEcran(travail, sortie)),
      produire(
        sujet,
        `${ecran}-vertical`,
        { largeur: CADRE_VERTICAL.width, hauteur: CADRE_VERTICAL.height },
        (sortie) => monterLaVerticale(travail, decor, sortie),
      ),
    ];

    return { fichiers, secondes: images / IMAGES_PAR_SECONDE };
  } finally {
    await ctx.close();
    rmSync(travail, { recursive: true, force: true });
  }
}

/** Monte un fichier à sa place dans la banque, et l'inscrit au manifeste. */
function produire(
  sujet: Sujet,
  ecran: string,
  dimensions: { largeur: number; hauteur: number },
  monter: (sortie: string) => void,
): string {
  const { cible, langue } = sujet;
  const sortie = cheminDeSortie({ cible, langue, ecran, viewport: "mobile", ext: "mp4" });
  const fichier = cheminRelatif(sortie);

  assurerLeDossier(sortie);
  monter(sortie);
  ajouterAuManifeste({
    fichier,
    type: "video",
    cible,
    langue: codeDeLangue(langue),
    ecran,
    appareil: "mobile",
    ...dimensions,
    format: null,
    depotSource: sujet.cle,
    date: new Date().toISOString(),
  });

  return fichier;
}
