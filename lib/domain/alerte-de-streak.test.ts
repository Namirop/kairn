import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { estLHeureDeLAlerte, HEURE_DE_LALERTE, serieEnSursis } from "./alerte-de-streak";
import { heureLocale, jourEnDateUtc, jourLocal, jourSuivant } from "./jour-local";
import { unFuseau, unInstant } from "./jour-local.test";

const utc = (iso: string) => new Date(`${iso}Z`);

describe("estLHeureDeLAlerte", () => {
  it("alerte à vingt-et-une heures chez l'utilisateur", () => {
    // 21 h à Bruxelles.
    expect(
      estLHeureDeLAlerte(utc("2026-08-17T19:10:00"), {
        timezone: "Europe/Brussels",
        dailyReminderHour: 8,
      }),
    ).toBe(true);
  });

  it("ne dit rien aux autres heures", () => {
    expect(
      estLHeureDeLAlerte(utc("2026-08-17T18:10:00"), {
        timezone: "Europe/Brussels",
        dailyReminderHour: 8,
      }),
    ).toBe(false);
  });

  it("lit l'heure chez l'utilisateur et pas en UTC", () => {
    const instant = utc("2026-08-17T19:10:00");

    expect(estLHeureDeLAlerte(instant, { timezone: "Europe/Brussels", dailyReminderHour: 8 })).toBe(
      true,
    );
    expect(
      estLHeureDeLAlerte(instant, { timezone: "America/New_York", dailyReminderHour: 8 }),
    ).toBe(false);
  });

  it("se tait quand le rappel quotidien tombe déjà aussi tard", () => {
    const instant = utc("2026-08-17T19:10:00");

    for (const dailyReminderHour of [21, 22, 23]) {
      expect(estLHeureDeLAlerte(instant, { timezone: "Europe/Brussels", dailyReminderHour })).toBe(
        false,
      );
    }
  });

  it("n'alerte jamais à une autre heure locale que la sienne", () => {
    fc.assert(
      fc.property(unInstant, unFuseau, fc.integer({ min: 0, max: 20 }), (instant, fuseau, h) => {
        const alerte = estLHeureDeLAlerte(instant, { timezone: fuseau, dailyReminderHour: h });

        return alerte === (heureLocale(instant, fuseau) === HEURE_DE_LALERTE);
      }),
      { numRuns: 400 },
    );
  });
});

/** Par les étiquettes : reculer de 24 h se tromperait de jour aux changements d'heure. */
function joursAvant(jour: string, nombre: number): string {
  const date = jourEnDateUtc(jour);
  date.setUTCDate(date.getUTCDate() - nombre);

  return date.toISOString().slice(0, 10);
}

