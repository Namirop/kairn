import { joursEntre, jourEnDateUtc } from "@/lib/domain/jour-local";

/** Le sens inverse de `jour-local.ts` : d'une heure au mur à un instant. */

const JOUR_MS = 24 * 60 * 60 * 1000;

/** Le décalage du fuseau à cet instant, en millisecondes, positif à l'est. */
function decalage(instant: Date, fuseau: string): number {
  const parties = new Intl.DateTimeFormat("en-CA", {
    timeZone: fuseau,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const lire = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parties.find((partie) => partie.type === type)?.value ?? 0);

  return (
    Date.UTC(
      lire("year"),
      lire("month") - 1,
      lire("day"),
      lire("hour"),
      lire("minute"),
      lire("second"),
    ) - instant.getTime()
  );
}

/**
 * L'instant où il est `minutes` après minuit, à l'horloge murale de ce jour.
 * Au-delà de 1440, on passe au lendemain. Une heure sautée au printemps rend
 * l'heure d'après, une heure doublée en automne rend l'un de ses deux passages.
 */
export function instantLocal(jour: string, minutes: number, fuseau: string): Date {
  const voulu = jourEnDateUtc(jour).getTime() + minutes * 60 * 1000;
  // Deux passes : le premier décalage peut être celui d'avant le changement d'heure.
  const approche = new Date(voulu - decalage(new Date(voulu), fuseau));

  return new Date(voulu - decalage(approche, fuseau));
}

export function jourDecale(jour: string, ecart: number): string {
  return new Date(jourEnDateUtc(jour).getTime() + ecart * JOUR_MS).toISOString().slice(0, 10);
}

export function estUnJour(texte: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(texte) && joursEntre(texte, texte) === 0;
}
