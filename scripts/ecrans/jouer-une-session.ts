import type { Page } from "@playwright/test";

/**
 * Répond aux questions comme quelqu'un qui hésite, se trompe et renonce : chaque
 * question reçoit un geste différent, pour passer par tous les états de la carte.
 */

export const GESTES = ["juste", "faux", "seche", "maitrise"] as const;
export type Geste = (typeof GESTES)[number];

const bouton = (page: Page, nom: RegExp) =>
  page.getByRole("button", { name: nom }).filter({ visible: true }).first();

const OPTIONS = "[data-passage] li button";
const SUITE = /^(Continuer|Terminer)$/;
const NOTE = /^(J'y étais|Je l'avais)$/;

export type Moment = "question" | "reponse" | "fin";

async function present(page: Page, nom: RegExp): Promise<boolean> {
  return bouton(page, nom).isVisible();
}

/** Quelle carte est à l'écran ; `null` quand la suite de questions est finie. */
async function forme(page: Page): Promise<"choix" | "trou" | "ouverte" | null> {
  if ((await page.locator("[data-passage]").count()) === 0) return null;
  if (await present(page, /^Voir la réponse$/)) return "ouverte";
  if (await present(page, /^Vérifier$/)) return "trou";

  return (await page.locator(OPTIONS).count()) > 0 ? "choix" : null;
}

async function repondreAuTrou(page: Page, geste: Geste): Promise<void> {
  if (geste === "seche" && (await present(page, /^Je sèche$/))) {
    await bouton(page, /^Je sèche$/).click();
    await page.waitForTimeout(300);
    // Les pistes sont des boutons : la première suffit, juste ou non.
    const pistes = page.locator("[data-passage] li button, [data-passage] [role='group'] button");

    if ((await pistes.count()) > 0) await pistes.first().click();
  }

  const champ = page.locator("[data-passage] input[type='text'], [data-passage] input:not([type])");

  if ((await champ.count()) > 0 && !(await champ.first().inputValue())) {
    await champ.first().fill("une réponse au hasard");
  }
  if (await present(page, /^Vérifier$/)) await bouton(page, /^Vérifier$/).click();
}

async function repondre(page: Page, geste: Geste, carte: "choix" | "trou" | "ouverte") {
  if (carte === "choix") {
    const options = page.locator(OPTIONS);

    await options.nth(geste === "juste" ? 0 : (await options.count()) - 1).click();
  } else if (carte === "trou") {
    await repondreAuTrou(page, geste);
  } else {
    await bouton(page, /^Voir la réponse$/).click();
  }
}

/** Passe à la question suivante, par la note ou par « Continuer ». */
async function poursuivre(page: Page, geste: Geste): Promise<void> {
  if (geste === "maitrise" && (await present(page, /^Je maîtrise ça/))) {
    await bouton(page, /^Je maîtrise ça/).click();
    return;
  }

  // Le bouton attend le temps de lire : `click` patiente jusqu'à ce qu'il s'active.
  if (await present(page, SUITE)) await bouton(page, SUITE).click();
  else if (geste === "faux") await bouton(page, /^Je ne l'avais pas$/).click();
  else await bouton(page, NOTE).click();
}

const enonce = (page: Page) =>
  page.evaluate(() => document.querySelector("[data-passage]")?.textContent ?? "");

/** Rend le nombre de questions répondues ; `surLeMoment` est appelé à chaque état. */
export async function jouerLaSession(
  page: Page,
  surLeMoment: (moment: Moment, rang: number) => Promise<void>,
  { questions = 40 } = {},
): Promise<number> {
  let rang = 0;

  for (; rang < questions; rang += 1) {
    const carte = await forme(page);

    if (!carte) break;

    const geste = GESTES[rang % GESTES.length] ?? "juste";

    await surLeMoment("question", rang);
    await repondre(page, geste, carte);
    await page.waitForTimeout(500);
    await surLeMoment("reponse", rang);

    const avant = await enonce(page);

    await poursuivre(page, geste);
    await page
      .waitForFunction(
        (precedent) => document.querySelector("[data-passage]")?.textContent !== precedent,
        avant,
        { timeout: 8000 },
      )
      .catch(() => {
        throw new Error(`question ${rang + 1} (${carte}, ${geste}) : rien ne suit la réponse`);
      });
    await page.waitForTimeout(500);
  }

  await surLeMoment("fin", rang);

  return rang;
}
