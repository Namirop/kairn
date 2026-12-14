import "dotenv/config";
import { prisma } from "@/lib/db/client";
import type { Langue } from "@/lib/db/types";
import { ID_DE_DEMONSTRATION } from "@/prisma/seed/compte-de-demonstration";
import { capturerLaLanding, capturerLaSerie, type Garde } from "@/scripts/assets/captures";
import { depotsDeDemo, variantesParFormat } from "@/scripts/assets/cibles-de-capture";
import { DOSSIER_DE_SORTIE } from "@/scripts/assets/config";
import { ouvrirLeNavigateur } from "@/scripts/assets/navigateur";
import { resemerLeCompte } from "@/scripts/assets/scenarios";
import { SUJETS, sujetDeCle, type Sujet } from "@/scripts/assets/sujets";

/**
 * Les captures fixes de la banque d'assets : la landing (téléphone et bureau,
 * en français et en anglais), puis une série mobile par sujet.
 *
 * Pour chaque sujet, le compte de démo est ressemé avec son seul dépôt et passe
 * dans la langue du sujet : dépôt, concepts, questions, session et progression
 * montrent le même texte. Rien ne dépense : tout vient du figé.
 *
 *   ASSETS_PREVIEW=1 npm run dev      # dans un terminal
 *   npm run assets:captures           # dans un autre
 *
 * Options :
 *   --sujets langues-fr,etudiants-en  ne capture que ces séries
 *   --ecrans depot,question-qcm-faux  ne tire que ces écrans (`landing`, `landing-fin`…)
 *   --sans-landing                    saute la landing
 */

function argument(nom: string): string | undefined {
  const rang = process.argv.indexOf(nom);

  return rang === -1 ? undefined : process.argv[rang + 1];
}

function liste(nom: string): string[] | null {
  const valeur = argument(nom);

  return valeur ? valeur.split(",").map((element) => element.trim()) : null;
}

/** Pose la langue du compte de démo et rend celle qu'il avait. */
async function poserLaLangue(langue: Langue): Promise<Langue> {
  const avant = await prisma.userSettings.findUniqueOrThrow({
    where: { userId: ID_DE_DEMONSTRATION },
    select: { langue: true },
  });

  await prisma.userSettings.update({ where: { userId: ID_DE_DEMONSTRATION }, data: { langue } });

  return avant.langue;
}

async function preparerLaSerie(sujet: Sujet) {
  resemerLeCompte([sujet.cle]);
  await poserLaLangue(sujet.langue);

  const depot = (await depotsDeDemo()).find((candidat) => candidat.cle === sujet.cle);

  if (!depot) throw new Error(`${sujet.cle} : aucun dépôt seedé. Le figé le contient-il ?`);

  const formats = await variantesParFormat(depot.id);
  console.info(`  formats : ${formats.map((cible) => cible.format).join(", ")}`);

  return { sujet, depot, formats };
}

async function main(): Promise<void> {
  const cles = liste("--sujets");
  const sujets = cles ? cles.map(sujetDeCle) : SUJETS;
  const ecrans = liste("--ecrans");
  const garde: Garde = (ecran) => ecrans === null || ecrans.includes(ecran);
  const navigateur = await ouvrirLeNavigateur();

  console.info(`Sortie : ${DOSSIER_DE_SORTIE}`);

  try {
    if (!process.argv.includes("--sans-landing")) {
      for (const langue of ["FR", "EN"] as const) {
        console.info(`— landing (${langue}) —`);
        await capturerLaLanding(navigateur, langue, garde);
      }
    }

    for (const sujet of sujets) {
      console.info(`— ${sujet.cle} —`);
      await capturerLaSerie(navigateur, await preparerLaSerie(sujet), garde);
    }

    console.info("Captures terminées.");
  } finally {
    await navigateur.close();
    // Le compte reprend tout le figé, en français.
    resemerLeCompte();
    await prisma.$disconnect();
  }
}

main().catch((erreur: unknown) => {
  console.error("Les captures ont échoué.", erreur);
  process.exitCode = 1;
});
