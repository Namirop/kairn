import { prisma } from "@/lib/db/client";
import { arriveeReconnue } from "@/lib/domain/arrivee";
import { grilleDesArrivees, type LigneDEntonnoir } from "@/lib/domain/entonnoir";
import { debutDuJourUtc, ilYA } from "@/lib/domain/fenetre-utc";
import { jourLocal } from "@/lib/domain/jour-local";

/**
 * Les `jours` derniers jours UTC, aujourd'hui compris. La grille commence au
 * plus tôt au premier jour mesuré : avant lui, des zéros diraient « personne »
 * là où rien n'était compté. Vide tant que rien ne l'a été.
 */
export async function lireLEntonnoir(maintenant: Date, jours: number): Promise<LigneDEntonnoir[]> {
  const debut = debutDuJourUtc(ilYA(maintenant, jours - 1));

  const [premierMesure, trouvees] = await Promise.all([
    prisma.arriveeQuotidienne.findFirst({ orderBy: { jour: "asc" }, select: { jour: true } }),
    prisma.arriveeQuotidienne.findMany({ where: { jour: { gte: debut } } }),
  ]);

  if (!premierMesure) return [];

  const lignes = trouvees.flatMap((ligne) => {
    const arrivee = arriveeReconnue(ligne.arrivee);

    return arrivee ? [{ ...ligne, arrivee, jour: jourLocal(ligne.jour, "UTC") }] : [];
  });
  const premier = premierMesure.jour > debut ? premierMesure.jour : debut;

  return grilleDesArrivees(lignes, jourLocal(premier, "UTC"), jourLocal(maintenant, "UTC"));
}
