import "dotenv/config";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Browser, Page } from "@playwright/test";
import { ACCENT } from "@/lib/design/couleurs-hors-css";
import {
  assurerLeDossier,
  URL_DE_L_APPLICATION,
  cheminDeSortie,
  cheminRelatif,
  SANS_CIBLE,
  VIEWPORTS,
} from "@/scripts/assets/config";
import { ajouterAuManifeste } from "@/scripts/assets/manifeste";
import { cookiesDeSession } from "@/scripts/assets/session";

/**
 * L'enregistrement vidéo, en viewport mobile, avec un indicateur de toucher
 * injecté dans la page. Playwright enregistre en webm ; ffmpeg coupe les temps
 * d'attente d'après des repères posés par le script, et exporte en MP4.
 */

const DOSSIER_WEBM = path.join(tmpdir(), "kairn-webm");

/**
 * Un halo à chaque appui, sur toutes les pages. Le script tourne avant que
 * `document.documentElement` existe : les écouteurs ne demandent que `window`,
 * et le DOM n'est touché qu'au moment de l'appui.
 */
const HALO_DES_APPUIS = `
(function () {
  var CSS = ".kairn-touch{position:fixed;z-index:2147483647;width:52px;height:52px;border-radius:50%;background:color-mix(in srgb,${ACCENT} 28%,transparent);border:2px solid color-mix(in srgb,${ACCENT} 75%,transparent);pointer-events:none;transition:opacity .45s ease-out,transform .45s ease-out;}";
  function poserLeStyle() {
    if (document.getElementById("kairn-touch-style")) return;
    var s = document.createElement("style");
    s.id = "kairn-touch-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  function halo(x, y) {
    poserLeStyle();
    var point = document.createElement("div");
    point.className = "kairn-touch";
    point.style.left = (x - 26) + "px";
    point.style.top = (y - 26) + "px";
    (document.body || document.documentElement).appendChild(point);
    requestAnimationFrame(function () { point.style.opacity = "0"; point.style.transform = "scale(1.7)"; });
    setTimeout(function () { point.remove(); }, 470);
  }
  window.addEventListener("pointerdown", function (e) { halo(e.clientX, e.clientY); }, true);
  window.addEventListener("touchstart", function (e) { var t = e.touches[0]; if (t) halo(t.clientX, t.clientY); }, true);
})();
`;

/** Une plage à retirer du montage, en millisecondes depuis le début de la vidéo. */
export type Coupure = { debutMs: number; finMs: number };

/** Déroule la scène ; `marquer` rend l'instant courant, pour bâtir les coupures. */
export type Deroule = (page: Page, marquer: (label: string) => number) => Promise<Coupure[]>;

export async function enregistrer(
  navigateur: Browser,
  options: { nom: string; connecte: boolean; deroule: Deroule },
): Promise<string> {
  mkdirSync(DOSSIER_WEBM, { recursive: true });

  const cadre = VIEWPORTS.mobile;
  const ctx = await navigateur.newContext({
    viewport: { width: cadre.width, height: cadre.height },
    deviceScaleFactor: 2,
    colorScheme: "light",
    hasTouch: true,
    isMobile: true,
    baseURL: URL_DE_L_APPLICATION,
    // Égale au viewport, sinon Playwright pose la page dans un coin sur fond
    // gris. L'agrandissement se fait ensuite dans ffmpeg.
    recordVideo: { dir: DOSSIER_WEBM, size: { width: cadre.width, height: cadre.height } },
  });

  if (options.connecte) await ctx.addCookies(await cookiesDeSession());
  await ctx.addInitScript({ content: HALO_DES_APPUIS });

  const page = await ctx.newPage();
  const depart = Date.now();
  const coupures = await options.deroule(page, () => Date.now() - depart);
  const video = page.video();

  await ctx.close();

  const videoBrute = video ? await video.path() : null;
  if (!videoBrute) throw new Error("Aucune vidéo n'a été enregistrée.");

  const sortie = cheminDeSortie({
    cible: SANS_CIBLE,
    langue: "FR",
    ecran: options.nom,
    viewport: "mobile",
    ext: "mp4",
  });
  assurerLeDossier(sortie);
  monterLaVideo(videoBrute, coupures, sortie);

  const relatif = cheminRelatif(sortie);
  ajouterAuManifeste({
    fichier: relatif,
    type: "video",
    cible: SANS_CIBLE,
    langue: "fr",
    ecran: options.nom,
    appareil: "mobile",
    largeur: 780,
    hauteur: 1688,
    format: null,
    depotSource: null,
    date: new Date().toISOString(),
  });

  return relatif;
}

/** Agrandissement propre du viewport mobile (390×844) au double, pour la sortie. */
const ECHELLE = "scale=780:1688:flags=lanczos";
const SORTIE_H264 = [
  "-r",
  "30",
  "-c:v",
  "libx264",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
];

function monterLaVideo(videoBrute: string, coupures: Coupure[], sortie: string): void {
  const parametres =
    coupures.length > 0
      ? [
          "-i",
          videoBrute,
          "-filter_complex",
          filtreDeCoupures(coupures),
          "-map",
          "[out]",
          ...SORTIE_H264,
        ]
      : ["-i", videoBrute, "-vf", ECHELLE, ...SORTIE_H264];

  const resultat = spawnSync("ffmpeg", ["-y", ...parametres, sortie], { stdio: "ignore" });

  if (resultat.status !== 0) throw new Error(`ffmpeg a échoué pour ${sortie}`);
}

/** Garde tout sauf les plages de `coupures`, recollées bout à bout, puis agrandit. */
function filtreDeCoupures(coupures: Coupure[]): string {
  const triees = [...coupures].sort((a, b) => a.debutMs - b.debutMs);
  const gardes: { a: number; b?: number }[] = [];
  let curseur = 0;

  for (const coupure of triees) {
    gardes.push({ a: curseur, b: coupure.debutMs / 1000 });
    curseur = coupure.finMs / 1000;
  }
  gardes.push({ a: curseur });

  const segments = gardes.map((garde, index) =>
    garde.b === undefined
      ? `[0:v]trim=${garde.a.toFixed(3)},setpts=PTS-STARTPTS[v${index}]`
      : `[0:v]trim=${garde.a.toFixed(3)}:${garde.b.toFixed(3)},setpts=PTS-STARTPTS[v${index}]`,
  );
  const etiquettes = gardes.map((_, index) => `[v${index}]`).join("");

  return `${segments.join(";")};${etiquettes}concat=n=${gardes.length}:v=1,${ECHELLE}[out]`;
}
