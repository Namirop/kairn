import type { Langue } from "@/lib/db/types";
import { textesDEmail } from "../traduction";
import { bouton, paragraphe, titreChiffre } from "./blocs";
import { envelopper, type EmailRendu } from "./gabarit";

/** Constate, ne presse pas. */

export type AlerteDeStreakPayload = {
  /** Au moins une, sinon rien n'est en jeu. */
  currentStreak: number;
  /** Au moins un, sinon rien n'est jouable. */
  dus: number;
};

export function composerLAlerteDeStreak(
  { currentStreak, dus }: AlerteDeStreakPayload,
  liens: { lienDeSession: string; lienDeDesinscription: string },
  langue: Langue,
): EmailRendu {
  const t = textesDEmail(langue);
  const subject = t("serie.sujet");
  const unite = t("commun.uniteDeSerie", { nombre: currentStreak });
  const constat = t("serie.constat", { nombre: dus });

  const corps = [
    titreChiffre(currentStreak, unite, "ember-deep"),
    paragraphe(constat, 28),
    bouton(liens.lienDeSession, t("commun.commencer")),
  ].join("\n");

  const text = [
    `${currentStreak} ${unite}.`,
    constat,
    t("commun.geste", { libelle: t("commun.commencer"), url: liens.lienDeSession }),
    t("serie.nePlusRecevoir", { url: liens.lienDeDesinscription }),
  ].join("\n\n");

  return {
    subject,
    html: envelopper({
      preentete: t("serie.preheader", { serie: `${currentStreak} ${unite}` }),
      corps,
      lienDeDesinscription: liens.lienDeDesinscription,
      raisonDeLEnvoi: t("serie.raison"),
      langue,
    }),
    text,
  };
}
