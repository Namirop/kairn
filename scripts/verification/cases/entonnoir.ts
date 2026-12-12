import { lireLEntonnoir } from "@/lib/db/administration-entonnoir";
import { compterUnPassage } from "@/lib/db/arrivees";
import { prisma } from "@/lib/db/client";
import { jourEnDateUtc, jourLocal } from "@/lib/domain/jour-local";
import { noter } from "./journal";

const VISITES_SIMULTANEES = 20;

/**
 * Les totaux par canal, éprouvés contre la base : l'incrément est du SQL écrit à
 * la main, et une course y perdrait des visites sans erreur. `maintenant` est
 * antérieur à la mesure : effacer ce jour-là n'emporte aucun vrai total.
 */
export async function casEntonnoirCompte(maintenant: Date): Promise<void> {
  const jour = jourLocal(maintenant, "UTC");
  const effacer = () =>
    prisma.arriveeQuotidienne.deleteMany({ where: { jour: jourEnDateUtc(jour) } });

  await effacer();

  try {
    await Promise.all(
      Array.from({ length: VISITES_SIMULTANEES }, () =>
        compterUnPassage("ig-en", "visites", maintenant),
      ),
    );
    await compterUnPassage("ig-en", "essais", maintenant);
    await compterUnPassage("direct", "inscriptions", maintenant);

    const lignes = await lireLEntonnoir(maintenant, 7);
    const igEn = lignes.find((ligne) => ligne.arrivee === "ig-en");
    const direct = lignes.find((ligne) => ligne.arrivee === "direct");

    noter(
      "Entonnoir — des visites simultanées sont toutes comptées",
      igEn?.visites === VISITES_SIMULTANEES,
      `${igEn?.visites ?? 0} sur ${VISITES_SIMULTANEES}`,
    );

    noter(
      "Entonnoir — chaque étape augmente sa colonne, sur la ligne de son canal",
      igEn?.essais === 1 &&
        igEn.inscriptions === 0 &&
        direct?.inscriptions === 1 &&
        direct.visites === 0,
      JSON.stringify([igEn, direct]),
    );

    noter(
      "Entonnoir — la grille commence au premier jour mesuré",
      lignes.length === 5 && lignes.every((ligne) => ligne.jour === jour),
      `${lignes.length} ligne(s)`,
    );
  } finally {
    await effacer();
  }
}
