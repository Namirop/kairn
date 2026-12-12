import { prisma } from "@/lib/db/client";
import type { Arrivee } from "@/lib/domain/arrivee";
import { jourLocal } from "@/lib/domain/jour-local";

/** Une étape de l'entonnoir, du nom de sa colonne. */
export type EtapeDArrivee = "visites" | "essais" | "inscriptions";

/**
 * Plus un, sur la ligne du jour UTC et du canal, sans rien écrire sur qui est
 * passé. Incrément en une instruction : lu puis écrit, un compteur perd des
 * passages simultanés. Rien ne lève : un essai ou une inscription n'échoue pas
 * pour une mesure. Rend faux si le passage n'a pas pu être compté.
 */
export async function compterUnPassage(
  arrivee: Arrivee,
  etape: EtapeDArrivee,
  maintenant: Date = new Date(),
): Promise<boolean> {
  const un = (colonne: EtapeDArrivee) => (colonne === etape ? 1 : 0);

  try {
    await prisma.$executeRaw`
      INSERT INTO "ArriveeQuotidienne" ("jour", "arrivee", "visites", "essais", "inscriptions")
      VALUES (
        ${jourLocal(maintenant, "UTC")}::date, ${arrivee},
        ${un("visites")}, ${un("essais")}, ${un("inscriptions")}
      )
      ON CONFLICT ("jour", "arrivee") DO UPDATE SET
        "visites" = "ArriveeQuotidienne"."visites" + EXCLUDED."visites",
        "essais" = "ArriveeQuotidienne"."essais" + EXCLUDED."essais",
        "inscriptions" = "ArriveeQuotidienne"."inscriptions" + EXCLUDED."inscriptions"
    `;

    return true;
  } catch (erreur) {
    console.error(`Le passage « ${etape} » du canal ${arrivee} n'a pas été compté.`, erreur);

    return false;
  }
}
