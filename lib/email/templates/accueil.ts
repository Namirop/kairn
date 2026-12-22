import type { Langue } from "@/lib/db/types";
import { textesDEmail } from "../traduction";
import { bouton, paragraphe, titre, titreChiffre } from "./blocs";
import { envelopper, type EmailRendu } from "./gabarit";

/**
 * Dit quoi faire maintenant, rien d'autre. Deux corps : un compte peut naître
 * plein quand un essai est repris ; on choisit sur ce qu'il porte, pas sur sa nouveauté.
 */

export type AccueilPayload = {
  /** Au-dessus de zéro, un essai repris : l'email pointe la session plutôt que le dépôt. */
  nombreDeConcepts: number;
};

type Textes = ReturnType<typeof textesDEmail>;

function corpsAvecConcepts(t: Textes, nombre: number, lienDeSession: string): string {
  return [
    titreChiffre(nombre, t("accueil.arrives", { nombre })),
    paragraphe(t("accueil.questions", { nombre }), 28),
    bouton(lienDeSession, t("commun.commencer")),
  ].join("\n");
}

function corpsSansConcept(t: Textes, lienDeDepot: string): string {
  return [
    titre(t("accueil.ouvert")),
    paragraphe(t("accueil.premierePierre")),
    paragraphe(t("accueil.decoupe"), 28),
    bouton(lienDeDepot, t("commun.deposer")),
  ].join("\n");
}

function texte(
  t: Textes,
  nombre: number,
  liens: { lienDeSession: string; lienDeDepot: string },
): string {
  if (nombre > 0) {
    return [
      `${nombre} ${t("accueil.arrives", { nombre })}`,
      t("accueil.questions", { nombre }),
      t("commun.geste", { libelle: t("commun.commencer"), url: liens.lienDeSession }),
    ].join("\n\n");
  }

  const paragraphes = [t("accueil.ouvert"), t("accueil.premierePierre"), t("accueil.decoupe")];

  return [
    ...paragraphes,
    t("commun.geste", { libelle: t("commun.deposer"), url: liens.lienDeDepot }),
  ].join("\n\n");
}

export function composerLAccueil(
  payload: AccueilPayload,
  liens: { lienDeSession: string; lienDeDepot: string; lienDeDesinscription: string },
  langue: Langue,
): EmailRendu {
  const t = textesDEmail(langue);
  const { nombreDeConcepts } = payload;
  const plein = nombreDeConcepts > 0;

  const subject = plein
    ? t("accueil.sujetPlein", { nombre: nombreDeConcepts })
    : t("accueil.sujetVide");

  const corps = plein
    ? corpsAvecConcepts(t, nombreDeConcepts, liens.lienDeSession)
    : corpsSansConcept(t, liens.lienDeDepot);

  return {
    subject,
    html: envelopper({
      preentete: subject,
      corps,
      lienDeDesinscription: liens.lienDeDesinscription,
      raisonDeLEnvoi: t("accueil.raison"),
      langue,
    }),
    text: `${texte(t, nombreDeConcepts, liens)}\n\n${t("commun.nePlusRecevoirEmails", { url: liens.lienDeDesinscription })}`,
  };
}
