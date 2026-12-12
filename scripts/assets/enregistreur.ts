import "dotenv/config";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Browser, Page } from "@playwright/test";
import {
  assurerLeDossier,
  cheminDeSortie,
  cheminRelatif,
  codeDeLangue,
  URL_DE_L_APPLICATION,
  VIEWPORT_VIDEO,
} from "@/scripts/assets/config";
import { ajouterAuManifeste } from "@/scripts/assets/manifeste";
import { cookiesDeSession } from "@/scripts/assets/session";
import type { Sujet } from "@/scripts/assets/sujets";
import { IMAGES_PAR_SECONDE, preparerLaPage, TempsPilote } from "@/scripts/assets/temps-pilote";

/**
 * L'enregistrement d'une vidéo verticale, image par image, à la résolution
 * physique de l'écran (1080 × 1920) : ni agrandissement, ni cadence variable.
 * Sans curseur ni halo : un appui se lit à l'enfoncement du bouton.
 */

/** Déroule la scène : navigue, agit, et filme par le temps piloté. */
export type Deroule = (page: Page, temps: TempsPilote) => Promise<void>;

const LARGEUR = VIEWPORT_VIDEO.width * VIEWPORT_VIDEO.deviceScaleFactor;
const HAUTEUR = VIEWPORT_VIDEO.height * VIEWPORT_VIDEO.deviceScaleFactor;

/** Ni barre de défilement, ni curseur de saisie, ni pastille de l'outillage de Next. */
const STYLE_DE_TOURNAGE =
  "*{caret-color:transparent !important} ::-webkit-scrollbar{display:none} nextjs-portal{display:none !important}";

export async function enregistrer(
  navigateur: Browser,
  options: { sujet: Sujet; ecran: string; deroule: Deroule },
): Promise<{ fichier: string; secondes: number }> {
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
    const fichier = cheminDeSortie({
      cible: sujet.cible,
      langue: sujet.langue,
      ecran,
      viewport: "mobile",
      ext: "mp4",
    });

    assurerLeDossier(fichier);
    monter(travail, fichier);
    ajouterAuManifeste({
      fichier: cheminRelatif(fichier),
      type: "video",
      cible: sujet.cible,
      langue: codeDeLangue(sujet.langue),
      ecran,
      appareil: "mobile",
      largeur: LARGEUR,
      hauteur: HAUTEUR,
      format: null,
      depotSource: sujet.cle,
      date: new Date().toISOString(),
    });

    return { fichier: cheminRelatif(fichier), secondes: images / IMAGES_PAR_SECONDE };
  } finally {
    await ctx.close();
    rmSync(travail, { recursive: true, force: true });
  }
}

function monter(dossierDesImages: string, sortie: string): void {
  const cadence = String(IMAGES_PAR_SECONDE);
  const entree = ["-framerate", cadence, "-i", path.join(dossierDesImages, "%05d.jpg")];
  // Le JPEG est en plage complète : sans conversion, les teintes virent au montage.
  const couleur = ["-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p"];
  const marques = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"];
  const codec = ["-c:v", "libx264", "-preset", "slow", "-crf", "15", "-movflags", "+faststart"];
  const resultat = spawnSync(
    "ffmpeg",
    ["-y", "-v", "error", ...entree, ...couleur, ...marques, ...codec, sortie],
    { stdio: "inherit" },
  );

  if (resultat.status !== 0) throw new Error(`ffmpeg a échoué pour ${sortie}`);
}
