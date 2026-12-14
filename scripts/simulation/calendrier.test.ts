import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { heureLocale, jourLocal, joursEntre } from "@/lib/domain/jour-local";
import { estUnJour, instantLocal, jourDecale } from "./calendrier";

const FUSEAUX = [
  "Europe/Paris",
  "America/New_York",
  "Australia/Sydney",
  "Asia/Kathmandu",
  "UTC",
] as const;

describe("instantLocal", () => {
  it("suit le changement d'heure européen du 25 octobre 2026", () => {
    expect(instantLocal("2026-10-24", 19 * 60, "Europe/Paris").toISOString()).toBe(
      "2026-10-24T17:00:00.000Z",
    );
    expect(instantLocal("2026-10-25", 19 * 60, "Europe/Paris").toISOString()).toBe(
      "2026-10-25T18:00:00.000Z",
    );
  });

  it("passe au lendemain au-delà de minuit", () => {
    expect(instantLocal("2026-12-01", 24 * 60 + 10, "Europe/Paris").toISOString()).toBe(
      "2026-12-01T23:10:00.000Z",
    );
  });

  it("rend une heure que `jour-local` relit, hors de la nuit des changements d'heure", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 800 }),
        fc.integer({ min: 4, max: 23 }),
        fc.constantFrom(...FUSEAUX),
        (ecart, heure, fuseau) => {
          const jour = jourDecale("2026-01-01", ecart);
          const instant = instantLocal(jour, heure * 60, fuseau);

          expect(jourLocal(instant, fuseau)).toBe(jour);
          expect(heureLocale(instant, fuseau)).toBe(heure);
        },
      ),
    );
  });
});

describe("jourDecale", () => {
  it("avance du nombre de jours demandé", () => {
    fc.assert(
      fc.property(fc.integer({ min: -1000, max: 1000 }), (ecart) => {
        expect(joursEntre("2026-10-16", jourDecale("2026-10-16", ecart))).toBe(ecart);
      }),
    );
  });
});

describe("estUnJour", () => {
  it("refuse une date qui n'existe pas", () => {
    expect(estUnJour("2026-12-14")).toBe(true);
    expect(estUnJour("2026-13-01")).toBe(false);
    expect(estUnJour("demain")).toBe(false);
  });
});
