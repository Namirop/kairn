import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser } from "@playwright/test";
import { LOGO } from "@/lib/email/templates/gabarit";
import { casDEmails, type CasDEmail } from "./cas-d-emails";
import {
  contrastesInsuffisants,
  controlerLaPalette,
  controlerLeMessage,
  phrasesAbsentesDuTexte,
} from "./controles";

/**
 * Rend chaque email en local (HTML, texte, images) et contrôle ce qui se mesure :
 * débordement, contrastes, palette, liens de la version texte. N'importe jamais
 * `lib/email/client.ts` : rien ne peut partir.
 *
 *   npm run verifier:emails
 *
 * Les rendus vont dans `scripts/emails/rendus/`.
 *
 * Le mode sombre est celui que Chrome force sur une page : une approximation de ce
 * que font Gmail et Outlook, pas leur rendu.
 */

/** Hors de git. */
const DOSSIER = "scripts/emails/rendus";

type Vue = { nom: string; largeur: number; sombre?: boolean; sansImages?: boolean };

const VUES: Vue[] = [
  { nom: "bureau", largeur: 1100 },
  { nom: "telephone", largeur: 375 },
  { nom: "sombre", largeur: 375, sombre: true },
  { nom: "sans-images", largeur: 375, sansImages: true },
];

const ADRESSE_DU_LOGO = new RegExp(`https?://[^"]+${LOGO.chemin}`, "g");

function preparer(html: string, logo: string, { sombre, sansImages }: Vue): string {
  const avecLogo = html.replace(ADRESSE_DU_LOGO, sansImages ? "data:," : logo);

  // Gmail et Outlook ne tiennent pas compte de cette demande : la simulation non plus.
  return sombre ? avecLogo.replace(/<meta name="(supported-)?color-scheme[^>]*>/g, "") : avecLogo;
}

async function rendre(navigateur: Browser, cas: CasDEmail, logo: string): Promise<string[]> {
  const base = `${cas.nom}-${cas.langue.toLowerCase()}`;
  const defauts = controlerLeMessage(cas);

  await writeFile(join(DOSSIER, `${base}.html`), cas.email.html.replace(ADRESSE_DU_LOGO, logo));
  await writeFile(join(DOSSIER, `${base}.txt`), `${cas.email.subject}\n\n${cas.email.text}\n`);

  for (const vue of VUES) {
    const page = await navigateur.newPage({ viewport: { width: vue.largeur, height: 200 } });

    if (vue.sombre) {
      const session = await page.context().newCDPSession(page);

      await session.send("Emulation.setAutoDarkModeOverride", { enabled: true });
    }

    await page.setContent(preparer(cas.email.html, logo, vue), { waitUntil: "load" });

    const debord = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    if (debord > 0) defauts.push(`${base} déborde de ${debord} px (${vue.nom}).`);
    if (vue.nom === "bureau") {
      // `tsx` habille les fonctions nommées d'un `__name` que la page ne connaît pas.
      await page.evaluate("globalThis.__name = (fonction) => fonction");

      const faibles = await page.evaluate(contrastesInsuffisants);

      defauts.push(...faibles.map((faible) => `${base}, contraste ${faible}`));
    }

    await page.screenshot({ path: join(DOSSIER, `${base}-${vue.nom}.png`), fullPage: true });
    await page.close();
  }

  return defauts;
}

async function main(): Promise<void> {
  await mkdir(DOSSIER, { recursive: true });

  const logo = `data:image/png;base64,${(await readFile(`public${LOGO.chemin}`)).toString("base64")}`;
  const navigateur = await chromium.launch();

  try {
    const cas = casDEmails();
    const parCas = await Promise.all(cas.map((unCas) => rendre(navigateur, unCas, logo)));
    const defauts = [...controlerLaPalette(), ...parCas.flat()];

    for (const unCas of cas) {
      const absentes = phrasesAbsentesDuTexte(unCas);

      console.log(
        `${unCas.nom} (${unCas.langue}) — hors du texte : ${absentes.join(" | ") || "rien"}`,
      );
    }

    console.log(`\n${cas.length} emails rendus dans ${DOSSIER}.`);

    if (defauts.length > 0) throw new Error(`Défauts relevés :\n${defauts.join("\n")}`);

    console.log("Aucun débordement, contrastes AA, palette égale aux jetons, liens présents.");
  } finally {
    await navigateur.close();
  }
}

main().catch((erreur: unknown) => {
  console.error("Le rendu des emails a échoué.", erreur);
  process.exitCode = 1;
});
