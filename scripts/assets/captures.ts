import "dotenv/config";
import type { Browser, Page } from "@playwright/test";
import { prisma } from "@/lib/db/client";
import { lireSessionDuJour } from "@/lib/db/session-du-jour";
import { ID_DE_DEMONSTRATION } from "@/prisma/seed/compte-de-demonstration";
import { DELAI_DE_LECTURE_MS } from "@/components/revision/use-delai-de-lecture";
import type { Langue } from "@/lib/db/types";
import type { CibleDeFormat, DepotDeDemo } from "@/scripts/assets/cibles-de-capture";
import { SANS_CIBLE, VIEWPORTS, type Viewport } from "@/scripts/assets/config";
import {
  aller,
  attendreLeRepos,
  contexte,
  tirer,
  type OptionsDeTir,
} from "@/scripts/assets/navigateur";
import { remplirLeDepot } from "@/scripts/assets/scenarios";
import type { Sujet } from "@/scripts/assets/sujets";

/**
 * Les écrans capturés. Une série suit un seul sujet, du dépôt collé au retour
 * sur la question, puis la session et la progression du même compte : tout ce
 * qu'on y lit vient du même texte.
 */

/** Le nom d'écran d'un format de question, dans les noms de fichiers. */
const NOM_DU_FORMAT: Record<string, string> = {
  MCQ: "qcm",
  CLOZE: "trou",
  TRUE_FALSE: "vrai-faux",
  SHORT_ANSWER: "reponse-courte",
  EXPLAIN: "explication",
  CODE: "code",
};

/** Un filtre sur les noms d'écran (`depot`, `question-qcm-faux`…) ; sans filtre, tout passe. */
export type Garde = (ecran: string) => boolean;

/** Va à une page et la tire, si le filtre garde l'écran. */
async function allerEtTirer(page: Page, chemin: string, options: OptionsDeTir, garde: Garde) {
  if (!garde(options.ecran)) return;

  await aller(page, chemin);
  await tirer(page, options);
}

/** Un format fermé se montre posé, puis répondu juste et faux ; un format ouvert, posé puis révélé. */
function etatsPourFormat(format: string): string[] {
  return format === "MCQ" || format === "TRUE_FALSE" || format === "CLOZE"
    ? ["question", "juste", "faux"]
    : ["question", "revele"];
}

/**
 * De combien de pixels l'écran dépasse la fenêtre. La coquille réserve la place
 * de la barre basse : à zéro, rien ne passe dessous.
 */
async function depassement(page: Page): Promise<number> {
  await attendreLeRepos(page);

  return page.evaluate(() =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
  );
}

/**
 * Cale l'écran sur l'énoncé et rend ce qui reste caché, en pixels : zéro si tout
 * se voit. Un écran un peu trop long se montre entier en glissant d'autant, à
 * condition que la ligne « Session » reste sous la barre d'état ou passe toute
 * derrière, et que la carte de la question ne passe pas dessous.
 */
async function calerLaQuestion(page: Page): Promise<number> {
  const depasse = await depassement(page);

  return page.evaluate((depasse) => {
    // La réponse a fait défiler vers la correction : on mesure depuis le haut.
    window.scrollTo({ top: 0, behavior: "instant" });
    if (depasse === 0) return 0;

    const barre = document.querySelector("[data-passage] > aside");
    const ligne = barre?.nextElementSibling?.querySelector("p");
    const enTete = ligne?.parentElement?.parentElement;

    if (!barre || !ligne || !enTete) return depasse;

    const bord = barre.getBoundingClientRect().bottom;
    const { top, bottom } = ligne.getBoundingClientRect();
    const visible = top - depasse >= bord + 4;
    const cachee = bottom - depasse <= bord;
    // La carte commence 16 px sous l'en-tête : elle garde au moins 4 px d'air.
    const carteLibre = enTete.getBoundingClientRect().bottom + 16 - depasse >= bord + 4;

    if (!visible && !(cachee && carteLibre)) return depasse;
    window.scrollTo({ top: depasse, behavior: "instant" });

    return 0;
  }, depasse);
}

async function ouvrirLaQuestion(page: Page, variantId: string, etat: string): Promise<number> {
  await aller(page, `/apercu/question/${variantId}?etat=${etat}`);

  return calerLaQuestion(page);
}

/** Combien de questions la session peut écarter avant de renoncer. */
const ESSAIS_DE_SESSION = 8;

/**
 * La première question du format dont l'état le plus chargé (répondue faux, ou
 * révélée) tient dans l'écran ; à défaut celle qui dépasse le moins, et on le dit.
 */
