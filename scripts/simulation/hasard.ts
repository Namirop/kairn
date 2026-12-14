import os from "node:os";
import { tirageDe } from "@/lib/domain/tirage-deterministe";

/** Tout ce que la simulation tire au sort vient de sa graine. */
export type Tirage = () => number;

/**
 * À appeler avant de charger Prisma. Les identifiants (cuid) sont faits de
 * l'heure, d'un compteur, du numéro de processus, du nom de la machine et de
 * `Math.random` ; l'application s'en sert pour départager ses tris et mélanger
 * les options. Sans ces trois remplacements, une même graine donnerait deux
 * histoires différentes.
 */
export function rendreLeHasardReproductible(graine: string): void {
  Math.random = tirageDe(`${graine}:identifiants`);
  os.hostname = () => "simulation";
  Object.defineProperty(process, "pid", { value: 1 });
}

export function arrive(tirage: Tirage, probabilite: number): boolean {
  return tirage() < probabilite;
}

/** Un entier de `min` à `max`, bornes comprises. */
export function entier(tirage: Tirage, min: number, max: number): number {
  return min + Math.floor(tirage() * (max - min + 1));
}
