// i18n-ignore-fichier — outil de l'administrateur, qui reste en français.
import { feuille, note, valeurTechnique } from "./blocs";
import { echapper } from "./echapper";

/** Au-delà, un motif d'erreur n'est plus un indice mais une trace. */
const MOTIF_MAXIMUM = 500;

/** La journée des plafonds et des bascules se compte en UTC. */
export function heureUtc(instant: Date): string {
  return `${instant.toISOString().slice(11, 16)} UTC`;
}

export function abreger(motif: string): string {
  return motif.length > MOTIF_MAXIMUM ? `${motif.slice(0, MOTIF_MAXIMUM)}…` : motif;
}

/**
 * La légende au-dessus de sa valeur, jamais à côté : un nom de variable ne se coupe
 * pas, et deux colonnes débordent d'un téléphone.
 */
export function feuilleDeValeurs(lignes: readonly (readonly [string, string])[]): string {
  const contenu = lignes
    .map(([valeur, legende], rang) => {
      const bas = rang === lignes.length - 1 ? 0 : 14;

      return `<div style="padding:0 0 ${bas}px;">${note(echapper(legende))}${valeurTechnique(echapper(valeur))}</div>`;
    })
    .join("");

  return feuille(contenu);
}
