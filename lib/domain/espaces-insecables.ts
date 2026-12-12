/**
 * Les espaces de la ponctuation française, rendues insécables : sécables, elles
 * laissent un « seul en fin de ligne. À l'affichage seulement, pour couvrir les
 * textes déjà en base, et sur de la prose : du code se recopie tel quel.
 *
 * Aucune espace n'est ajoutée, donc un texte anglais ressort inchangé. L'espace
 * fine (U+202F) serait la règle devant ; ? et !, mais le texte changerait de
 * chasse là où seule la coupure est en cause.
 */

const INSECABLE = " ";

/** En tête de ligne, une suite d'espaces s'efface au rendu ; insécable, elle décalerait la ligne. */
const AVANT_LE_SIGNE = /(?<![\n ]) +(?=[»:;?!])/g;
const APRES_L_OUVRANT = /(?<=«) +/g;

export function espacesInsecables(texte: string): string {
  return texte.replace(AVANT_LE_SIGNE, INSECABLE).replace(APRES_L_OUVRANT, INSECABLE);
}
