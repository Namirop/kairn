import { TROU } from "./reponse-cloze";

/**
 * Une phrase à trou découpée autour de ses trous, chacun avec les signes qu'une
 * espace insécable lui attache (« ___ »). Le trou vide se dessine en bloc, et un
 * navigateur coupe la ligne au bord d'un bloc même contre une espace insécable :
 * l'écran doit donc tenir les trois ensemble.
 */
export type MorceauDePhrase =
  { type: "texte"; texte: string } | { type: "trou"; avant: string; apres: string };

/** Les signes d'avant s'arrêtent à une espace sécable ; un souligné serait un autre trou. */
const TROU_ET_SES_SIGNES = new RegExp(`((?:[^\\s_]+\\u00A0)?)${TROU}((?:\\u00A0[^\\s_]+)*)`, "g");

export function morceauxAutourDuTrou(phrase: string): MorceauDePhrase[] {
  const morceaux: MorceauDePhrase[] = [];
  let curseur = 0;

  for (const trouve of phrase.matchAll(TROU_ET_SES_SIGNES)) {
    if (trouve.index > curseur) {
      morceaux.push({ type: "texte", texte: phrase.slice(curseur, trouve.index) });
    }

    morceaux.push({ type: "trou", avant: trouve[1] ?? "", apres: trouve[2] ?? "" });
    curseur = trouve.index + trouve[0].length;
  }

  if (curseur < phrase.length) morceaux.push({ type: "texte", texte: phrase.slice(curseur) });

  return morceaux;
}
