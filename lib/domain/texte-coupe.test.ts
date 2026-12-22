import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { codeJamaisReferme, estCoupe } from "./texte-coupe";

describe("estCoupe", () => {
  /** Le cas signalé en production le 13/12. */
  it("reconnaît un appel arrêté sur son guillemet", () => {
    expect(estCoupe("Un programme exécute `writeFileSync(")).toBe(true);
    expect(estCoupe("Un programme exécute `writeFileSync( ")).toBe(true);
    expect(estCoupe("Un programme exécute writeFileSync(")).toBe(true);
  });

  it("reconnaît une phrase arrêtée avant une citation", () => {
    expect(estCoupe("Que veut dire le mot ")).toBe(true);
    expect(estCoupe("Dans `const nom = ")).toBe(true);
    expect(estCoupe("Que désigne l'expression «")).toBe(true);
  });

  it("laisse passer une phrase achevée", () => {
    expect(estCoupe("Que fait `at(-1)` ?")).toBe(false);
    expect(estCoupe("Que fait `at(-1)` ? ")).toBe(false);
    expect(estCoupe("Le port par défaut est :")).toBe(false);
    expect(estCoupe("overtraining")).toBe(false);
    expect(estCoupe("8 à 12")).toBe(false);
  });

  it("laisse passer du code posé sous la question", () => {
    expect(estCoupe("Que renvoie ce code ?\n\nconst a = [1];\na.at(-1);\n")).toBe(false);
    expect(estCoupe("Que renvoie ce code ?\n```js\na.at(-1)\n```")).toBe(false);
    expect(estCoupe("Que renvoie ce code ?\na\n")).toBe(false);
  });

  /** Demander ce qui manque à un code incomplet est une question légitime. */
  it("laisse passer un code incomplet montré exprès", () => {
    expect(estCoupe("Que manque-t-il à `if (x` ?")).toBe(false);
    expect(estCoupe("Pourquoi ce code échoue-t-il ?\nconsole.log('a'")).toBe(false);
    expect(estCoupe("Que manque-t-il ici ?\nif (x) {")).toBe(false);
  });

  it("laisse passer une phrase qui parle de l'accent grave", () => {
    expect(estCoupe("À quoi sert le caractère ` en JavaScript ?")).toBe(false);
  });

  it("n'accuse jamais une phrase achevée, quel que soit son contenu", () => {
    fc.assert(
      fc.property(fc.string(), fc.constantFrom(".", "?", "!", "…"), (debut, fin) => {
        expect(estCoupe(debut + fin)).toBe(false);
      }),
    );
  });

  it("voit la coupure au premier guillemet, où que soit l'appel dans la phrase", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-zé ]{0,40}$/), (debut) => {
        const entier = `${debut}\`ouvrir("fichier.txt")\` renvoie quoi ?`;

        expect(estCoupe(entier)).toBe(false);
        expect(estCoupe(entier.slice(0, entier.indexOf('"')))).toBe(true);
      }),
    );
  });
});

describe("codeJamaisReferme", () => {
  it("ne regarde que l'accent grave", () => {
    expect(codeJamaisReferme("`ouvrir(")).toBe(true);
    expect(codeJamaisReferme("ouvrir(")).toBe(false);
    expect(codeJamaisReferme("`ouvrir(`")).toBe(false);
  });
});
