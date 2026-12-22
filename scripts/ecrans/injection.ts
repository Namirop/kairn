import type { BrowserContext, Page } from "@playwright/test";
import type { Constat } from "./constat";
import * as lecture from "./controles-de-lecture";
import * as miseEnPage from "./controles-de-mise-en-page";
import * as dom from "./lecture-du-dom";

/**
 * Les contrôles tournent dans la page, où aucun import n'existe : on y déclare
 * leurs fonctions par leur texte, puis on les y appelle par leur nom. `tsx`
 * réécrit les appels importés en `(0,import_module.nom)(…)`, à défaire, et ajoute
 * une aide `__name` autour des fonctions.
 */
// L'espace du remplacement sépare le nom d'un `of` ou d'un `return` collé devant.
const APPEL_IMPORTE = /\(0,\s*import_\w+\.(\w+)\)/g;

const SOURCE = [
  "globalThis.__name ??= (cible) => cible;",
  ...[dom, miseEnPage, lecture]
    .flatMap((module) => Object.values(module))
    .filter((valeur) => typeof valeur === "function")
    .map(
      (fonction) =>
        `globalThis.${fonction.name} = ${String(fonction).replace(APPEL_IMPORTE, " $1")};`,
    ),
].join("\n");

export async function preparerLesControles(contexte: BrowserContext): Promise<void> {
  await contexte.addInitScript({ content: SOURCE });
}

type Controle = () => Constat[];

const PARTOUT: readonly Controle[] = [
  miseEnPage.chercherLesDebordements,
  miseEnPage.chercherLesTextesCoupes,
  miseEnPage.chercherCeQuiDepasseDeSaCarte,
  lecture.chercherLaSyntaxeBrute,
  lecture.chercherLesContrastesFaibles,
  lecture.chercherLesDefautsDeStructure,
  miseEnPage.chercherLesRecouvrements,
];
const AU_DOIGT: readonly Controle[] = [
  lecture.chercherLesCiblesTropPetites,
  miseEnPage.comparerLesFonds,
];

export async function controlerLaPage(page: Page, tactile: boolean): Promise<Constat[]> {
  const constats: Constat[] = [];

  for (const controle of [...PARTOUT, ...(tactile ? AU_DOIGT : [])]) {
    constats.push(...(await page.evaluate<Constat[]>(`${controle.name}()`)));
  }

  return constats;
}

/** Ce qui dépasse sous le pli, dans la page ou dans la feuille qui défile. */
export function mesurerCeQuiDepasse(page: Page): Promise<number> {
  return page.evaluate<number>(
    `(() => { const zone = ${dom.zoneQuiDefile.name}(); return zone.scrollHeight - zone.clientHeight; })()`,
  );
}
