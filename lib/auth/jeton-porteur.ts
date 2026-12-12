import { timingSafeEqual } from "node:crypto";

/** Pour les routes lues par une machine, sans session : `Authorization: Bearer`. */

/** En temps constant : la durée de la réponse ne dit pas combien de signes sont justes. */
function egales(a: string, b: string): boolean {
  const gauche = Buffer.from(a);
  const droite = Buffer.from(b);

  if (gauche.length !== droite.length) return false;

  return timingSafeEqual(gauche, droite);
}

/** `variable` absente de l'environnement : tout est refusé, un oubli ferme la porte. */
export function porteLeJeton(requete: Request, variable: string): boolean {
  const secret = process.env[variable];

  if (!secret) {
    console.error(`${variable} est absent : toute requête à cette route est refusée.`);
    return false;
  }

  const entete = requete.headers.get("authorization");

  return entete !== null && egales(entete, `Bearer ${secret}`);
}
