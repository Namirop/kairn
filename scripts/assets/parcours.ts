import { expect, type Locator, type Page } from "@playwright/test";
import { DELAI_DE_LECTURE_MS } from "@/components/revision/use-delai-de-lecture";
import { question as messagesEn } from "@/lib/i18n/messages/en/revision/question";
import { question as messagesFr } from "@/lib/i18n/messages/fr/revision/question";
import type { Deroule } from "@/scripts/assets/enregistreur";
import { composerLaSession } from "@/scripts/assets/session-de-video";
import type { Sujet } from "@/scripts/assets/sujets";
import type { TempsPilote } from "@/scripts/assets/temps-pilote";

/**
 * Le parcours clé, en quatre plans et moins de vingt secondes : on colle son
 * texte et on le dépose ; les concepts qui en sortent ; un vrai ou faux raté et sa
 * correction ; un texte à trou réussi.
 *
 * L'attente du découpage est coupée entre les deux premiers plans. Les concepts
 * et les questions sont ceux que le pipeline a tirés de ce texte (le figé) :
 * le dépôt filmé ne part donc pas au serveur, qui le ferait payer une autre fois.
 */

/** Plus bas que toute page : le défilement s'arrête à la fin. */
const BAS_DE_PAGE = 100_000;

/**
 * Enfonce un bouton, le temps que l'appui se voie, puis le relâche. Refuse de
 * toucher autre chose : une barre collée au bas de l'écran peut le recouvrir.
 */
async function appuyer(page: Page, temps: TempsPilote, bouton: Locator): Promise<void> {
  const centre = await bouton.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;

    return { x, y, atteint: element.contains(document.elementFromPoint(x, y)) };
  });

  if (!centre.atteint) throw new Error("Le bouton à toucher est caché par un autre élément.");

  await page.mouse.move(centre.x, centre.y);
  await page.mouse.down();
  await temps.filmer(130);
  await page.mouse.up();
}

