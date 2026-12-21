import { lireLAdministration, lireLesComptes } from "@/lib/db/administration";
import { prisma } from "@/lib/db/client";
import { lireLaListeDesComptes } from "@/lib/db/liste-des-comptes";
import { lireLaSerieEnCours } from "@/lib/db/serie";
import { jourEnDateUtc, jourLocal } from "@/lib/domain/jour-local";
import { noter } from "./journal";

/**
 * Les chiffres de l'écran d'administration, éprouvés contre la base : ses
 * lectures sont du SQL écrit à la main, et une colonne renommée ou un `count`
 * rendu en `BigInt` passe le typage pour ne casser qu'à l'exécution.
 */

/** Les lectures tournent et rendent des nombres, pas des chaînes ni des BigInt. */
export async function casChiffresLisibles(maintenant: Date): Promise<void> {
  const { comptes, depense, signalements } = await lireLAdministration(maintenant);

  const entiers = [
    comptes.total,
    comptes.nouveaux7j,
    comptes.actifs30j,
    comptes.seriesEnCours,
    depense.appels,
    depense.echecs,
  ];

  noter(
    "Administration — les compteurs sont des nombres finis",
    entiers.every((valeur) => typeof valeur === "number" && Number.isFinite(valeur)),
    entiers.join(", "),
  );

  noter(
    "Administration — le total des comptes couvre les inscriptions récentes",
    comptes.total >= comptes.nouveaux30j && comptes.nouveaux30j >= comptes.nouveaux7j,
    `${comptes.total} au total, ${comptes.nouveaux30j} sur 30 j, ${comptes.nouveaux7j} sur 7 j`,
  );

  noter(
    "Administration — les actifs ne dépassent jamais les comptes existants",
    comptes.actifs30j <= comptes.total && comptes.actifs7j <= comptes.actifs30j,
    `${comptes.actifs7j} sur 7 j, ${comptes.actifs30j} sur 30 j, ${comptes.total} comptes`,
  );

  noter(
    "Administration — la fenêtre de signalements tient dans le total",
    signalements.sur7j <= signalements.total,
    `${signalements.sur7j} sur 7 j, ${signalements.total} au total`,
  );

  noter(
    "Administration — la dépense est datée du jour UTC",
    depense.jour === jourLocal(maintenant, "UTC"),
    depense.jour,
  );

  noter(
    "Administration — le coût réel ne dépasse pas le coût catalogue",
    depense.coutReel === null || depense.coutReel <= depense.coutCatalogue + 1e-9,
    `catalogue ${depense.coutCatalogue.toFixed(4)} $, réel ${depense.coutReel?.toFixed(4) ?? "—"} $`,
  );
}

/**
 * Le tableau des volumes montre les jours vides (`generate_series`) : une série
 * qui les saute se lirait comme une activité continue.
 */
export async function casJoursVidesMontres(maintenant: Date): Promise<void> {
  const { volumes } = await lireLAdministration(maintenant);

  noter(
    "Administration — quatorze jours sont rendus, jours vides compris",
    volumes.length === 14,
    `${volumes.length} jour(s)`,
  );

  noter(
    "Administration — les jours vont du plus récent au plus ancien",
    volumes.every((ligne, rang) => rang === 0 || ligne.jour < volumes[rang - 1]!.jour),
    volumes.length > 0 ? `${volumes[0]?.jour} → ${volumes.at(-1)?.jour}` : "aucun",
  );

  const sansDepot = volumes.filter((ligne) => ligne.depots === 0);

  noter(
    "Administration — un jour sans dépôt n'a pas de moyenne, et pas zéro",
    sansDepot.every((ligne) => ligne.moyenne === null),
    `${sansDepot.length} jour(s) sans dépôt`,
  );
}

/**
 * La moyenne de concepts par dépôt : un dépôt fabriqué sur le jour courant, puis
 * relu, vérifie que la division porte sur les lignes du bon jour.
 */
