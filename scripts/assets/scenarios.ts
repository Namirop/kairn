import "dotenv/config";
import { spawnSync } from "node:child_process";
import type { Page } from "@playwright/test";
import { aller } from "@/scripts/assets/navigateur";

/**
 * Les gestes de capture qui demandent plus qu'une navigation : remplir un
 * dépôt, ressemer le compte de démo.
 */

/** Ouvre le dépôt et colle un texte, sans envoyer : c'est l'écran d'avant. */
export async function remplirLeDepot(page: Page, texte: string): Promise<void> {
  await aller(page, "/depots/nouveau");

  const champ = page.locator('textarea[name="texte"]');

  await champ.fill(texte);
  await champ.blur();
  // Le champ grandit avec son contenu : on revient en haut, titre et texte en vue.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

/**
 * Rejoue le seed dans un processus séparé, sur les seuls sujets nommés (tout le
 * figé sinon), pour repartir d'un compte plein. `neuf` : le dépôt vient d'être
 * découpé, rien n'est encore révisé.
 */
export function resemerLeCompte(sujets?: string[], neuf = false): void {
  const filtre =
    sujets && sujets.length > 0 ? ` -- --sujets ${sujets.join(",")}${neuf ? " --neuf" : ""}` : "";
  const resultat = spawnSync(`npm run assets:seed${filtre}`, { shell: true, stdio: "ignore" });

  if (resultat.status !== 0) throw new Error(`Le seed a échoué${filtre}.`);
}
