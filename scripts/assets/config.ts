import "dotenv/config";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Langue } from "@/lib/db/types";

/** La configuration de la banque d'assets. */

/**
 * Racine des fichiers produits, hors du dépôt : ils se régénèrent et n'ont rien
 * à faire dans l'historique. Par défaut, la banque du dépôt de contenu voisin.
 */
export const DOSSIER_DE_SORTIE = process.env.ASSETS_OUT_DIR
  ? path.resolve(process.env.ASSETS_OUT_DIR)
  : path.resolve(process.cwd(), "..", "studio-contenu", "donnees", "assets", "kairn");

/** L'application visée par Playwright. */
export const URL_DE_L_APPLICATION = process.env.ASSETS_BASE_URL ?? "http://localhost:3000";

export type Viewport = "mobile" | "bureau";

export type ReglageDeViewport = { width: number; height: number; deviceScaleFactor: number };

/**
 * Les deux formats de capture, en thème clair : l'application n'en a pas
 * d'autre. Mobile : 1170 × 2532, pour un cadre de téléphone. Bureau : 2880 × 1800.
 */
export const VIEWPORTS = {
  mobile: { width: 390, height: 844, deviceScaleFactor: 3 },
  bureau: { width: 1440, height: 900, deviceScaleFactor: 2 },
} as const satisfies Record<Viewport, ReglageDeViewport>;

/** La question cadrée : un petit téléphone, pour que ses textes s'agrandissent davantage sur une slide. */
export const VIEWPORT_CADRE = { width: 375, height: 812, deviceScaleFactor: 3 } as const;

/** Les vidéos : un short vertical 9/16, 1080 × 1920. */
export const VIEWPORT_VIDEO = { width: 360, height: 640, deviceScaleFactor: 3 } as const;

/** Ce que montre un fichier qui ne dépend d'aucun dépôt (la landing). */
export const SANS_CIBLE = "commun";

/** Le code de langue des noms de fichiers. */
export function codeDeLangue(langue: Langue): "fr" | "en" {
  return langue === "EN" ? "en" : "fr";
}

/**
 * Le chemin d'un fichier produit, à plat :
 * `<out>/<cible>-<langue>-<ecran>-<appareil>.<ext>`, par exemple
 * `langues-fr-question-qcm-mobile.png`.
 */
export function cheminDeSortie(options: {
  cible: string;
  langue: Langue;
  ecran: string;
  viewport: Viewport;
  ext: "png" | "mp4";
}): string {
  const nom = `${options.cible}-${codeDeLangue(options.langue)}-${options.ecran}-${options.viewport}.${options.ext}`;

  return path.join(DOSSIER_DE_SORTIE, nom);
}

/** Le chemin d'un fichier relatif à la racine de sortie, en séparateurs POSIX. */
export function cheminRelatif(fichierAbsolu: string): string {
  return path.relative(DOSSIER_DE_SORTIE, fichierAbsolu).split(path.sep).join("/");
}

/** Crée le dossier parent d'un fichier s'il manque. */
export function assurerLeDossier(fichier: string): void {
  mkdirSync(path.dirname(fichier), { recursive: true });
}
