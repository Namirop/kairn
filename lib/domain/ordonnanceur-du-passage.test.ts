import fc from "fast-check";
import { createEmptyCard, Rating, type Card, type Grade } from "ts-fsrs";
import { describe, expect, it } from "vitest";
import { planificateur } from "./ordonnanceur-du-passage";

const JOUR_MS = 24 * 60 * 60 * 1000;
const DEPART = new Date("2026-01-05T08:00:00Z");
const NOTES: Grade[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];

const planifier = planificateur({ etaler: false });

/** Une session par jour au plus : une échéance à quelques minutes attend le lendemain. */
function joursAvantRetour(carte: Card, instant: Date): number {
  return Math.max(1, Math.ceil((carte.due.getTime() - instant.getTime()) / JOUR_MS));
}

/** Les attentes, en jours, d'un concept répondu dès qu'il revient. */
function attentes(notes: readonly Grade[]): number[] {
  let carte = createEmptyCard(DEPART);
  let instant = DEPART;

  return notes.map((note) => {
    carte = planifier(carte, instant, note);
    const jours = joursAvantRetour(carte, instant);

    instant = new Date(instant.getTime() + jours * JOUR_MS);
    return jours;
  });
}

const passe = fc.array(fc.constantFrom(...NOTES), { maxLength: 8 });

describe("planificateur", () => {
  it("repose demain un premier passage juste, puis l'éloigne", () => {
    expect(attentes([Rating.Good, Rating.Good, Rating.Good])).toEqual([1, 7, 32]);
  });

  it("espace un concept toujours approchant", () => {
    expect(attentes([Rating.Hard, Rating.Hard, Rating.Hard, Rating.Hard])).toEqual([1, 3, 7, 12]);
  });

  it("repose demain un concept raté, même bien su", () => {
    expect(attentes([Rating.Good, Rating.Good, Rating.Good, Rating.Again]).at(-1)).toBe(1);
  });

  it("n'enferme jamais un concept réussi quatre fois de suite dans un retour quotidien", () => {
    fc.assert(
      fc.property(
        passe,
        fc.array(fc.constantFrom<Grade>(Rating.Hard, Rating.Good, Rating.Easy), {
          minLength: 4,
          maxLength: 4,
        }),
        (avant, reussites) => {
          expect(attentes([...avant, ...reussites]).at(-1)).toBeGreaterThan(1);
        },
      ),
    );
  });

  it("n'éloigne jamais moins pour une meilleure note", () => {
    fc.assert(
      fc.property(passe, (avant) => {
        const retours = NOTES.map((note) => attentes([...avant, note]).at(-1) ?? 0);

        expect(retours).toEqual([...retours].sort((a, b) => a - b));
      }),
    );
  });
});
