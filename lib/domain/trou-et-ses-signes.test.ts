import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { espacesInsecables } from "./espaces-insecables";
import { TROU } from "./reponse-cloze";
import { morceauxAutourDuTrou } from "./trou-et-ses-signes";

describe("morceauxAutourDuTrou", () => {
  it("garde les guillemets avec leur trou", () => {
    const phrase = espacesInsecables(`Le mot « ${TROU} » : en fait.`);

    expect(morceauxAutourDuTrou(phrase)).toEqual([
      { type: "texte", texte: "Le mot " },
      { type: "trou", avant: "« ", apres: " » :" },
      { type: "texte", texte: " en fait." },
    ]);
  });

  it("n'attache rien à un trou entre deux espaces ordinaires", () => {
    expect(morceauxAutourDuTrou(`Un ${TROU} partiel`)).toEqual([
      { type: "texte", texte: "Un " },
      { type: "trou", avant: "", apres: "" },
      { type: "texte", texte: " partiel" },
    ]);
  });

  it("trouve chaque trou d'une phrase qui en porte deux", () => {
    const trous = morceauxAutourDuTrou(`${TROU} ${TROU}, puis fin`).filter(
      (morceau) => morceau.type === "trou",
    );

    expect(trous).toHaveLength(2);
  });

  it("ne perd aucun signe de la phrase", () => {
    const phrase = fc
      .array(fc.constantFrom(TROU, "«", "»", "?", " ", " ", "_", "mot", "\n"), {
        maxLength: 20,
      })
      .map((signes) => signes.join(""));

    fc.assert(
      fc.property(phrase, (brute) => {
        const recollee = morceauxAutourDuTrou(brute)
          .map((un) => (un.type === "trou" ? `${un.avant}${TROU}${un.apres}` : un.texte))
          .join("");

        expect(recollee).toBe(brute);
      }),
    );
  });
});