async function questionQuiTient(page: Page, cible: CibleDeFormat): Promise<string | null> {
  const charge = etatsPourFormat(cible.format).at(-1) ?? "question";
  let meilleure: { id: string; depasse: number } | null = null;

  for (const id of cible.variantIds) {
    const depasse = await ouvrirLaQuestion(page, id, charge);

    if (depasse === 0) return id;
    if (!meilleure || depasse < meilleure.depasse) meilleure = { id, depasse };
  }

  if (meilleure) {
    console.warn(`  ⚠ ${cible.format} : aucune ne tient une fois répondue.`);
  }

  return meilleure?.id ?? null;
}

/**
 * La session du jour sur une question qui tient dans l'écran. Une question trop
 * longue est retirée du compte de démo, comme après un signalement : la session
 * en sert une autre. Le compte est ressemé ensuite.
 */
async function ouvrirLaSession(page: Page): Promise<boolean> {
  for (let essai = 0; essai < ESSAIS_DE_SESSION; essai += 1) {
    await aller(page, "/reviser");
    if ((await calerLaQuestion(page)) === 0) return true;

    const { questions } = await lireSessionDuJour(ID_DE_DEMONSTRATION);
    const servie = questions[0];

    if (!servie) return false;

    await prisma.variant.update({
      where: { id: servie.variantId },
      data: { retiredAt: new Date() },
    });
  }

  return false;
}

/** La barre basse : la plus haute des barres fixes (le rail, masqué au téléphone, n'a pas de hauteur). */
async function hauteurDeLaBarreBasse(page: Page): Promise<number> {
  return page.evaluate(() =>
    Math.max(
      0,
      ...[...document.querySelectorAll("nav")]
        .filter((nav) => getComputedStyle(nav).position === "fixed")
        .map((nav) => nav.getBoundingClientRect().height),
    ),
  );
}

/**
 * Le texte collé est plus long que l'écran. Si la barre basse passe au milieu
 * d'une ligne, on défile juste assez pour la montrer entière ; sur une ligne
 * vide, on ne touche à rien. Un `textarea` ne dit pas où sont ses lignes : on les
 * lit dans une copie de même largeur et de même texte.
 */
