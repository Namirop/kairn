import { spawnSync } from "node:child_process";
import path from "node:path";
import { CADRE_VERTICAL, VIEWPORT_VIDEO } from "@/scripts/assets/config";
import { IMAGES_PAR_SECONDE } from "@/scripts/assets/temps-pilote";

/** Le montage ffmpeg : des images numérotées aux deux fichiers d'un parcours. */

type Dimensions = { largeur: number; hauteur: number };

const pair = (mesure: number): number => Math.floor(mesure / 2) * 2;

/** L'écran à sa résolution physique, ramené à des dimensions paires sans l'étirer. */
export const DIMENSIONS_DE_L_ECRAN: Dimensions = {
  largeur: pair(VIEWPORT_VIDEO.width * VIEWPORT_VIDEO.deviceScaleFactor),
  hauteur: pair(VIEWPORT_VIDEO.height * VIEWPORT_VIDEO.deviceScaleFactor),
};

/** Le même écran, entier, dans le cadre 9/16. */
export const ECRAN_DANS_LE_CADRE: Dimensions = {
  largeur: pair(
    (CADRE_VERTICAL.hauteurDeLEcran * DIMENSIONS_DE_L_ECRAN.largeur) /
      DIMENSIONS_DE_L_ECRAN.hauteur,
  ),
  hauteur: CADRE_VERTICAL.hauteurDeLEcran,
};

// Le JPEG est en plage complète : sans conversion, les teintes virent au montage.
const VERS_LA_VIDEO = "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p";
const ROGNER = `crop=${DIMENSIONS_DE_L_ECRAN.largeur}:${DIMENSIONS_DE_L_ECRAN.hauteur}:0:0`;

function encoder(arguments_: string[], sortie: string): void {
  const marques = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"];
  const codec = ["-c:v", "libx264", "-preset", "slow", "-crf", "15", "-movflags", "+faststart"];
  const resultat = spawnSync(
    "ffmpeg",
    ["-y", "-v", "error", ...arguments_, ...marques, ...codec, sortie],
    { stdio: "inherit" },
  );

  if (resultat.status !== 0) throw new Error(`ffmpeg a échoué pour ${sortie}`);
}

function images(dossier: string): string[] {
  return ["-framerate", String(IMAGES_PAR_SECONDE), "-i", path.join(dossier, "%05d.jpg")];
}

/** L'enregistrement d'écran, tel que le téléphone le montre. */
export function monterLEcran(dossierDesImages: string, sortie: string): void {
  encoder([...images(dossierDesImages), "-vf", `${ROGNER},${VERS_LA_VIDEO}`], sortie);
}

/** L'écran entier posé sur le fond ; le masque arrondit ses coins. */
export function monterLaVerticale(
  dossierDesImages: string,
  decor: { fond: string; masque: string },
  sortie: string,
): void {
  const { largeur, hauteur } = ECRAN_DANS_LE_CADRE;
  const filtre = [
    `[0:v]${ROGNER},scale=${largeur}:${hauteur}:flags=lanczos,format=gbrp[ecran]`,
    `[2:v]format=gray[masque]`,
    `[ecran][masque]alphamerge[pose]`,
    `[1:v]format=gbrp[fond]`,
    `[fond][pose]overlay=(W-w)/2:(H-h)/2:format=gbrp:shortest=1,${VERS_LA_VIDEO}[video]`,
  ].join(";");
  // Le fond se répète jusqu'à la fin de l'écran ; le masque, une image seule, vaut pour toutes.
  const fond = ["-loop", "1", "-framerate", String(IMAGES_PAR_SECONDE), "-i", decor.fond];

  encoder(
    [
      ...images(dossierDesImages),
      ...fond,
      "-i",
      decor.masque,
      "-filter_complex",
      filtre,
      "-map",
      "[video]",
    ],
    sortie,
  );
}
