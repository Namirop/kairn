import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ARRIVEES } from "./arrivee";
import {
  cumulsParArrivee,
  grilleDesArrivees,
  taux,
  totalDesPassages,
  type LigneDEntonnoir,
} from "./entonnoir";

const LIGNES: LigneDEntonnoir[] = [
  { jour: "2026-12-30", arrivee: "ig-en", visites: 10, essais: 4, inscriptions: 1 },
  { jour: "2027-01-01", arrivee: "ig-en", visites: 5, essais: 1, inscriptions: 1 },
  { jour: "2027-01-01", arrivee: "direct", visites: 3, essais: 0, inscriptions: 0 },
];

const unJour = fc.integer({ min: 1, max: 28 }).map((n) => `2027-02-${String(n).padStart(2, "0")}`);
const unCompteur = fc.nat({ max: 10_000 });
const desLignes = fc.uniqueArray(
  fc.record({
    jour: unJour,
    arrivee: fc.constantFrom(...ARRIVEES),
    visites: unCompteur,
    essais: unCompteur,
    inscriptions: unCompteur,
  }),
  { selector: (ligne) => `${ligne.jour} ${ligne.arrivee}` },
);

describe("grilleDesArrivees", () => {
  it("rend chaque jour et chaque canal, zéros compris, en passant l'année", () => {
    const grille = grilleDesArrivees(LIGNES, "2026-12-30", "2027-01-01");

    expect(grille).toHaveLength(3 * ARRIVEES.length);
    expect([...new Set(grille.map((ligne) => ligne.jour))]).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ]);
    expect(grille).toContainEqual({
      jour: "2026-12-31",
      arrivee: "tt-fr",
      visites: 0,
      essais: 0,
      inscriptions: 0,
    });
  });

  it("s'écrit telle que le studio la lit, clés et ordre compris", () => {
    const [ligne] = grilleDesArrivees(
      [{ inscriptions: 1, essais: 6, visites: 41, arrivee: "tt-fr", jour: "2026-12-16" }],
      "2026-12-16",
      "2026-12-16",
    );

    expect(JSON.stringify(ligne)).toBe(
      '{"jour":"2026-12-16","arrivee":"tt-fr","visites":41,"essais":6,"inscriptions":1}',
    );
  });

  it("est vide quand la fin précède le début", () => {
    expect(grilleDesArrivees(LIGNES, "2027-01-02", "2027-01-01")).toEqual([]);
  });

  it("ne perd ni n'invente aucun passage sur la fenêtre", () => {
    fc.assert(
      fc.property(desLignes, (lignes) => {
        expect(totalDesPassages(grilleDesArrivees(lignes, "2027-02-01", "2027-02-28"))).toEqual(
          totalDesPassages(lignes),
        );
      }),
    );
  });
});

describe("cumulsParArrivee", () => {
  it("compte depuis le jour donné, inclus", () => {
    const depuisLeDebut = cumulsParArrivee(LIGNES, "2026-12-30");
    const depuisLAn = cumulsParArrivee(LIGNES, "2027-01-01");

    expect(depuisLeDebut.find((c) => c.arrivee === "ig-en")).toEqual({
      arrivee: "ig-en",
      visites: 15,
      essais: 5,
      inscriptions: 2,
    });
    expect(depuisLAn.find((c) => c.arrivee === "ig-en")?.visites).toBe(5);
  });

  it("nomme chaque canal, dans le même ordre, même sans aucune ligne", () => {
    expect(cumulsParArrivee([], "2027-01-01").map((cumul) => cumul.arrivee)).toEqual([...ARRIVEES]);
  });

  it("se répartit sans reste : la somme des canaux est le total", () => {
    fc.assert(
      fc.property(desLignes, unJour, (lignes, depuis) => {
        expect(totalDesPassages(cumulsParArrivee(lignes, depuis))).toEqual(
          totalDesPassages(lignes.filter((ligne) => ligne.jour >= depuis)),
        );
      }),
    );
  });
});

describe("taux", () => {
  it("rapporte l'arrivée au départ", () => {
    expect(taux(6, 41)).toBeCloseTo(0.146, 3);
    expect(taux(0, 41)).toBe(0);
    expect(taux(2, 1)).toBe(2);
  });

  it("n'existe pas sans départ", () => {
    expect(taux(0, 0)).toBeNull();
    expect(taux(3, 0)).toBeNull();
  });
});