async function calerSurUneLigne(page: Page) {
  await attendreLeRepos(page);
  const barre = await hauteurDeLaBarreBasse(page);

  await page.locator("textarea#texte").evaluate((champ: HTMLTextAreaElement, barre) => {
    const style = getComputedStyle(champ);
    const cadre = champ.getBoundingClientRect();
    const copie = document.createElement("div");

    copie.textContent = champ.value;
    copie.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;border:1px solid;top:0;left:0;width:${cadre.width}px;padding:${style.padding};font:${style.font};letter-spacing:${style.letterSpacing};line-height:${style.lineHeight}`;
    document.body.append(copie);

    const texte = document.createRange();
    texte.selectNodeContents(copie);
    const decalage = cadre.top - copie.getBoundingClientRect().top;
    const bord = window.innerHeight - barre;
    const coupee = [...texte.getClientRects()]
      .filter((ligne) => ligne.width > 1)
      .find((ligne) => ligne.top + decalage < bord && ligne.bottom + decalage > bord);

    copie.remove();
    if (coupee) {
      window.scrollBy({ top: coupee.bottom + decalage - bord + 2, behavior: "instant" });
    }
  }, barre);
}

/** Amène la liste des concepts sous l'en-tête : le texte déposé la précède au téléphone. */
async function ouvrirLesConcepts(page: Page, inputId: string) {
  await aller(page, `/depots/${inputId}`);
  await attendreLeRepos(page);
  await page.locator("#titre-concepts").evaluate((titre) => {
    const enTete = document.querySelector("header")?.getBoundingClientRect().height ?? 0;

    window.scrollBy({ top: titre.getBoundingClientRect().top - enTete - 28, behavior: "instant" });
  });
}

/**
 * Les noms d'écran de la n-ième question cadrée (à partir de 1). La première
 * garde aussi le nom sans numéro, celui que le studio lisait avant la liste.
 */
function ecransDeLaQuestionCadree(rang: number): string[] {
  const numerote = `question-cadree-${rang}`;

  return rang === 1 ? ["question-cadree", numerote] : [numerote];
}

/**
 * La question et ses deux réponses, seules : de quoi remplir l'écran d'un grand
 * téléphone sur une slide, avec des textes lisibles dans un fil. La rangée des
 * thèmes et du signalement, trop petite pour ça, reste hors cadre. Rien d'autre
 * n'est coupé : la zone s'arrête à l'air qui suit la dernière réponse.
 */
async function capturerLaQuestionCadree(
  navigateur: Browser,
  serie: Serie,
  question: string,
  ecrans: string[],
) {
  const { sujet, depot } = serie;
  const variante = await prisma.variant.findFirst({
    where: { question, atom: { inputId: depot.id }, retiredAt: null },
    select: { id: true },
  });

  if (!variante) throw new Error(`${sujet.cle} : question cadrée absente du figé : ${question}`);

  const ctx = await contexte(navigateur, "mobile", true);
  const page = await ctx.newPage();

  await aller(page, `/apercu/question/${variante.id}?etat=faux`);
  await page.addStyleTag({
    content: ".carte-du-dessus > div:has(button){display:none !important}",
  });
  await attendreLeRepos(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

  const carte = await page.locator(".carte-du-dessus").first().boundingBox();
  const reponses = await page.locator("[data-passage] ul:has(kbd)").first().boundingBox();

  if (!carte || !reponses) throw new Error(`${sujet.cle} : question cadrée introuvable à l'écran.`);

  const AIR = 14;
  const haut = carte.y - AIR;

  for (const ecran of ecrans) {
    await tirer(page, {
      cible: sujet.cible,
      langue: sujet.langue,
      ecran,
      viewport: "mobile",
      format: "TRUE_FALSE",
      depotSource: sujet.cle,
      zone: {
        x: 0,
        y: haut,
        width: VIEWPORTS.mobile.width,
        height: reponses.y + reponses.height + AIR - haut,
      },
    });
  }
  await ctx.close();
}

/** Chaque question cadrée du sujet, dans l'ordre de la liste, si le filtre garde l'un de ses écrans. */
async function capturerLesQuestionsCadrees(navigateur: Browser, serie: Serie, garde: Garde) {
  for (const [index, question] of serie.sujet.questionsCadrees.entries()) {
    const ecrans = ecransDeLaQuestionCadree(index + 1).filter(garde);

    if (ecrans.length > 0) await capturerLaQuestionCadree(navigateur, serie, question, ecrans);
  }
}

/** Une section de la landing : l'élément à cadrer, et sa place dans la fenêtre. */
type SectionDeLanding = { ecran: string; selecteur: string; marge: number };

/** La marge qui amène la feuille à sa place collée, donc sur son bas. */
const FEUILLE_EN_PLACE = Number.NEGATIVE_INFINITY;

/**
 * Au bureau une feuille tient entière ; au téléphone, l'essai se lit en deux
 * écrans et le sentier en un par carte.
 */
const SECTIONS_DE_LA_LANDING: Record<Viewport, SectionDeLanding[]> = {
  bureau: [
    { ecran: "landing-essai", selecteur: "#depot", marge: FEUILLE_EN_PLACE },
    { ecran: "landing-gestes", selecteur: ".carte-de-geste", marge: FEUILLE_EN_PLACE },
  ],
  mobile: [
    { ecran: "landing-essai", selecteur: "[data-feuille]:nth-child(2) h2", marge: 96 },
    {
      ecran: "landing-exemple",
      selecteur: "[data-feuille]:nth-child(2) h2",
      marge: FEUILLE_EN_PLACE,
    },
    { ecran: "landing-geste-deposer", selecteur: ".carte-de-geste:has(.scene-depot)", marge: 190 },
    {
      ecran: "landing-geste-decouper",
      selecteur: ".carte-de-geste:has(.scene-decoupe)",
      marge: 60,
    },
    {
      ecran: "landing-geste-revenir",
      selecteur: ".carte-de-geste:has(.scene-retour)",
      marge: FEUILLE_EN_PLACE,
    },
  ],
};

/** Le temps que les négations du bas de page se barrent, l'une après l'autre. */
const DELAI_DES_NEGATIONS_MS = 5000;

/**
 * Amène un élément à `marge` pixels du haut, sans dépasser le point où sa
 * feuille colle : au-delà, la suivante la recouvrirait. Se mesure page en haut,
 * quand aucune feuille n'est encore collée.
 */
async function cadrerLaSection(page: Page, { selecteur, marge }: SectionDeLanding) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(200);
  await page
    .locator(selecteur)
    .first()
    .evaluate((element, marge) => {
      const feuille = element.closest<HTMLElement>("[data-feuille]");

      if (!feuille) throw new Error("Section hors de la pile de feuilles.");

      const colle =
        feuille.getBoundingClientRect().top - (window.innerHeight - feuille.offsetHeight);

      window.scrollTo({
        top: Math.min(element.getBoundingClientRect().top - marge, colle),
        behavior: "instant",
      });
    }, marge);
  // Les scènes du sentier se jouent en entrant dans la vue : on attend leur image finale.
  await page.waitForTimeout(600);
  await page.waitForFunction(() => document.querySelector("[data-joue]") === null);
}

/** La landing, au téléphone et au bureau : l'ouverture, puis chaque section jusqu'au pied. */
export async function capturerLaLanding(navigateur: Browser, langue: Langue, garde: Garde) {
  for (const viewport of ["mobile", "bureau"] as const satisfies Viewport[]) {
    const ctx = await contexte(navigateur, viewport, false);
    const page = await ctx.newPage();
    const options = { cible: SANS_CIBLE, langue, viewport };

    await aller(page, langue === "EN" ? "/en" : "/fr");
    if (garde("landing")) await tirer(page, { ...options, ecran: "landing" });

    for (const section of SECTIONS_DE_LA_LANDING[viewport]) {
      if (!garde(section.ecran)) continue;

      await cadrerLaSection(page, section);
      await tirer(page, { ...options, ecran: section.ecran });
    }

    if (garde("landing-fin")) {
      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
      );
      await page.waitForTimeout(DELAI_DES_NEGATIONS_MS);
      await tirer(page, { ...options, ecran: "landing-fin" });
    }

    await ctx.close();
  }
}

