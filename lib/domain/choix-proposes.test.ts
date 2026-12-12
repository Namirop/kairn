import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  VERDICTS,
  choixDUnVraiOuFaux,
  motsDeLaBonneOption,
  optionsEcrites,
} from "./choix-proposes";
import { tagsSansReponse } from "./tags-sans-reponse";

describe("choixDUnVraiOuFaux", () => {
  it("croit le booléen du payload avant tout", () => {
    expect(choixDUnVraiOuFaux(true, "Faux. Peu importe.")).toEqual({
      options: ["VRAI", "FAUX"],
      correctIndex: 0,
    });
    expect(choixDUnVraiOuFaux(false, "")).toEqual({ options: ["VRAI", "FAUX"], correctIndex: 1 });
  });

  it("lit la réponse quand le payload ne dit rien", () => {
    expect(choixDUnVraiOuFaux(null, "Vrai")?.correctIndex).toBe(0);
    expect(choixDUnVraiOuFaux(undefined, "Faux")?.correctIndex).toBe(1);
    expect(choixDUnVraiOuFaux(null, "True")?.correctIndex).toBe(0);
    expect(choixDUnVraiOuFaux(undefined, "False")?.correctIndex).toBe(1);
  });

  it("lit une réponse générée, qui explique après le verdict", () => {
    const answerKey =
      "Faux. Les crochets lisent une propriété dont le nom est la chaîne « -1 », qui n'existe pas.";

    expect(choixDUnVraiOuFaux(null, answerKey)?.correctIndex).toBe(1);
    expect(choixDUnVraiOuFaux(null, "False. Brackets read a property.")?.correctIndex).toBe(1);
  });

  it("ne se laisse pas arrêter par la casse, les accents ou la ponctuation", () => {
    expect(choixDUnVraiOuFaux(null, "VRAI, et voici pourquoi")?.correctIndex).toBe(0);
    expect(choixDUnVraiOuFaux(null, "  « Fàux » — en réalité…")?.correctIndex).toBe(1);
    expect(choixDUnVraiOuFaux(null, "vrai.")?.correctIndex).toBe(0);
    expect(choixDUnVraiOuFaux(null, "“TRUE” — and here is why")?.correctIndex).toBe(0);
  });

  it("rend null quand rien ne permet de trancher", () => {
    expect(choixDUnVraiOuFaux(null, "Ça dépend du contexte.")).toBeNull();
    expect(choixDUnVraiOuFaux(null, "")).toBeNull();
    expect(choixDUnVraiOuFaux("vrai", "Ça dépend.")).toBeNull();
  });

  it("ne confond pas un mot qui commence par les mêmes lettres", () => {
    expect(choixDUnVraiOuFaux(null, "Vraisemblablement, mais pas toujours.")).toBeNull();
    expect(choixDUnVraiOuFaux(null, "Fausser la mesure serait pire.")).toBeNull();
    expect(choixDUnVraiOuFaux(null, "Falsehood is not the point.")).toBeNull();
  });

  it("ne prend pas pour un verdict l'adjectif anglais qui ouvre une phrase", () => {
    expect(choixDUnVraiOuFaux(null, "True north differs from magnetic north.")).toBeNull();
    expect(choixDUnVraiOuFaux(null, "False friends look alike.")).toBeNull();
  });

  it("propose toujours les deux mêmes options, et un index qui existe", () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.boolean(), fc.constant(null), fc.string()),
        fc.string({ maxLength: 60 }),
        (attendu, answerKey) => {
          const choix = choixDUnVraiOuFaux(attendu, answerKey);

          if (!choix) return true;

          return (
            choix.options.length === VERDICTS.length &&
            choix.correctIndex >= 0 &&
            choix.correctIndex < choix.options.length
          );
        },
      ),
      { numRuns: 400 },
    );
  });
});

describe("optionsEcrites", () => {
  const anglais = { VRAI: "True", FAUX: "False" };

  it("écrit les verdicts dans la langue donnée, sans déplacer la bonne réponse", () => {
    for (const attendu of [true, false]) {
      const choix = choixDUnVraiOuFaux(attendu, "");
      const ecrites = optionsEcrites(
        { format: "TRUE_FALSE", options: choix?.options ?? null },
        anglais,
      );

      expect(ecrites).toEqual(["True", "False"]);
      expect(ecrites?.[choix?.correctIndex ?? -1]).toBe(attendu ? "True" : "False");
    }
  });

  it("laisse les options d'un QCM telles quelles, même si elles ressemblent à un verdict", () => {
    const options = ["VRAI", "FAUX", "NULL"];

    expect(optionsEcrites({ format: "MCQ", options }, anglais)).toEqual(options);
  });

  it("ne propose rien à une question sans choix", () => {
    expect(optionsEcrites({ format: "TRUE_FALSE", options: null }, anglais)).toBeNull();
    expect(optionsEcrites({ format: "CLOZE", options: null }, anglais)).toBeNull();
  });
});

describe("motsDeLaBonneOption", () => {
  it("retire l'étiquette qui dit le verdict, dans l'une ou l'autre langue", () => {
    const faux = { options: [...VERDICTS], correctIndex: 1 };
    const mots = motsDeLaBonneOption("TRUE_FALSE", faux);

    expect(tagsSansReponse(["false", "faux", "javascript", "true"], mots)).toEqual([
      "javascript",
      "true",
    ]);
  });

  it("rend la bonne option d'un QCM, et elle seule", () => {
    expect(
      motsDeLaBonneOption("MCQ", { options: ["Effet Magnus", "Portance"], correctIndex: 1 }),
    ).toEqual(["Portance"]);
  });
});
