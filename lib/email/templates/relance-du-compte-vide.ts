import type { Langue } from "@/lib/db/types";
import { textesDEmail } from "../traduction";
import { bouton, paragraphe, titre } from "./blocs";
import { envelopper, type EmailRendu } from "./gabarit";

/**
 * Constate sans reprocher : souvent on n'a pas vu quoi déposer, d'où des
 * exemples ordinaires. Ni compteur ni série : à zéro, ils diraient « en retard ».
 */

export type RelanceDuCompteVidePayload = Record<string, never>;

export function composerLaRelanceDuCompteVide(
  _payload: RelanceDuCompteVidePayload,
  liens: { lienDeDepot: string; lienDeDesinscription: string },
  langue: Langue,
): EmailRendu {
  const t = textesDEmail(langue);
  const subject = t("relance.sujet");

  const corps = [
    titre(t("relance.titre")),
    paragraphe(t("relance.exemples")),
    paragraphe(t("relance.retour"), 28),
    bouton(liens.lienDeDepot, t("commun.deposer")),
  ].join("\n");

  const text = [
    t("relance.titre"),
    t("relance.exemples"),
    t("relance.retour"),
    t("commun.geste", { libelle: t("commun.deposer"), url: liens.lienDeDepot }),
    t("commun.nePlusRecevoirEmails", { url: liens.lienDeDesinscription }),
  ].join("\n\n");

  return {
    subject,
    html: envelopper({
      preentete: t("relance.preheader"),
      corps,
      lienDeDesinscription: liens.lienDeDesinscription,
      raisonDeLEnvoi: t("relance.raison"),
      langue,
    }),
    text,
  };
}
