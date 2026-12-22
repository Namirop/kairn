import path from "node:path";
import { parseArgs } from "node:util";
import { poserLEnvironnementDesEcrans } from "./environnement";
import { clonerLaDerniereSimulation } from "./base";
import { construire, demarrerLeServeur } from "./serveur";

/**
 * Ouvre l'application comme quelqu'un qui s'en sert, dans toutes ses situations et
 * sur quatre écrans, et relève ce qui se mesure : texte coupé, débordement, fond
 * qui jure, syntaxe brute, bouton sans effet, erreur. Base locale, modèle simulé,
 * aucun e-mail. Demande Docker. Rapport et captures : `scripts/ecrans/rapports/`.
 *
 *   npm run verifier:ecrans
 *   npm run verifier:ecrans -- --sans-construire --seulement=gestes
 */

const PARTIES = ["pages", "sessions", "gestes"] as const;

function lireLesOptions() {
  const { values } = parseArgs({
    options: {
      "sans-construire": { type: "boolean", default: false },
      seulement: { type: "string", default: PARTIES.join(",") },
    },
  });
  const demandees = values.seulement.split(",");
  const inconnue = demandees.find((partie) => !PARTIES.some((connue) => connue === partie));

  if (inconnue) throw new Error(`« ${inconnue} » : au choix ${PARTIES.join(", ")}.`);

  return { construit: values["sans-construire"], parties: new Set(demandees) };
}

async function main(): Promise<void> {
  const { construit, parties } = lireLesOptions();
  const depart = performance.now();
  const chrono = (quoi: string) =>
    console.log(`${Math.round((performance.now() - depart) / 1000)} s — ${quoi}`);
  const base = await clonerLaDerniereSimulation(`ecrans_${Date.now()}`);

  // Avant tout import du code applicatif, qui lit l'environnement en se chargeant.
  poserLEnvironnementDesEcrans(base.url);
  if (!construit) construire();
  chrono("application construite");

  const { preparerLesComptes } = await import("./comptes");
  const { parcourir } = await import("./parcourir");
  const { ecrireLeRapport } = await import("./rapport");

  await preparerLesComptes();
  const serveur = await demarrerLeServeur();
  chrono(`serveur prêt, base ${base.nom}`);

  try {
    const dossier = path.join("scripts", "ecrans", "rapports", String(Date.now()));
    const constats = await parcourir({ parties, dossier, chrono });
    const { chemin, graves, distincts } = ecrireLeRapport({ dossier, constats, serveur });

    chrono(`${distincts} constat(s) distinct(s), dont ${graves} grave(s). Rapport : ${chemin}`);
    process.exitCode = distincts === 0 ? 0 : 1;
  } finally {
    serveur.arreter();
  }
}

main()
  .catch((erreur: unknown) => {
    console.error("Le parcours d'écran a échoué.", erreur);
    process.exitCode = 1;
  })
  // Le client Prisma et les navigateurs garderaient le processus ouvert.
  .finally(() => process.exit());