export type Serie = {
  sujet: Sujet;
  depot: DepotDeDemo;
  formats: CibleDeFormat[];
};

/** La série mobile d'un sujet : le compte de démo ne porte que son dépôt. */
export async function capturerLaSerie(navigateur: Browser, serie: Serie, garde: Garde) {
  const { sujet, depot } = serie;
  const ctx = await contexte(navigateur, "mobile", true);
  const page = await ctx.newPage();
  const base = {
    cible: sujet.cible,
    langue: sujet.langue,
    viewport: "mobile" as const,
    depotSource: sujet.cle,
  };

  if (garde("depot")) {
    await remplirLeDepot(page, sujet.depot.texte);
    await calerSurUneLigne(page);
    await tirer(page, { ...base, ecran: "depot" });
  }

  if (garde("concepts")) {
    await ouvrirLesConcepts(page, depot.id);
    await tirer(page, { ...base, ecran: "concepts" });
  }

  for (const cible of serie.formats) {
    const nom = NOM_DU_FORMAT[cible.format] ?? cible.format.toLowerCase();
    const ecrans = etatsPourFormat(cible.format).map((etat) => ({
      etat,
      ecran: etat === "question" ? `question-${nom}` : `question-${nom}-${etat}`,
    }));

    if (!ecrans.some(({ ecran }) => garde(ecran))) continue;

    const variantId = await questionQuiTient(page, cible);
    if (!variantId) continue;

    for (const { etat, ecran } of ecrans) {
      if (!garde(ecran)) continue;

      // Un écran coupé par la barre basse n'entre pas dans la banque.
      const cache = await ouvrirLaQuestion(page, variantId, etat);
      if (cache > 0) {
        console.warn(`  ⚠ ${ecran} : ${cache} px cachés, capture sautée.`);
        continue;
      }

      // Après un échec, la suite reste grisée le temps de lire la correction.
      if (etat === "faux") await page.waitForTimeout(DELAI_DE_LECTURE_MS + 300);
      await tirer(page, { ...base, ecran, format: cible.format });
    }
  }

  await capturerLesQuestionsCadrees(navigateur, serie, garde);

  await allerEtTirer(page, "/aujourdhui", { ...base, ecran: "aujourdhui" }, garde);

  // La case du cairn, posée juste au-dessus de la barre basse : la progression du compte.
  if (garde("progression")) {
    await aller(page, "/aujourdhui");
    // Les pierres tombent d'abord : le cairn n'a sa hauteur qu'au repos.
    await attendreLeRepos(page);
    const barre = await hauteurDeLaBarreBasse(page);

    await page.locator('[data-zone="cairn"]').evaluate((zone, barre) => {
      const bas = window.innerHeight - barre - 16;
      // Sans animation : `scroll-behavior: smooth` tirerait l'écran en plein défilement.
      window.scrollBy({ top: zone.getBoundingClientRect().bottom - bas, behavior: "instant" });
    }, barre);
    await tirer(page, { ...base, ecran: "progression" });
  }

  // En dernier : elle retire des questions trop longues du compte.
  if (garde("session")) {
    if (await ouvrirLaSession(page)) await tirer(page, { ...base, ecran: "session" });
    else console.warn("  ⚠ session : aucune question servie ne tient, capture sautée.");
  }

  await ctx.close();
}