describe("serieEnSursis", () => {
  // 21 h 10 à Bruxelles, le 17.
  const maintenant = utc("2026-08-17T19:10:00");
  const bruxelles = {
    timezone: "Europe/Brussels",
    currentStreak: 12,
    echeances: [utc("2026-08-17T08:00:00")],
  };

  const uneSerie = fc.integer({ min: 1, max: 400 });
  const desEcheances = fc.array(unInstant, { maxLength: 6 });

  it("est en sursis quand le dernier passage date d'hier", () => {
    fc.assert(
      fc.property(
        unInstant,
        unFuseau,
        uneSerie,
        desEcheances,
        (instant, timezone, currentStreak, echeances) =>
          serieEnSursis(instant, {
            timezone,
            currentStreak,
            dernierJourRevise: joursAvant(jourLocal(instant, timezone), 1),
            echeances,
          }),
      ),
      { numRuns: 400 },
    );
  });

  it("n'est pas en sursis quand la journée est déjà faite", () => {
    fc.assert(
      fc.property(
        unInstant,
        unFuseau,
        uneSerie,
        desEcheances,
        (instant, timezone, currentStreak, echeances) =>
          !serieEnSursis(instant, {
            timezone,
            currentStreak,
            dernierJourRevise: jourLocal(instant, timezone),
            echeances,
          }),
      ),
      { numRuns: 400 },
    );
  });

  it("ne dure que le lendemain quand on s'arrête alors que des concepts attendent", () => {
    fc.assert(
      fc.property(
        unInstant,
        unFuseau,
        uneSerie,
        fc.integer({ min: 0, max: 15 * 24 }),
        (passage, timezone, currentStreak, heures) => {
          const plusTard = new Date(passage.getTime() + heures * 60 * 60 * 1000);
          const dernierJourRevise = jourLocal(passage, timezone);

          expect(
            serieEnSursis(plusTard, {
              timezone,
              currentStreak,
              dernierJourRevise,
              echeances: [passage],
            }),
          ).toBe(jourLocal(plusTard, timezone) === jourSuivant(dernierJourRevise));
        },
      ),
      { numRuns: 500 },
    );
  });

  it("est perdue avant-hier si un concept attendait hier", () => {
    expect(
      serieEnSursis(maintenant, {
        ...bruxelles,
        dernierJourRevise: "2026-08-15",
        echeances: [utc("2026-08-16T08:00:00")],
      }),
    ).toBe(false);
  });

  it("tient depuis avant-hier si rien n'attendait avant aujourd'hui", () => {
    expect(serieEnSursis(maintenant, { ...bruxelles, dernierJourRevise: "2026-08-15" })).toBe(true);
  });

  it("n'alerte pas qui n'a pas de série à perdre", () => {
    expect(
      serieEnSursis(maintenant, {
        ...bruxelles,
        currentStreak: 0,
        dernierJourRevise: "2026-08-16",
      }),
    ).toBe(false);
  });

  it("n'alerte jamais qui n'a jamais révisé", () => {
    expect(serieEnSursis(maintenant, { ...bruxelles, dernierJourRevise: null })).toBe(false);
  });

  it("se tait quand le dernier jour révisé est en avance sur le calendrier", () => {
    // Révisé le 18 à Auckland, puis lu depuis Los Angeles, encore le 17.
    expect(
      serieEnSursis(maintenant, {
        ...bruxelles,
        timezone: "America/Los_Angeles",
        dernierJourRevise: "2026-08-18",
      }),
    ).toBe(false);
  });

  it("bascule à minuit chez l'utilisateur, à l'est comme à l'ouest d'UTC", () => {
    const minuits = [
      // Kiritimati, UTC+14 : le 18 y commence le 17 à 10 h UTC.
      { timezone: "Pacific/Kiritimati", minuit: utc("2026-08-17T10:00:00") },
      { timezone: "Asia/Kathmandu", minuit: utc("2026-08-17T18:15:00") },
      { timezone: "America/Los_Angeles", minuit: utc("2026-08-18T07:00:00") },
      { timezone: "Pacific/Pago_Pago", minuit: utc("2026-08-18T11:00:00") },
    ];

    for (const { timezone, minuit } of minuits) {
      const compte = { ...bruxelles, timezone, echeances: [utc("2026-08-16T12:00:00")] };
      const avant = new Date(minuit.getTime() - 1000);

      // Révisé le 17 : la journée est faite, puis la suivante est à tenir.
      expect(serieEnSursis(avant, { ...compte, dernierJourRevise: "2026-08-17" })).toBe(false);
      expect(serieEnSursis(minuit, { ...compte, dernierJourRevise: "2026-08-17" })).toBe(true);
      // Révisé le 16 : encore à sauver le 17, perdue le 18.
      expect(serieEnSursis(avant, { ...compte, dernierJourRevise: "2026-08-16" })).toBe(true);
      expect(serieEnSursis(minuit, { ...compte, dernierJourRevise: "2026-08-16" })).toBe(false);
    }
  });

  it("compte des jours civils aux changements d'heure", () => {
    // 21 h 30 à Bruxelles, le soir des journées de 23 h puis de 25 h.
    const soirs = [
      { soir: utc("2026-03-29T19:30:00"), hier: "2026-03-28", avantHier: "2026-03-27" },
      { soir: utc("2026-10-25T20:30:00"), hier: "2026-10-24", avantHier: "2026-10-23" },
    ];

    for (const { soir, hier, avantHier } of soirs) {
      const compte = { ...bruxelles, echeances: [jourEnDateUtc(hier)] };

      expect(serieEnSursis(soir, { ...compte, dernierJourRevise: hier })).toBe(true);
      expect(serieEnSursis(soir, { ...compte, dernierJourRevise: avantHier })).toBe(false);
    }
  });
});
