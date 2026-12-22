/**
 * Un texte arrêté au milieu de sa phrase. Le modèle oublie parfois d'échapper un
 * guillemet droit (`writeFileSync("…`) : la chaîne JSON se ferme là, la sortie
 * reste valide et la question part en base amputée, sans qu'aucun schéma ne le voie.
 *
 * Seules comptent les traces qu'une question saine ne porte pas. Une parenthèse
 * jamais refermée n'en est pas une : on peut demander ce qui manque à un code.
 */

const FIN_DE_PHRASE = /[.?!…;]\s*$/;

/** Ce qui précède un guillemet dans une phrase ou dans un appel. */
const FINIT_SUR_UNE_OUVERTURE = /[([«“]\s*$/;
const FINIT_SUR_UNE_ESPACE = /[\p{L}\p{N},=]\s*[^\S\n]$/u;

/** Un nombre impair d'accents graves : un passage de code ouvert, jamais refermé. */
export function codeJamaisReferme(texte: string): boolean {
  const accents = texte.split("`").length - 1;

  // Une phrase achevée peut parler de l'accent grave lui-même.
  return accents % 2 === 1 && !FIN_DE_PHRASE.test(texte);
}

export function estCoupe(texte: string): boolean {
  return (
    codeJamaisReferme(texte) ||
    FINIT_SUR_UNE_OUVERTURE.test(texte) ||
    FINIT_SUR_UNE_ESPACE.test(texte)
  );
}
