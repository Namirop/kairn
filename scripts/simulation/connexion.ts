import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/db/generated/client";

/**
 * Un client à une seule connexion, posé là où `lib/db/client.ts` cherche un
 * client déjà ouvert. Avec dix, deux requêtes lancées ensemble s'écrivent dans
 * un ordre qui dépend du temps réel, et un tri qui ne départage pas ses ex æquo
 * rend alors les lignes autrement d'un lancement à l'autre.
 */
export function ouvrirUneSeuleConnexion(url: string): void {
  globalThis.cairnPrisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url, max: 1 }),
    log: ["error"],
  });
}
