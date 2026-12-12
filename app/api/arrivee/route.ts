import { NextResponse } from "next/server";
import { marquerLaVisiteComptee, visiteACompter } from "@/lib/auth/arrivee";
import { compterUnPassage } from "@/lib/db/arrivees";

/**
 * Une visite de plus pour le canal du cookie, une fois par visiteur. Une route
 * et non le proxy, qui n'a pas la base, ni le rendu de la page, que les robots
 * déclenchent aussi sans exécuter de script.
 *
 * Publique et sans corps à valider : le canal vient d'une liste fermée, donc un
 * cookie forgé gonfle au pire un total, cinq lignes par jour au plus.
 */
export async function POST() {
  const arrivee = await visiteACompter();

  if (arrivee && (await compterUnPassage(arrivee, "visites"))) {
    await marquerLaVisiteComptee(arrivee);
  }

  return new NextResponse(null, { status: 204 });
}