/** Ouvre une page hors champ, la laisse finir ses entrées, puis rend la main à l'objectif. */
async function ouvrir(page: Page, temps: TempsPilote, chemin: string): Promise<void> {
  await temps.relacher();
  await page.goto(chemin, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await temps.figer();
  await temps.passer(900);
}

async function filmerLeDepot(page: Page, temps: TempsPilote, sujet: Sujet): Promise<void> {
  // L'envoi reste en l'air : le bouton dit « dépôt en cours », rien n'est écrit ni payé.
  await page.route("**/depots/nouveau", async (route) => {
    if (route.request().method() !== "POST") await route.continue();
  });
  await ouvrir(page, temps, "/depots/nouveau");

  const champ = page.locator("textarea#texte");

  await champ.evaluate((element: HTMLElement) => element.blur());
  await temps.filmer(600);
  await champ.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
  await temps.filmer(200);
  await champ.fill(sujet.depot.texte);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await temps.filmer(1200);
  await temps.defilerJusqua(BAS_DE_PAGE, 900);
  await temps.filmer(250);
  await appuyer(page, temps, page.locator('form:has(textarea#texte) button[type="submit"]'));
  await temps.filmer(600);
}

async function filmerLesConcepts(page: Page, temps: TempsPilote, inputId: string): Promise<void> {
  await ouvrir(page, temps, `/depots/${inputId}`);
  await temps.filmer(1000);

  const titre = await page.locator("#titre-concepts").evaluate((element) => {
    const enTete = document.querySelector("header")?.getBoundingClientRect().height ?? 0;

    return element.getBoundingClientRect().top + window.scrollY - enTete - 16;
  });

  await temps.defilerJusqua(titre, 900);
  await temps.filmer(700);
  await temps.defilerJusqua(titre + 400, 900);
  await temps.filmer(600);
}

/** Un énoncé de quatre lignes pousse la dernière réponse sous la bande du bas : on l'amène en vue. */
async function montrerLesReponses(page: Page, temps: TempsPilote): Promise<void> {
  const cache = await page
    .locator("[data-passage] ul button")
    .last()
    .evaluate((reponse) => {
      const { left, width, bottom } = reponse.getBoundingClientRect();

      for (let y = bottom - 2; y > 0; y -= 4) {
        if (reponse.contains(document.elementFromPoint(left + width / 2, y))) return bottom - y;
      }

      return 0;
    });

  if (cache <= 4) return;
  const depart = await page.evaluate(() => window.scrollY);

  await temps.defilerJusqua(depart + cache + 12, 350);
  await temps.filmer(250);
}

/** La mauvaise réponse, puis la correction, jusqu'au bouton qui se dégrise. */
async function raterLeVraiFaux(page: Page, temps: TempsPilote, estVraie: boolean): Promise<void> {
  await montrerLesReponses(page, temps);
  // « Vrai » est toujours le premier choix : la mauvaise réponse est l'autre.
  await appuyer(page, temps, page.locator("[data-passage] ul button").nth(estVraie ? 1 : 0));
  // L'application amène la correction en vue ; « Continuer » reste sous la bande
  // « Je maîtrise ça » sur un petit écran : on finit de défiler, comme au pouce.
  await temps.filmer(1000);
  await temps.defilerJusqua(BAS_DE_PAGE, 450);
  await temps.filmer(DELAI_DE_LECTURE_MS - 1450 + 300);
}

async function reussirLeTrou(
  page: Page,
  temps: TempsPilote,
  reponse: string,
  continuer: Locator,
): Promise<void> {
  await temps.defilerJusqua(BAS_DE_PAGE, 450);
  await page
    .locator("#trou")
    .evaluate((champ: HTMLElement) => champ.focus({ preventScroll: true }));
  await temps.filmer(200);

  for (const lettre of reponse) {
    await page.keyboard.type(lettre);
    await temps.filmer(90);
  }

  await temps.filmer(250);
  await appuyer(page, temps, page.locator('form:has(#trou) button[type="submit"]'));
  await temps.filmer(130);
  // Le bouton se dégrise quand la base a répondu : on l'attend hors champ.
  await expect(continuer).toBeEnabled({ timeout: 15_000 });
  await temps.filmer(400);
  await temps.defilerJusqua(BAS_DE_PAGE, 300);
  await temps.filmer(800);
}

async function filmerLesQuestions(
  page: Page,
  temps: TempsPilote,
  sujet: Sujet,
  inputId: string,
): Promise<void> {
  // Ici et pas avant : elle retire des questions que le plan des concepts compte.
  const session = await composerLaSession(sujet, inputId);
  const messages = sujet.langue === "EN" ? messagesEn : messagesFr;
  const continuer = page.getByRole("button", { name: messages.continuer });
  const rater = () => raterLeVraiFaux(page, temps, session.estVraie);
  const reussir = () => reussirLeTrou(page, temps, sujet.trouDeVideo.reponse, continuer);
  const [premiere, seconde] = session.vraiFauxDAbord ? [rater, reussir] : [reussir, rater];
  const suivante = session.vraiFauxDAbord ? "#trou" : "[data-passage] ul button";

  await ouvrir(page, temps, "/reviser");
  await temps.filmer(1500);
  await premiere();
  await appuyer(page, temps, continuer);
  // Le passage s'écrit pour de vrai : on attend la question suivante hors champ.
  await temps.filmer(70);
  await page.locator(suivante).first().waitFor({ state: "visible" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await temps.filmer(1200);
  await seconde();
  await temps.filmer(400);
}

export function parcours(sujet: Sujet, inputId: string): Deroule {
  return async (page, temps) => {
    await filmerLeDepot(page, temps, sujet);
    await filmerLesConcepts(page, temps, inputId);
    await filmerLesQuestions(page, temps, sujet, inputId);
  };
}
