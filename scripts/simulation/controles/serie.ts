import { jourLocal } from "@/lib/domain/jour-local";
import type { Anomalie } from "../anomalies";
import { estRevisable, type EtatEnBase } from "../etat-en-base";
import type { Livre } from "../livre";

/**
 * La série telle que la règle du produit l'énonce, sans en reprendre le code :
 * un jour sauté la casse si un concept attendait ce jour-là. Un contrôle calqué
 * sur le code trouverait normal tout ce que le code fait.
 */
export function serieAttendue(
  etat: EtatEnBase,
  livre: Livre,
  maintenant: Date,
  fuseau: string,
): number {
  const jour = jourLocal(maintenant, fuseau);
  const perdue =
    livre.joursSautes(jour) > 0 &&
    etat.concepts.some(
      (concept) =>
        estRevisable(concept) &&
        concept.state !== "ARCHIVED" &&
        jourLocal(concept.due, fuseau) < jour,
    );

  return perdue ? 0 : livre.serie;
}

export function controlerLaSerieAffichee(affichee: number, attendue: number): Anomalie[] {
  return affichee === attendue
    ? []
    : [
        {
          gravite: "grave",
          regle: "La série affichée est celle qui court encore",
          sujet: "série",
          detail: `${affichee} affichés au lieu de ${attendue}`,
        },
      ];
}
