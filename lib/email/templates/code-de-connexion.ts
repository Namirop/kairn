import type { Langue } from "@/lib/db/types";
import { textesDEmail } from "../traduction";
import { feuille, note, paragraphe, titre } from "./blocs";
import { PALETTE, SANS, envelopper, type EmailRendu } from "./gabarit";

/**
 * Un code, pas un lien : un lien s'ouvre dans le navigateur, jamais dans l'app
 * installée. « code » précède les chiffres : iOS et Android s'y fient pour le
 * proposer au clavier. Espacés à l'œil, d'un bloc à la sélection.
 */

export type CodeDeConnexionPayload = {
  code: string;
  minutes: number;
};

export function composerLeCodeDeConnexion(
  { code, minutes }: CodeDeConnexionPayload,
  langue: Langue,
): EmailRendu {
  const t = textesDEmail(langue);

  // i18n-ignore — balisage HTML ; ses textes viennent de t().
  const chiffres = `<div style="font-family:${SANS};font-size:44px;line-height:48px;font-weight:700;letter-spacing:0.12em;text-indent:0.12em;color:${PALETTE["stone-900"]};">${code}</div>`;

  const corps = [
    titre(t("code.intro")),
    feuille(chiffres, { centre: true }),
    paragraphe(t("code.retape", { minutes })),
    note(t("code.ignore")),
  ].join("\n");

  return {
    subject: t("code.sujet", { code }),
    html: envelopper({
      preentete: t("code.preheader", { code }),
      corps,
      // Ni désinscription ni raison : il vient d'être demandé.
      langue,
    }),
    text: `${t("code.intro")}\n\n${t("code.ligneCode", { code })}\n\n${t("code.retape", { minutes })}\n${t("code.ignoreCourt")}`,
  };
}
