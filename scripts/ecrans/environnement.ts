import { existsSync, readFileSync } from "node:fs";
import { parse } from "dotenv";
import { poserLEnvironnement } from "@/scripts/simulation/environnement";

/** L'environnement du serveur visité : base locale, modèle simulé, aucune clé. */

export const PORT_DES_ECRANS = 3187;
export const ADRESSE_DES_ECRANS = `http://localhost:${PORT_DES_ECRANS}`;
export const EMAIL_D_ADMINISTRATION = "admin@ecrans.test";

/** Ceux que `next start` lit de lui-même. */
const FICHIERS_LUS_PAR_NEXT = [
  ".env",
  ".env.local",
  ".env.production",
  ".env.production.local",
] as const;

/**
 * Next relit le `.env` et y reprend toute variable absente : la retirer ne suffit
 * pas, il faut la poser vide. Sans quoi le serveur retrouverait la clé d'envoi des
 * e-mails et celle du modèle.
 */
export function poserLEnvironnementDesEcrans(urlDeLaBase: string): void {
  poserLEnvironnement(urlDeLaBase);

  for (const fichier of FICHIERS_LUS_PAR_NEXT) {
    if (!existsSync(fichier)) continue;

    for (const cle of Object.keys(parse(readFileSync(fichier)))) process.env[cle] ??= "";
  }

  Object.assign(process.env, {
    BETTER_AUTH_URL: ADRESSE_DES_ECRANS,
    ADMIN_EMAILS: EMAIL_D_ADMINISTRATION,
  });
}
