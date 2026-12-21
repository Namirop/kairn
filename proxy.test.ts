import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { LIENS_COURTS } from "@/lib/domain/arrivee";
import { langueDesEnTetes } from "@/lib/i18n/langue-des-en-tetes";
import { COOKIE_DE_LANGUE, LOCALE } from "@/lib/i18n/langues";
import type { Langue } from "@/lib/db/types";
import { proxy } from "./proxy";

/**
 * La page d'accueil fige la langue de l'essai, la création du compte devine la
 * sienne sans connaître l'adresse d'arrivée : seul le cookie les accorde.
 */

const ADRESSES: [string, Langue][] = [
  ...Object.entries(LIENS_COURTS).map(([chemin, { langue }]): [string, Langue] => [chemin, langue]),
  ["/fr", "FR"],
  ["/en", "EN"],
  ["/en/tarifs", "EN"],
];

const NAVIGATEURS = ["en-US,en;q=0.9", "fr-FR,fr;q=0.9", "pt-PT,en;q=0.8", "de-DE", ""];
const CHOIX_PASSES = [null, "fr", "en"];

function langueDuCompteApres(chemin: string, navigateur: string, choix: string | null): Langue {
  const enTetes = new Headers({ "accept-language": navigateur });
  if (choix) enTetes.set("cookie", `${COOKIE_DE_LANGUE}=${choix}`);

  const reponse = proxy(new NextRequest(`https://kairn.test${chemin}`, { headers: enTetes }));
  const pose = reponse.cookies.get(COOKIE_DE_LANGUE)?.value ?? choix;

  const suite = new Headers({ "accept-language": navigateur });
  if (pose) suite.set("cookie", `${COOKIE_DE_LANGUE}=${pose}`);

  return langueDesEnTetes(suite);
}

describe("une adresse qui dit la langue", () => {
  it.each(ADRESSES)("%s ouvre un compte dans cette langue : %s", (chemin, langue) => {
    for (const navigateur of NAVIGATEURS) {
      for (const choix of CHOIX_PASSES) {
        expect(
          langueDuCompteApres(chemin, navigateur, choix),
          `navigateur « ${navigateur} », choix passé ${choix}`,
        ).toBe(langue);
      }
    }
  });

  it.each(Object.entries(LIENS_COURTS))("%s retient la langue servie", (chemin, { langue }) => {
    const reponse = proxy(new NextRequest(`https://kairn.test${chemin}`));

    expect(reponse.cookies.get(COOKIE_DE_LANGUE)?.value).toBe(LOCALE[langue]);
  });
});