export async function casMoyenneCalculee(userId: string, maintenant: Date): Promise<void> {
  const depot = await prisma.input.create({
    data: {
      userId,
      sourceType: "TEXT",
      rawContent: "Vérification de la moyenne de concepts par dépôt.",
      status: "READY",
      createdAt: maintenant,
      atoms: {
        create: [
          { userId, concept: "Premier concept", createdAt: maintenant },
          { userId, concept: "Second concept", createdAt: maintenant },
          { userId, concept: "Troisième concept", createdAt: maintenant },
        ],
      },
    },
    select: { id: true },
  });

  try {
    const { volumes } = await lireLAdministration(maintenant);
    const aujourdhui = volumes.find((ligne) => ligne.jour === jourLocal(maintenant, "UTC"));

    noter(
      "Administration — le jour courant compte le dépôt et ses trois concepts",
      aujourdhui !== undefined && aujourdhui.depots >= 1 && aujourdhui.concepts >= 3,
      `${aujourdhui?.depots ?? 0} dépôt(s), ${aujourdhui?.concepts ?? 0} concept(s)`,
    );

    noter(
      "Administration — la moyenne existe dès qu'il y a un dépôt",
      aujourdhui?.moyenne !== null && aujourdhui?.moyenne !== undefined,
      aujourdhui?.moyenne?.toFixed(1) ?? "—",
    );
  } finally {
    await prisma.input.delete({ where: { id: depot.id } });
  }
}

const SERIE_PERDUE = "verification-serie-perdue";
const SERIE_TENUE = "verification-serie-tenue";

/** Trop longue pour être vraie : elle serait la plus longue si elle comptait encore. */
const LONGUEUR_PERDUE = 100_000;

/**
 * Deux comptes absents depuis le même jour. Un concept attendait le premier
 * pendant le trou, rien n'attendait le second avant aujourd'hui.
 */
export async function casSeriesPerduesEcartees(maintenant: Date): Promise<void> {
  const ids = [SERIE_PERDUE, SERIE_TENUE];
  const ilYAJours = (jours: number) => new Date(maintenant.getTime() - jours * 24 * 60 * 60 * 1000);
  const jourAbsent = jourLocal(ilYAJours(3), "Europe/Paris");
  const creer = async (id: string, currentStreak: number, due: Date) => {
    await prisma.user.create({
      data: {
        id,
        email: `${id}@cairn.test`,
        name: id,
        emailVerified: true,
        settings: { create: { timezone: "Europe/Paris" } },
        stats: { create: { currentStreak, lastReviewedOn: jourEnDateUtc(jourAbsent) } },
      },
    });
    await prisma.input.create({
      data: {
        userId: id,
        sourceType: "TEXT",
        rawContent: "Vérification des séries de l'administration.",
        status: "READY",
        atoms: {
          create: {
            userId: id,
            concept: "Concept en attente",
            due,
            variants: {
              create: {
                format: "SHORT_ANSWER",
                facet: "RECOGNITION",
                question: "Question en attente ?",
                answerKey: "Une réponse.",
              },
            },
          },
        },
      },
    });
  };

  await prisma.user.deleteMany({ where: { id: { in: ids } } });

  try {
    const avant = await lireLesComptes(maintenant);

    await creer(SERIE_PERDUE, LONGUEUR_PERDUE, ilYAJours(2));
    await creer(SERIE_TENUE, 9, maintenant);

    const apres = await lireLesComptes(maintenant);
    const inscrits = await lireLaListeDesComptes(maintenant);
    const serieDe = (id: string) => inscrits.find((compte) => compte.id === id)?.serie;

    noter(
      "Administration — seule la série encore tenue s'ajoute aux séries en cours",
      apres.seriesEnCours === avant.seriesEnCours + 1,
      `${avant.seriesEnCours} puis ${apres.seriesEnCours}`,
    );

    noter(
      "Administration — une série perdue n'est jamais la plus longue en cours",
      apres.plusLongueSerieEnCours >= 9 && apres.plusLongueSerieEnCours < LONGUEUR_PERDUE,
      `${apres.plusLongueSerieEnCours}`,
    );

    noter(
      "Administration — la liste montre la même série que le compte lui-même",
      serieDe(SERIE_PERDUE) === 0 &&
        serieDe(SERIE_TENUE) === 9 &&
        (await lireLaSerieEnCours(SERIE_PERDUE, maintenant)) === 0 &&
        (await lireLaSerieEnCours(SERIE_TENUE, maintenant)) === 9,
      `perdue ${serieDe(SERIE_PERDUE)}, tenue ${serieDe(SERIE_TENUE)}`,
    );
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
}
