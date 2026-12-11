import "dotenv/config";
import type { Browser, Page } from "@playwright/test";
import { DELAI_DE_LECTURE_MS } from "@/components/revision/use-delai-de-lecture";
import type { Langue } from "@/lib/db/types";
import type { CibleDeFormat, DepotDeDemo } from "@/scripts/assets/cibles-de-capture";
import { SANS_CIBLE, type Viewport } from "@/scripts/assets/config";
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

/** La landing, au téléphone et au bureau. */
export async function capturerLaLanding(navigateur: Browser, langue: Langue, garde: Garde) {
  for (const viewport of ["mobile", "bureau"] as const satisfies Viewport[]) {
    const ctx = await contexte(navigateur, viewport, false);
    const page = await ctx.newPage();
    const options = { cible: SANS_CIBLE, langue, ecran: "landing", viewport };

    await allerEtTirer(page, langue === "EN" ? "/en" : "/fr", options, garde);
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
    await tirer(page, { ...base, ecran: "depot" });
  }

  await allerEtTirer(page, `/depots/${depot.id}`, { ...base, ecran: "concepts" }, garde);

  for (const cible of serie.formats) {
    const nom = NOM_DU_FORMAT[cible.format] ?? cible.format.toLowerCase();

    for (const etat of etatsPourFormat(cible.format)) {
      const ecran = etat === "question" ? `question-${nom}` : `question-${nom}-${etat}`;
      if (!garde(ecran)) continue;

      await aller(page, `/apercu/question/${cible.variantId}?etat=${etat}`);
      // Après un échec, la suite reste grisée le temps de lire la correction.
      if (etat === "faux") await page.waitForTimeout(DELAI_DE_LECTURE_MS + 300);
      // La réponse fait défiler vers la correction : on revient à l'énoncé.
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await tirer(page, { ...base, ecran, format: cible.format });
    }
  }

  await allerEtTirer(page, "/reviser", { ...base, ecran: "session" }, garde);
  await allerEtTirer(page, "/aujourdhui", { ...base, ecran: "aujourdhui" }, garde);

  // La case du cairn, posée juste au-dessus de la barre basse : la progression du compte.
  if (garde("progression")) {
    await aller(page, "/aujourdhui");
    // Les pierres tombent d'abord : le cairn n'a sa hauteur qu'au repos.
    await attendreLeRepos(page);
    await page.locator('[data-zone="cairn"]').evaluate((zone) => {
      // La barre basse : la plus haute des barres fixes (le rail, masqué au téléphone, n'a pas de hauteur).
      const barre = Math.max(
        0,
        ...[...document.querySelectorAll("nav")]
          .filter((nav) => getComputedStyle(nav).position === "fixed")
          .map((nav) => nav.getBoundingClientRect().height),
      );
      const bas = window.innerHeight - barre - 16;
      // Sans animation : `scroll-behavior: smooth` tirerait l'écran en plein défilement.
      window.scrollBy({ top: zone.getBoundingClientRect().bottom - bas, behavior: "instant" });
    });
    await tirer(page, { ...base, ecran: "progression" });
  }

  await ctx.close();
}
