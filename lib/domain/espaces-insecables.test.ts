import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { espacesInsecables } from "./espaces-insecables";

/** Un tiret bas se lit mieux qu'une espace insécable dans un échec de test. */
function lisible(texte: string): string {
  return espacesInsecables(texte).replaceAll(" ", "_");
}

describe("espacesInsecables", () => {
  it("tient les guillemets et la ponctuation double à leur mot", () => {
    expect(lisible("Que signifie le mot anglais « actually » ?")).toBe(
      "Que signifie le mot anglais «_actually_»_?",
    );
    expect(lisible("Deux cas : le premier ; le second !")).toBe(
      "Deux cas_: le premier_; le second_!",
    );
  });

  /** Un terme de code ou en gras sort de la phrase : les bords du morceau restent à tenir. */
  it("tient aussi les bords d'un morceau de phrase", () => {
    expect(lisible("Que rend « ")).toBe("Que rend «_");
    expect(lisible(" » ?")).toBe("_»_?");
  });

  it("laisse sécables les autres espaces", () => {
    expect(lisible("Il dit « oui », puis part : fin.")).toBe("Il dit «_oui_», puis part_: fin.");
  });

  it("laisse un texte anglais inchangé", () => {
    const texte = "What does “actually” mean: now, or in fact? It depends; read on!";

    expect(espacesInsecables(texte)).toBe(texte);
  });

  it("ne décale pas une ligne qui commence par des espaces", () => {
    expect(espacesInsecables("Une ligne\n  : une autre")).toBe("Une ligne\n  : une autre");
  });

  it("ne change que des espaces, et ne change plus rien la seconde fois", () => {
    const texte = fc.string({
      unit: fc.constantFrom("«", "»", ":", ";", "?", "!", " ", "\n", "a", " "),
      maxLength: 60,
    });

    fc.assert(
      fc.property(texte, (brut) => {
        const rendu = espacesInsecables(brut);

        expect(rendu.replace(/[  ]+/g, "")).toBe(brut.replace(/[  ]+/g, ""));
        expect(espacesInsecables(rendu)).toBe(rendu);
      }),
    );
  });
});
