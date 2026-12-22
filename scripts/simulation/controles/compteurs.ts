import { ETATS_QUI_POSENT_UNE_PIERRE } from "@/lib/domain/etat-maitrise";
import { periodeDeQuota } from "@/lib/domain/periode-de-quota";
import type { Anomalie } from "../anomalies";
import type { EtatEnBase } from "../etat-en-base";
import type { Livre } from "../livre";

/** Les chiffres affichés, recomptés à partir de ce qui a été fait. */

export type CadreDuCompte = { inscription: Date; fuseau: string };

function ecart(
  gravite: Anomalie["gravite"],
  regle: string,
  sujet: string,
  lu: string | number | null,
  attendu: string | number | null,
): Anomalie[] {
  return lu === attendu
    ? []
    : [{ gravite, regle, sujet, detail: `${lu ?? "vide"} au lieu de ${attendu ?? "vide"}` }];
}

/** Le seuil du niveau `n` est 10 × n × (n − 1) : 20, 60, 120… */
function niveauPour(xp: number): number {
  let niveau = 1;

  while (10 * (niveau + 1) * niveau <= xp) niveau += 1;

  return niveau;
}

const PROGRESSION = "La progression affichée est celle des sessions faites";

export function controlerLesCompteurs(
  etat: EtatEnBase,
  livre: Livre,
  cadre: CadreDuCompte,
): Anomalie[] {
  const { compteurs } = etat;
  const pierres = etat.concepts.filter(({ state }) =>
    ETATS_QUI_POSENT_UNE_PIERRE.includes(state),
  ).length;

  return [
    ...ecart("moyenne", PROGRESSION, "XP", compteurs.xp, livre.xp),
    ...ecart("moyenne", PROGRESSION, "niveau", compteurs.level, niveauPour(livre.xp)),
    ...ecart("grave", PROGRESSION, "série", compteurs.currentStreak, livre.serie),
    ...ecart("grave", PROGRESSION, "record de série", compteurs.longestStreak, livre.record),
    ...ecart(
      "grave",
      PROGRESSION,
      "dernier jour révisé",
      compteurs.lastReviewedOn?.toISOString().slice(0, 10) ?? null,
      livre.dernierJour,
    ),
    ...ecart(
      "grave",
      "Le cairn a une pierre par concept consolidé",
      "pierres",
      compteurs.atomsConsolidated,
      pierres,
    ),
    ...controlerLUsageDuJour(etat, livre),
    ...controlerLUsageDuMois(etat, livre, cadre),
  ];
}

function controlerLUsageDuJour(etat: EtatEnBase, livre: Livre): Anomalie[] {
  return etat.jours.flatMap((ligne) => {
    const jour = ligne.day.toISOString().slice(0, 10);

    return ecart(
      "moyenne",
      "L'usage du jour compte chaque dépôt accepté",
      jour,
      ligne.generations,
      livre.depots.filter((depot) => depot.jour === jour).length,
    );
  });
}

/** Les concepts supprimés restent comptés : leur appel au modèle a été payé. */
function controlerLUsageDuMois(
  etat: EtatEnBase,
  livre: Livre,
  { inscription, fuseau }: CadreDuCompte,
): Anomalie[] {
  return etat.mois.flatMap((ligne) => {
    const debut = ligne.periodStart.toISOString().slice(0, 10);
    const depots = livre.depots.filter(
      ({ instant }) => periodeDeQuota(inscription, instant, fuseau).debut === debut,
    );
    const concepts = etat.concepts.filter(({ inputId }) =>
      depots.some((depot) => depot.inputId === inputId),
    ).length;
    const supprimes = depots.reduce((total, depot) => total + depot.conceptsSupprimes, 0);
    const regle = "L'usage du mois suit les dépôts et leurs concepts";

    return [
      ...ecart("moyenne", regle, `dépôts depuis le ${debut}`, ligne.deposits, depots.length),
      ...ecart(
        "moyenne",
        regle,
        `concepts depuis le ${debut}`,
        ligne.concepts,
        concepts + supprimes,
      ),
    ];
  });
}
