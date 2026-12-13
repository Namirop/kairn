import "dotenv/config";
import { prisma } from "@/lib/db/client";
import { ID_DE_DEMONSTRATION } from "@/prisma/seed/compte-de-demonstration";
import { depotsDeDemo } from "@/scripts/assets/cibles-de-capture";
import { DOSSIER_DE_SORTIE } from "@/scripts/assets/config";
import { enregistrer } from "@/scripts/assets/enregistreur";
import { ouvrirLeNavigateur } from "@/scripts/assets/navigateur";
import { parcours } from "@/scripts/assets/parcours";
import { resemerLeCompte } from "@/scripts/assets/scenarios";
import { SUJETS, sujetDeCle } from "@/scripts/assets/sujets";

/**
 * Les vidéos de la banque d'assets : le parcours clé, par cible et par langue,
 * à 30 images par seconde, en deux fichiers : l'écran d'un iPhone 16, et le même
 * posé entier dans un cadre 1080 × 1920. Rien ne dépense : tout vient du figé.
 *
 *   ASSETS_PREVIEW=1 npm run dev                        # un terminal
 *   npm run assets:videos                               # un autre : les huit
 *   npm run assets:videos -- --sujets langues-fr        # une seule
 */
async function main(): Promise<void> {
  const rang = process.argv.indexOf("--sujets");
  const cles = rang === -1 ? null : (process.argv[rang + 1] ?? "").split(",");
  const sujets = cles ? cles.map((cle) => sujetDeCle(cle.trim())) : SUJETS;
  const navigateur = await ouvrirLeNavigateur();

  console.info(`Sortie : ${DOSSIER_DE_SORTIE}`);

  try {
    for (const sujet of sujets) {
      resemerLeCompte([sujet.cle], true);
      await prisma.userSettings.update({
        where: { userId: ID_DE_DEMONSTRATION },
        data: { langue: sujet.langue },
      });

      const depot = (await depotsDeDemo()).find((candidat) => candidat.cle === sujet.cle);

      if (!depot) throw new Error(`${sujet.cle} : aucun dépôt seedé.`);

      const { fichiers, secondes } = await enregistrer(navigateur, {
        sujet,
        ecran: "parcours",
        deroule: parcours(sujet, depot.id),
      });

      console.info(`${fichiers.join(", ")} : ${secondes.toFixed(1)} s`);
    }

    console.info("Vidéos terminées.");
  } finally {
    await navigateur.close();
    // Le compte reprend tout le figé, en français.
    resemerLeCompte();
    await prisma.$disconnect();
  }
}

main().catch((erreur: unknown) => {
  console.error("Les vidéos ont échoué.", erreur);
  process.exitCode = 1;
});
