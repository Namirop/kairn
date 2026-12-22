// i18n-ignore-fichier — outil de l'administrateur, qui reste en français.
import { feuille, note, paragraphe, titreChiffre, valeurTechnique } from "./blocs";
import { envelopper, type EmailRendu } from "./gabarit";
import { abreger, feuilleDeValeurs, heureUtc } from "./blocs-d-alerte";
import { echapper } from "./echapper";

/**
 * Quand les bascules Luna → Sonnet s'accumulent : le repli tient les dépôts,
 * mais c'est le fournisseur qu'il faut regarder. Donne la variable qui change
 * de lignée sans commit.
 */

export type AlerteDeBasculePayload = {
  /** Seuil compris. */
  bascules: number;
  /** `SEUIL_BASCULES`. */
  seuil: number;
  /** De la dernière bascule, coupé à 500 caractères : un indice, pas la trace. */
  motif: string;
  instant: Date;
};

function sujet({ bascules }: AlerteDeBasculePayload): string {
  return `Kairn — ${bascules} bascules Luna → Sonnet aujourd'hui`;
}

export function composerLAlerteDeBascule(payload: AlerteDeBasculePayload): EmailRendu {
  const { bascules, seuil, motif, instant } = payload;

  const constat =
    "Le repli sert : les dépôts continuent de partir. Mais Luna tombe plus souvent que le seuil accepté, il faut regarder ce qu'il fait.";

  const lignes: [string, string][] = [
    [String(seuil), "Seuil accepté par jour"],
    [heureUtc(instant), "Heure de la journée qui compte"],
    ["AI_FOURNISSEUR=anthropic", "Restaure Sonnet natif en une variable"],
  ];

  const motifCourt = abreger(motif);

  const corps = [
    titreChiffre(bascules, "bascules Luna → Sonnet aujourd'hui", "alerte"),
    paragraphe(constat, 24),
    feuilleDeValeurs(lignes),
    note("Motif de la dernière bascule", 8),
    feuille(valeurTechnique(echapper(motifCourt)), { bas: 0 }),
  ].join("\n");

  const text = [
    `${bascules} bascules Luna → Sonnet aujourd'hui (seuil ${seuil}).`,
    "",
    constat,
    "",
    heureUtc(instant),
    `AI_FOURNISSEUR=anthropic restaure Sonnet natif en une variable.`,
    "",
    `Motif de la dernière bascule : ${motifCourt}`,
  ].join("\n");

  return {
    subject: sujet(payload),
    html: envelopper({
      preentete: `${bascules} bascules aujourd'hui, ${heureUtc(instant)}.`,
      corps,
      raisonDeLEnvoi:
        "Alerte d'exploitation. Elle part une fois par jour au-delà du seuil, à l'adresse posée dans EMAIL_ALERTES.",
    }),
    text,
  };
}
