import { jourLocal, jourSuivant } from "./jour-local";
import { jourOuIlRevient, type ConceptDu } from "./selection-session";

/**
 * Ce qui revient les jours qui viennent, jour civil par jour civil, à partir de
 * demain. Aujourd'hui n'y est pas : c'est le compteur du jour qui le porte.
 *
 * Le compte est celui des échéances, pas celui des sessions : un jour chargé
 * au-delà du plafond en servira moins, et le reste glissera au lendemain. Le
 * simuler supposerait qu'on fasse chaque session, ce que personne ne promet.
 */

/** Une semaine : assez pour voir venir un jour chargé, pas assez pour s'en inquiéter. */
export const JOURS_A_VENIR = 7;

export type RetourDuJour = {
  /** Jour civil de l'utilisateur, `AAAA-MM-JJ`. */
  jour: string;
  nombre: number;
};

export function retoursAVenir(
  concepts: Pick<ConceptDu, "due" | "lastReview">[],
  maintenant: Date,
  fuseau: string,
  jours: number = JOURS_A_VENIR,
): RetourDuJour[] {
  const fenetre: RetourDuJour[] = [];
  let jour = jourLocal(maintenant, fuseau);

  for (let rang = 0; rang < jours; rang += 1) {
    jour = jourSuivant(jour);
    fenetre.push({ jour, nombre: 0 });
  }

  const parJour = new Map(fenetre.map((retour) => [retour.jour, retour]));

  for (const concept of concepts) {
    const retour = parJour.get(jourOuIlRevient(concept, maintenant, fuseau));

    if (retour) retour.nombre += 1;
  }

  return fenetre;
}
