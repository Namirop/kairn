import { jourLocal, heureLocale } from "./jour-local";
import { serieEnCours, type EtatDeLaSerie } from "./progression";

/** Quand une série est en sursis, et quand le dire. */

/** La journée est jouée, et il reste le temps d'une session avant minuit. */
export const HEURE_DE_LALERTE = 21;

/** Pas si le rappel quotidien tombe à cette heure ou après : il joue déjà ce rôle. */
export function estLHeureDeLAlerte(
  maintenant: Date,
  cible: { timezone: string; dailyReminderHour: number },
): boolean {
  if (cible.dailyReminderHour >= HEURE_DE_LALERTE) return false;

  return heureLocale(maintenant, cible.timezone) === HEURE_DE_LALERTE;
}

/** Encore en cours, sans passage dans la journée locale. Une série déjà perdue n'est plus à sauver. */
export function serieEnSursis(maintenant: Date, compte: EtatDeLaSerie): boolean {
  if (compte.dernierJourRevise === null) return false;
  if (compte.dernierJourRevise >= jourLocal(maintenant, compte.timezone)) return false;

  return serieEnCours(maintenant, compte) > 0;
}
