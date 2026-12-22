import type { Langue } from "@/lib/db/types";
import { textesDEmail } from "../traduction";
import { bouton, serie, titreChiffre } from "./blocs";
import { envelopper, type EmailRendu } from "./gabarit";

/**
 * Énonce ce qui attend, ne motive pas. Pas de version « rien à revoir » : elle
 * apprendrait à ne plus ouvrir et abîmerait la remise des suivants.
 */

export type RappelQuotidienPayload = {
  /** Au moins un : à zéro, rien ne part. */
  dus: number;
  currentStreak: number;
};

export function composerLeRappelQuotidien(
  payload: RappelQuotidienPayload,
  liens: { lienDeSession: string; lienDeDesinscription: string },
  langue: Langue,
): EmailRendu {
  const t = textesDEmail(langue);
  const { dus, currentStreak } = payload;
  const subject = t("rappel.sujet", { nombre: dus });
  const echeance = t("rappel.echeance", { nombre: dus });

  const enCours =
    currentStreak > 0
      ? `${currentStreak} ${t("commun.uniteDeSerie", { nombre: currentStreak })}`
      : null;

  const corps = [
    titreChiffre(dus, echeance),
    ...(enCours ? [serie(enCours)] : []),
    bouton(liens.lienDeSession, t("commun.commencer")),
  ].join("\n");

  const text = [
    `${dus} ${echeance}`,
    ...(enCours ? [`${enCours}.`] : []),
    t("commun.geste", { libelle: t("commun.commencer"), url: liens.lienDeSession }),
    t("rappel.nePlusRecevoir", { url: liens.lienDeDesinscription }),
  ].join("\n\n");

  return {
    subject,
    html: envelopper({
      preentete: subject,
      corps,
      lienDeDesinscription: liens.lienDeDesinscription,
      langue,
    }),
    text,
  };
}
