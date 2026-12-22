// i18n-ignore-fichier — balisage HTML ; les textes arrivent en paramètre.
import { MONO, PALETTE, SANS, type Teinte } from "./gabarit";

/**
 * Les pièces qu'un email pose sur la craie du gabarit. Styles en ligne et tableaux :
 * l'ancien Outlook ignore les marges intérieures ailleurs que sur une cellule, et
 * les arrondis partout.
 *
 * Aucun bloc n'échappe son contenu : ce qui ne vient pas des textes du produit
 * passe par `echapper` chez l'appelant.
 */

/** Le bas du bloc, en pixels. Le contraste entre les écarts fait la structure. */
type Bas = 0 | 8 | 12 | 20 | 24 | 28;

export function titre(contenu: string, teinte: Teinte = "stone-900"): string {
  return `<h1 style="margin:0 0 20px;font-family:${SANS};font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.02em;color:${PALETTE[teinte]};">${contenu}</h1>`;
}

/**
 * Le nombre et sa suite forment une seule phrase, dans un seul titre : un lecteur
 * d'écran dit « 14 concepts à revoir », et le nombre ne se répète pas dessous.
 */
export function titreChiffre(
  nombre: string | number,
  suite: string,
  teinte: Teinte = "stone-900",
): string {
  // L'ancien Outlook ignore `display:block` : la coupure ne s'écrit que pour lui.
  return `<h1 style="margin:0 0 24px;font-family:${SANS};font-size:20px;line-height:28px;font-weight:700;letter-spacing:-0.01em;color:${PALETTE[teinte]};"><span style="display:block;font-size:64px;line-height:68px;letter-spacing:-0.03em;">${nombre}</span><!--[if mso]><br><![endif]--> ${suite}</h1>`;
}

export function paragraphe(contenu: string, bas: Bas = 12): string {
  return `<p style="margin:0 0 ${bas}px;font-family:${SANS};font-size:16px;line-height:25px;color:${PALETTE["stone-900"]};">${contenu}</p>`;
}

/** Ce qu'on peut ne pas lire. */
export function note(contenu: string, bas: Bas = 0): string {
  return `<p style="margin:0 0 ${bas}px;font-family:${SANS};font-size:14px;line-height:21px;color:${PALETTE["stone-500"]};">${contenu}</p>`;
}

/** La série, et elle seule, porte l'ember. */
export function serie(contenu: string): string {
  return `<p style="margin:0 0 24px;font-family:${SANS};font-size:16px;line-height:25px;font-weight:700;color:${PALETTE["ember-deep"]};">${contenu}</p>`;
}

/** Un objet posé sur la craie, comme les feuilles de l'application. */
export function feuille(
  contenu: string,
  { centre = false, bas = 24 }: { centre?: boolean; bas?: Bas } = {},
): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;margin:0 0 ${bas}px;">
<tr><td align="${centre ? "center" : "left"}" bgcolor="${PALETTE["surface-feuille"]}" style="background-color:${PALETTE["surface-feuille"]};border-radius:20px;padding:${centre ? "26px 12px" : "20px 20px"};">
${contenu}
</td></tr>
</table>`;
}

/** Une valeur technique, qui se coupe où elle peut plutôt que d'élargir la page. */
export function valeurTechnique(contenu: string): string {
  return `<div style="font-family:${MONO};font-size:15px;line-height:22px;color:${PALETTE["stone-900"]};word-break:break-word;overflow-wrap:anywhere;">${contenu}</div>`;
}

/**
 * Le galet de l'application. Le libellé reprend le mot de l'interface, le même dans
 * tout le flux. Fond et marges sont sur la cellule pour l'ancien Outlook ; le lien
 * porte la hauteur, pour que tout le galet réponde au doigt.
 */
export function bouton(href: string, libelle: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
<tr><td align="center" bgcolor="${PALETTE["stone-900"]}" style="background-color:${PALETTE["stone-900"]};border-radius:999px;mso-padding-alt:13px 28px;">
<a href="${href}" style="display:inline-block;padding:12px 28px;font-family:${SANS};font-size:16px;line-height:24px;font-weight:600;color:${PALETTE["stone-50"]};text-decoration:none;border-radius:999px;">${libelle}</a>
</td></tr>
</table>`;
}
