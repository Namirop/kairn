import "dotenv/config";
import { appliquerCapDuBanc } from "@/scripts/evaluation/cap-du-banc";

appliquerCapDuBanc();

/**
 * Fige les vraies sorties du pipeline pour les sujets de démonstration.
 *
 * Réutilise `evaluerDepot` du banc (même chaîne, via `callAI`) et n'écrit rien
 * dans les tables de l'application. Le résultat va dans un figé d'assets
 * versionné : le seed et les captures ne repayent jamais.
 *
 * Seul script d'assets qui dépense. Il exige `MOCK_AI=false` et
 * `AI_ENABLED=true`, plafonne les appels par `BANC_DAILY_CALL_CAP`, annonce son
 * plan, et ne part qu'à `--emettre` :
 *
 *   BANC_DAILY_CALL_CAP=60 MOCK_AI=false npm run assets:figer               # le plan
 *   BANC_DAILY_CALL_CAP=60 MOCK_AI=false npm run assets:figer -- --emettre  # la dépense
 *
 * Seuls les sujets absents du figé, ou dont le texte a changé, partent ;
 * `--refaire` réextrait tous les sujets même déjà figés. La dépense s'arrête
 * entre deux sujets dès qu'elle atteint `ASSETS_PLAFOND_USD` (3 $ par défaut).
 */

/** Mesuré au figé du 28/09/2026 : 42 appels pour 8 sujets, 0,89 $. Arrondi au-dessus. */
const COUT_ESTIME_PAR_SUJET_USD = 0.2;
const PLAFOND_USD = Number(process.env.ASSETS_PLAFOND_USD ?? "3");

function refuser(motif: string): never {
  console.error(`Le figé ne démarre pas : ${motif}`);
  process.exit(1);
}

async function main(): Promise<void> {
  if (process.env.MOCK_AI !== "false") {
    refuser("il consomme de vrais appels ; il exige MOCK_AI=false explicitement.");
  }

  if (process.env.AI_ENABLED !== "true") {
    refuser("les appels au modèle sont coupés (AI_ENABLED=false).");
  }

  const { SUJETS, ordreDuSujet } = await import("@/scripts/assets/sujets");
  const { evaluerDepot } = await import("@/scripts/evaluation/execution");
  const { lireFigeDAssets, ecrireFigeDAssets, depuisDepotEvalue, couvertureDesFormats } =
    await import("@/scripts/assets/fige");
  const { sommerLesAppels } = await import("@/lib/db/registre-des-appels");
  const { lireReservationsDuJour } = await import("@/lib/db/ai-quota");

  const refaire = process.argv.includes("--refaire");
  const textes = new Map(SUJETS.map((sujet) => [sujet.cle, sujet.depot.texte]));
  // Un sujet retiré de la liste quitte aussi le figé ; un sujet réécrit est réextrait.
  const existants = refaire
    ? []
    : lireFigeDAssets().filter((depot) => textes.get(depot.cle) === depot.texte);
  const dejaFige = new Set(existants.map((depot) => depot.cle));
  const aFaire = SUJETS.filter((sujet) => refaire || !dejaFige.has(sujet.cle));

  console.info(
    `Sujets : ${SUJETS.length} au total, ${aFaire.length} à extraire` +
      (existants.length > 0 ? `, ${existants.length} réutilisés du figé.` : "."),
  );
  console.info(`Modèle : ${process.env.AI_MODEL}, ${process.env.AI_MAX_TOKENS} tokens de sortie.`);
  console.info(
    `Plafond du jour : ${await lireReservationsDuJour()}/${process.env.AI_DAILY_CALL_CAP} déjà réservés.`,
  );

  if (aFaire.length === 0) {
    console.info("\nRien à extraire : le figé couvre déjà tous les sujets.");
    return;
  }

  const estimation = aFaire.length * COUT_ESTIME_PAR_SUJET_USD;
  console.info(
    `Coût estimé : ${estimation.toFixed(2)} $ (${COUT_ESTIME_PAR_SUJET_USD} $ par sujet), plafond ${PLAFOND_USD} $.`,
  );

  if (estimation > PLAFOND_USD) {
    refuser(`l'estimation dépasse le plafond (ASSETS_PLAFOND_USD=${PLAFOND_USD}).`);
  }

  if (!process.argv.includes("--emettre")) {
    console.info(`\nÀ extraire : ${aFaire.map((sujet) => sujet.cle).join(", ")}.`);
    console.info("Rien n'a été émis. Relance avec --emettre pour dépenser.");
    return;
  }

  const debut = new Date();
  const parCle = new Map(existants.map((depot) => [depot.cle, depot]));

  for (const sujet of aFaire) {
    const depense = Number((await sommerLesAppels(debut)).costUsd);

    if (depense >= PLAFOND_USD) {
      console.warn(
        `Plafond atteint (${depense.toFixed(4)} $) : ${sujet.cle} et la suite attendent.`,
      );
      break;
    }

    console.info(`… ${sujet.cle}`);
    const evalue = await evaluerDepot(sujet.depot);
    parCle.set(
      sujet.cle,
      depuisDepotEvalue(evalue, {
        cle: sujet.cle,
        titre: sujet.titre,
        estImage: false,
      }),
    );
  }

  const depots = [...parCle.values()].sort((a, b) => ordreDuSujet(a.cle) - ordreDuSujet(b.cle));
  const chemin = ecrireFigeDAssets(depots, process.env.AI_MODEL ?? "inconnu");
  const total = await sommerLesAppels(debut);

  console.info(`\n${total.calls} appels, ${Number(total.costUsd).toFixed(4)} $.`);
  console.info(`Figé écrit dans ${chemin}`);

  const couverture = couvertureDesFormats(depots);
  console.info(`Couverture des formats : ${JSON.stringify(couverture)}`);

  const manquants = ["MCQ", "TRUE_FALSE", "CLOZE"].filter((format) => !couverture[format]);
  if (manquants.length > 0) {
    console.warn(
      `⚠ Formats absents du figé : ${manquants.join(", ")}. Cure les textes ou relance --refaire.`,
    );
  }
}

main()
  .catch((erreur: unknown) => {
    console.error("Le figé s'est interrompu.", erreur);
    process.exitCode = 1;
  })
  .finally(async () => {
    const { prisma } = await import("@/lib/db/client");
    await prisma.$disconnect();
  });
