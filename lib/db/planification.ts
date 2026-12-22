import { Rating, type Card } from "ts-fsrs";
import { depuisLaCarte, versLaCarte, type ChampsDeCarte } from "@/lib/db/carte-fsrs";
import type { ReviewRating } from "@/lib/db/types";
import { planificateur } from "@/lib/domain/ordonnanceur-du-passage";

/**
 * Seul appel à l'ordonnanceur ; la carte stockée est celle qu'il rend. Le seed
 * (`prisma/seed/rejeu.ts`) en rejoue un sans étalement.
 */

const suivante = planificateur({ etaler: true });

const NOTES: Record<ReviewRating, Rating.Again | Rating.Hard | Rating.Good | Rating.Easy> = {
  AGAIN: Rating.Again,
  HARD: Rating.Hard,
  GOOD: Rating.Good,
  EASY: Rating.Easy,
};

export type Planification = {
  carte: ChampsDeCarte;
  /** Tels que l'algorithme les a posés. */
  intervalleJours: number;
  stabiliteAvant: number;
  stabiliteApres: number;
};

export function planifier(
  atom: ChampsDeCarte,
  note: ReviewRating,
  maintenant: Date,
): Planification {
  const avant: Card = versLaCarte(atom);
  const card = suivante(avant, maintenant, NOTES[note]);

  return {
    carte: depuisLaCarte(card),
    intervalleJours: card.scheduled_days,
    stabiliteAvant: avant.stability,
    stabiliteApres: card.stability,
  };
}
