import type { Langue } from "@/lib/db/types";
import { LOCALE } from "@/lib/i18n/langues";
import { adresseDeLApp } from "@/lib/site/adresse-de-lapp";
import { textesDEmail } from "../traduction";
import { echapper } from "./echapper";

/**
 * Le cadre de tous les emails : un bandeau de roche qui porte la marque, et le sol
 * de craie de l'application. Les blocs qu'on y pose sont dans `blocs.ts`.
 *
 * Rien n'est peint autour de la carte : une messagerie pose déjà le message sur sa
 * propre page, et un fond y ferait un aplat large comme l'écran.
 */

/**
 * En dur : les clients mail ne lisent pas les variables CSS. Chaque valeur suit
 * `app/styles/tokens/couleurs.css`, ce que vérifie `npm run verifier:emails`.
 */
export const PALETTE = {
  "surface-roche": "#1e2b3c",
  "surface-craie": "#ebe8e1",
  "surface-feuille": "#fffefc",
  "stone-900": "#0d2236",
  "stone-500": "#345770",
  "stone-50": "#f4f9fb",
  /** L'ember du papier ne donne que 4 pour 1 sur la craie. */
  "ember-deep": "#9e4526",
  /** Sémantique : un échec n'est pas un accent. */
  alerte: "#9a3b2c",
} as const;

export type Teinte = keyof typeof PALETTE;

/**
 * `Segoe UI` d'abord : l'ancien Outlook ne lit que le premier nom, et tombe sur
 * Times s'il ne le connaît pas. Les polices du produit n'y sont pas, Gmail et
 * Outlook n'en chargent aucune.
 */
// i18n-ignore — pile de polices CSS.
export const SANS = "'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif";
// i18n-ignore — idem.
export const MONO = "Consolas,Menlo,'Roboto Mono',monospace";

const LARGEUR = 520;

/**
 * Cuit sur la roche, sans transparence : une messagerie en mode sombre repeint les
 * fonds, jamais les images. Écrit par `npm run exporter:marque`.
 */
export const LOGO = { chemin: "/marque/entete-email.png", largeur: 108, hauteur: 32 } as const;

/**
 * Pousse le début du corps hors de l'aperçu de la boîte de réception, qui sinon
 * complète le préheader avec la suite du message.
 */
const BLANC_D_APERCU = "&#847;&zwnj;&nbsp;".repeat(90);

export type EmailRendu = { subject: string; html: string; text: string };

export type ContenuDuGabarit = {
  preentete: string;
  corps: string;
  /** Absent sur un transactionnel : un `List-Unsubscribe` le rangerait avec les envois de masse. */
  lienDeDesinscription?: string;
  /** Sans lui, le pied disparaît. */
  raisonDeLEnvoi?: string;
  /** Facultative : les alertes d'exploitation n'ont qu'un lecteur, francophone. */
  langue?: Langue;
};

function pied(
  { lienDeDesinscription, raisonDeLEnvoi }: ContenuDuGabarit,
  t: ReturnType<typeof textesDEmail>,
): string {
  const raison = lienDeDesinscription
    ? `${raisonDeLEnvoi ?? t("pied.raisonParDefaut")}
<a href="${lienDeDesinscription}" style="color:${PALETTE["stone-500"]};text-decoration:underline;">${t("pied.nePlusEnRecevoir")}</a>.`
    : raisonDeLEnvoi;

  if (!raison) return "";

  return `<p style="margin:36px 0 0;font-family:${SANS};font-size:13px;line-height:20px;color:${PALETTE["stone-500"]};">${raison}</p>`;
}

export function envelopper(contenu: ContenuDuGabarit): string {
  const { preentete, corps, langue = "FR" } = contenu;
  const t = textesDEmail(langue);

  // i18n-ignore — balisage HTML ; le pied et la langue viennent de t() et de LOCALE.
  return `<!doctype html>
<html lang="${LOCALE[langue]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="x-apple-disable-message-reformatting">
<title>Kairn</title>
</head>
<body style="margin:0;padding:0;font-family:${SANS};color:${PALETTE["stone-900"]};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;mso-hide:all;">${echapper(preentete)}${BLANC_D_APERCU}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="${LARGEUR}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${LARGEUR}px;border-collapse:separate;">
<tr><td align="left" bgcolor="${PALETTE["surface-roche"]}" style="background-color:${PALETTE["surface-roche"]};border-radius:28px 28px 0 0;padding:20px 28px;">
<img src="${adresseDeLApp()}${LOGO.chemin}" width="${LOGO.largeur}" height="${LOGO.hauteur}" alt="Kairn" style="display:block;border:0;font-family:${SANS};font-size:22px;line-height:32px;font-weight:700;color:${PALETTE["stone-50"]};">
</td></tr>
<tr><td align="left" bgcolor="${PALETTE["surface-craie"]}" style="background-color:${PALETTE["surface-craie"]};border-radius:0 0 28px 28px;padding:36px 28px 32px;">
${corps}
${pied(contenu, t)}
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}
