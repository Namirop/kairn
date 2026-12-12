import "dotenv/config";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { DOSSIER_DE_SORTIE, assurerLeDossier } from "@/scripts/assets/config";

/**
 * Le manifeste de la banque : il décrit chaque fichier produit pour qu'on
 * l'interroge sans deviner d'après les noms. Les PNG et MP4 se régénèrent ;
 * le manifeste suit ce qui est réellement sur le disque.
 */

const entree = z.object({
  /** Chemin relatif à la racine de sortie, en séparateurs POSIX. */
  fichier: z.string().min(1),
  type: z.enum(["capture", "video"]),
  /** La cible de contenu du dépôt montré, ou `commun` pour un écran sans dépôt. */
  cible: z.string().min(1),
  langue: z.enum(["fr", "en"]),
  /** L'écran, au sens du nom de fichier : `depot`, `question-qcm-faux`, `landing`… */
  ecran: z.string().min(1),
  appareil: z.enum(["mobile", "bureau"]),
  /** Dimensions du fichier, en pixels. */
  largeur: z.number().int().positive(),
  hauteur: z.number().int().positive(),
  /** Le format de question illustré, quand l'écran en montre un. */
  format: z.string().nullable(),
  /** La clé du dépôt source dans le figé d'assets, quand il y en a un. */
  depotSource: z.string().nullable(),
  /** Instant de génération, en ISO 8601. */
  date: z.string().min(1),
});

export type EntreeDeManifeste = z.infer<typeof entree>;

const manifeste = z.object({ genereLe: z.string(), entrees: z.array(entree) });

const CHEMIN = path.join(DOSSIER_DE_SORTIE, "manifest.json");

export function lireManifeste(): EntreeDeManifeste[] {
  if (!existsSync(CHEMIN)) return [];

  const brut: unknown = JSON.parse(readFileSync(CHEMIN, "utf8"));
  const lu = manifeste.safeParse(brut);

  return lu.success ? lu.data.entrees : [];
}

export function ecrireManifeste(entrees: EntreeDeManifeste[]): void {
  assurerLeDossier(CHEMIN);

  const trie = [...entrees].sort((a, b) => a.fichier.localeCompare(b.fichier));
  const contenu = { genereLe: new Date().toISOString(), entrees: trie };

  writeFileSync(CHEMIN, `${JSON.stringify(contenu, null, 2)}\n`);
}

/**
 * Ajoute une entrée, ou remplace celle du même fichier, puis réécrit le
 * manifeste. La clé est le chemin : rejouer une capture ne crée pas de doublon.
 */
export function ajouterAuManifeste(nouvelle: z.input<typeof entree>): void {
  const entrees = lireManifeste().filter((e) => e.fichier !== nouvelle.fichier);

  entrees.push(entree.parse(nouvelle));
  ecrireManifeste(entrees);
}
