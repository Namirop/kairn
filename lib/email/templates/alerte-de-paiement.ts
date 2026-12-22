// i18n-ignore-fichier — outil de l'administrateur, qui reste en français.
import { echapper } from "./echapper";
import { feuille, note, paragraphe, titre, valeurTechnique } from "./blocs";
import { envelopper, type EmailRendu } from "./gabarit";
import { abreger, feuilleDeValeurs, heureUtc } from "./blocs-d-alerte";

/** Sans cet email, le seul signe d'un compte payé resté gratuit serait une ligne de journal. */

export type AlerteDePaiementPayload = {
  /** « inconnu » si le corps ne s'est pas lu. */
  type: string;
  code: string;
  motif: string;
  instant: Date;
};

export function composerLAlerteDePaiement(payload: AlerteDePaiementPayload): EmailRendu {
  const { type, code, motif, instant } = payload;

  const constat =
    "Stripe a encaissé et Kairn n'a rien écrit : ce compte reste gratuit alors qu'il est payé. Stripe relance pendant trois jours, puis renonce.";
  const reparation =
    "Le tableau de bord Stripe garde chaque livraison et sait la renvoyer : Developers → Webhooks → l'endpoint → l'événement → Resend.";

  const lignes: [string, string][] = [
    [type, "Type d'événement"],
    [code, "Code de l'échec"],
    [heureUtc(instant), "Heure de la première alerte du jour"],
  ];

  const motifCourt = abreger(motif);

  const corps = [
    titre("Webhook de paiement en échec", "alerte"),
    paragraphe(constat, 24),
    feuilleDeValeurs(lignes),
    note("Ce que l'erreur dit", 8),
    feuille(valeurTechnique(echapper(motifCourt))),
    paragraphe(reparation, 0),
  ].join("\n");

  const text = [
    "Webhook de paiement en échec.",
    "",
    constat,
    "",
    `Type : ${type}`,
    `Code : ${code}`,
    `Heure : ${heureUtc(instant)}`,
    "",
    `Ce que l'erreur dit : ${motifCourt}`,
    "",
    reparation,
  ].join("\n");

  return {
    subject: `Kairn — webhook de paiement en échec (${type})`,
    html: envelopper({
      preentete: `${type} n'a pas pu être traité, ${heureUtc(instant)}.`,
      corps,
      raisonDeLEnvoi:
        "Alerte d'exploitation. Elle part une fois par jour au plus, à l'adresse posée dans EMAIL_ALERTES.",
    }),
    text,
  };
}
