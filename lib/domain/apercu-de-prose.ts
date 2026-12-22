import { blocsDeTexte } from "./blocs-de-texte";
import { type ElementDeProse, elementsDeProse } from "./structure-de-prose";
import { segmentsEnGras } from "./texte-en-gras";

/**
 * L'aperçu de deux lignes d'un dépôt dans la liste : structure mise à plat,
 * marques retirées. Les accents graves survivent exprès, le rendu relève le code.
 */

const SEPARATEUR = " · ";

/** Assez pour remplir deux lignes même si les marques en mangent la moitié. */
const PREFIXE = 1200;

function sansGras(texte: string): string {
  return segmentsEnGras(texte)
    .map((segment) => segment.texte)
    .join("");
}

/** Un élément ramené à ses mots, dans l'ordre où on les lirait. */
function aPlat(element: ElementDeProse): string {
  if (element.type === "liste") return element.entrees.join(SEPARATEUR);

  if (element.type === "tableau") {
    return [...element.entetes, ...element.lignes.flat()].filter(Boolean).join(SEPARATEUR);
  }

  return element.texte;
}

/**
 * Coupé entre deux mots, et la coupe se dit : « pour qu'ell » se lit comme un
 * bug. Rien ne reste ouvert en fin d'extrait, ni guillemet ni accent grave. Un
 * mot plus long que la place, une adresse, se coupe quand même.
 */
function couper(texte: string, longueur: number): string {
  if (texte.length <= longueur) return texte;

  const place = texte.slice(0, Math.max(0, longueur - 1));
  const espace = texte[place.length] === " " ? place.length : place.lastIndexOf(" ");
  const mots = espace > 0 ? place.slice(0, espace) : place;
  const code = mots.split("`").length % 2 === 0 ? mots.lastIndexOf("`") : mots.length;

  return `${mots.slice(0, code).replace(/[\s·«“"([,;:—–-]+$/, "")}…`;
}

export function apercuDeProse(texte: string, longueur: number): string {
  const morceaux = blocsDeTexte(texte.slice(0, PREFIXE)).flatMap((bloc) =>
    // Un extrait cité garde ses mots mais perd ses lignes.
    bloc.type === "code" ? [bloc.texte] : elementsDeProse(bloc.texte).map(aPlat),
  );

  return couper(sansGras(morceaux.join(SEPARATEUR)).replace(/\s+/g, " ").trim(), longueur);
}

/**
 * La tête d'un aperçu, son premier bloc, qu'une feuille de dépôt affiche comme
 * un titre, et la suite. Un aperçu d'un seul bloc n'a pas de suite.
 */
export function teteDApercu(apercu: string): { tete: string; suite: string } {
  const [tete = "", ...suite] = apercu.split(SEPARATEUR);

  return { tete: tete.trim(), suite: suite.join(SEPARATEUR).trim() };
}
