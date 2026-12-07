import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { joursEntre, jourLocal } from "./jour-local";
import { unFuseau, unInstant } from "./jour-local.test";
import { retoursAVenir, JOURS_A_VENIR } from "./retours-a-venir";
import { jourOuIlRevient } from "./selection-session";

const PARIS = "Europe/Paris";
const KATMANDOU = "Asia/Kathmandu";
const LOS_ANGELES = "America/Los_Angeles";

const concept = (due: string, lastReview: string | null = null) => ({
  due: new Date(due),
  lastReview: lastReview ? new Date(lastReview) : null,
});

/** Des échéances de part et d'autre de la fenêtre, des passages jusqu'à `maintenant`. */
const unConcept = fc.record({
  due: fc.date({
    min: new Date("2026-01-01T00:00:00Z"),
    max: new Date("2026-02-15T00:00:00Z"),
    noInvalidDate: true,
  }),
  lastReview: fc.option(
    fc.date({
      min: new Date("2025-12-01T00:00:00Z"),
      max: new Date("2026-01-15T09:00:00Z"),
      noInvalidDate: true,
    }),
  ),
});

describe("retoursAVenir", () => {
  const maintenant = new Date("2026-01-15T09:00:00Z");

  it("commence demain et couvre une semaine", () => {
    const retours = retoursAVenir([], maintenant, PARIS);

    expect(retours.map((retour) => retour.jour)).toEqual([
      "2026-01-16",
      "2026-01-17",
      "2026-01-18",
      "2026-01-19",
      "2026-01-20",
      "2026-01-21",
      "2026-01-22",
    ]);
    expect(retours.every((retour) => retour.nombre === 0)).toBe(true);
  });

  it("laisse au compteur du jour ce qui est dû aujourd'hui, en retard compris", () => {
    const retours = retoursAVenir(
      [concept("2026-01-15T08:00:00Z"), concept("2026-01-10T08:00:00Z")],
      maintenant,
      PARIS,
    );

    expect(retours.reduce((total, retour) => total + retour.nombre, 0)).toBe(0);
  });

  it("compte demain un concept déjà revu aujourd'hui, même échu", () => {
    const [demain] = retoursAVenir(
      [concept("2026-01-15T09:10:00Z", "2026-01-15T08:30:00Z")],
      maintenant,
      PARIS,
    );

    expect(demain).toEqual({ jour: "2026-01-16", nombre: 1 });
  });

  it("range une échéance dans le jour civil de l'utilisateur, pas en UTC", () => {
    // 23 h 30 UTC le 17 : déjà le 18 à Katmandou, encore le 17 à Los Angeles.
    const echeance = [concept("2026-01-17T23:30:00Z")];

    expect(retoursAVenir(echeance, maintenant, KATMANDOU)[2]).toEqual({
      jour: "2026-01-18",
      nombre: 1,
    });
    expect(retoursAVenir(echeance, maintenant, LOS_ANGELES)[1]).toEqual({
      jour: "2026-01-17",
      nombre: 1,
    });
  });

  it("enjambe le passage à l'heure d'été sans perdre de jour", () => {
    // La nuit du 28 au 29 mars ne fait que 23 h à Paris.
    const avant = new Date("2026-03-27T10:00:00Z");
    const retours = retoursAVenir([concept("2026-03-30T08:00:00Z")], avant, PARIS);

    expect(retours.map((retour) => retour.jour).slice(0, 4)).toEqual([
      "2026-03-28",
      "2026-03-29",
      "2026-03-30",
      "2026-03-31",
    ]);
    expect(retours[2]?.nombre).toBe(1);
  });

  it("aligne des jours qui se suivent, à partir du lendemain, dans tout fuseau", () => {
    fc.assert(
      fc.property(unInstant, unFuseau, fc.integer({ min: 0, max: 31 }), (instant, fuseau, n) => {
        const retours = retoursAVenir([], instant, fuseau, n);
        const aujourdhui = jourLocal(instant, fuseau);

        return (
          retours.length === n &&
          retours.every((retour, rang) => joursEntre(aujourdhui, retour.jour) === rang + 1)
        );
      }),
    );
  });

  it("ne compte jamais deux fois un concept, ni un concept hors de la fenêtre", () => {
    fc.assert(
      fc.property(fc.array(unConcept, { maxLength: 40 }), unFuseau, (concepts, fuseau) => {
        const retours = retoursAVenir(concepts, maintenant, fuseau);
        const jours = new Set(retours.map((retour) => retour.jour));
        const attendus = concepts.filter((c) =>
          jours.has(jourOuIlRevient(c, maintenant, fuseau)),
        ).length;

        return retours.reduce((total, retour) => total + retour.nombre, 0) === attendus;
      }),
    );
  });

  it("tient la semaine par défaut", () => {
    expect(retoursAVenir([], maintenant, PARIS)).toHaveLength(JOURS_A_VENIR);
  });
});
