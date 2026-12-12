import { ARRIVEES, type Arrivee } from "./arrivee";
import { jourSuivant } from "./jour-local";

/** De la visite à l'inscription, par jour UTC et par canal. */

export type Passages = { visites: number; essais: number; inscriptions: number };

/** Les noms et leur ordre sont ceux des lignes que lit le studio : ne pas les changer seuls. */
export type LigneDEntonnoir = { jour: string; arrivee: Arrivee } & Passages;

const AUCUN: Passages = { visites: 0, essais: 0, inscriptions: 0 };

/**
 * Une ligne par jour et par canal, zéros compris, du plus ancien au plus
 * récent : un canal sans visite se lit zéro, pas « non mesuré ».
 */
export function grilleDesArrivees(
  lignes: readonly LigneDEntonnoir[],
  premierJour: string,
  dernierJour: string,
): LigneDEntonnoir[] {
  const connues = new Map(lignes.map((ligne) => [`${ligne.jour} ${ligne.arrivee}`, ligne]));
  const grille: LigneDEntonnoir[] = [];

  for (let jour = premierJour; jour <= dernierJour; jour = jourSuivant(jour)) {
    for (const arrivee of ARRIVEES) {
      const { visites, essais, inscriptions } = connues.get(`${jour} ${arrivee}`) ?? AUCUN;

      grille.push({ jour, arrivee, visites, essais, inscriptions });
    }
  }

  return grille;
}

export function totalDesPassages(lignes: readonly Passages[]): Passages {
  return lignes.reduce<Passages>(
    (total, ligne) => ({
      visites: total.visites + ligne.visites,
      essais: total.essais + ligne.essais,
      inscriptions: total.inscriptions + ligne.inscriptions,
    }),
    AUCUN,
  );
}

export type CumulDArrivee = { arrivee: Arrivee } & Passages;

/** Un cumul par canal à partir de `depuis` inclus, dans l'ordre des canaux. */
export function cumulsParArrivee(
  lignes: readonly LigneDEntonnoir[],
  depuis: string,
): CumulDArrivee[] {
  return ARRIVEES.map((arrivee) => ({
    arrivee,
    ...totalDesPassages(
      lignes.filter((ligne) => ligne.arrivee === arrivee && ligne.jour >= depuis),
    ),
  }));
}

/**
 * Nul sans départ : zéro sur zéro n'est pas un taux. Peut dépasser 1, un essai
 * d'aujourd'hui venant parfois d'une visite d'hier.
 */
export function taux(arrives: number, partis: number): number | null {
  return partis === 0 ? null : arrives / partis;
}
