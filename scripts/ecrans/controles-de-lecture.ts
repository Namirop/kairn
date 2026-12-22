import type { Constat } from "./constat";
import { estVu, fondSous, lireLaCouleur, nommer, textesAffiches } from "./lecture-du-dom";

/** Ce qui se lit et ce qui se touche. Injectées par leur texte : voir `lecture-du-dom.ts`. */

export function chercherLaSyntaxeBrute(): Constat[] {
  const motifs: [string, RegExp][] = [
    ["un accent grave", /`/],
    ["du gras non rendu", /\*\*/],
    ["une valeur technique", /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date/],
    ["un paramètre non rempli", /\{[a-zA-Z]+[,}]/],
    ["une clé de traduction", /^[a-z][A-Za-z]*(\.[a-z][A-Za-z]*){2,}$/],
    ["une entité HTML", /&(amp|lt|gt|nbsp|quot|#\d+);/],
    ["un tableau non rendu", /^\|.*\|$/],
    ["un titre non rendu", /^#{1,4} \S/],
  ];

  return textesAffiches().flatMap(({ element, texte }) => {
    if (element.closest("code, pre, kbd, samp")) return [];

    return motifs
      .filter(([, motif]) => motif.test(texte))
      .map(([quoi]) => ({
        regle: "Aucune syntaxe brute à l'écran",
        gravite: "moyenne" as const,
        ou: nommer(element),
        detail: `${quoi} dans « ${texte.slice(0, 80)} »`,
      }));
  });
}

/** AA : 4,5 pour 1, et 3 pour 1 dès qu'un texte est grand. */
export function chercherLesContrastesFaibles(): Constat[] {
  const lumiere = (canal: number) => {
    const part = canal / 255;

    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  };
  const luminance = ({ r, v, b }: { r: number; v: number; b: number }) =>
    0.2126 * lumiere(r) + 0.7152 * lumiere(v) + 0.0722 * lumiere(b);

  return textesAffiches().flatMap(({ element }) => {
    // Un bouton inactif est pâle exprès, et WCAG l'exempte.
    if (element.closest(":disabled, [aria-disabled='true']")) return [];

    const style = getComputedStyle(element);
    const encre = lireLaCouleur(style.color);
    const fond = fondSous(element);

    if (!fond || encre.a < 0.98) return [];

    const [clair = 0, sombre = 0] = [luminance(encre), luminance(fond)].sort((a, b) => b - a);
    const ratio = (clair + 0.05) / (sombre + 0.05);
    const taille = parseFloat(style.fontSize);
    const grand = taille >= 24 || (taille >= 18.66 && Number(style.fontWeight) >= 700);

    if (ratio >= (grand ? 3 : 4.5) - 0.02) return [];

    return [
      {
        regle: "Tout texte est assez contrasté",
        gravite: "moyenne" as const,
        ou: nommer(element),
        detail: `${ratio.toFixed(2)} pour 1`,
      },
    ];
  });
}

export function chercherLesCiblesTropPetites(): Constat[] {
  return (
    [...document.querySelectorAll("a, button, input, select, [role='button'], [role='switch']")]
      .filter((element) => estVu(element))
      // Un lien dans une phrase suit la hauteur de sa ligne : WCAG l'exempte.
      .filter((element) => !(element.matches("a") && element.closest("p, li, dd, td")))
      .flatMap((element) => {
        const { width, height } = element.getBoundingClientRect();

        if (width >= 24 && height >= 24) return [];

        return [
          {
            regle: "Tout ce qui se touche fait au moins 24 px",
            gravite: "mineure" as const,
            ou: nommer(element),
            detail: `${Math.round(width)} × ${Math.round(height)} px`,
          },
        ];
      })
  );
}

export function chercherLesDefautsDeStructure(): Constat[] {
  const constats: Constat[] = [];
  const signaler = (regle: string, ou: string, detail: string) =>
    constats.push({ regle, gravite: "mineure", ou, detail });

  for (const element of document.querySelectorAll("a, button")) {
    const nom =
      element.textContent?.trim() ||
      element.getAttribute("aria-label") ||
      element.getAttribute("aria-labelledby") ||
      element.querySelector("img")?.alt ||
      (element instanceof HTMLButtonElement && element.labels.length > 0);

    if (estVu(element) && !nom) signaler("Tout bouton porte un nom", nommer(element), "sans nom");
  }

  for (const image of document.images) {
    if (image.complete && image.naturalWidth === 0) {
      constats.push({
        regle: "Toute image s'affiche",
        gravite: "grave",
        ou: nommer(image),
        detail: image.currentSrc.slice(0, 100),
      });
    }
  }

  const titres = [...document.querySelectorAll("h1")].filter((titre) => estVu(titre)).length;

  if (titres !== 1) signaler("Une page a un titre et un seul", "page", `${titres} titre(s) h1`);

  return constats;
}
