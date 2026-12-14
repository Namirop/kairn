import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { joursEntre, jourLocal } from "@/lib/domain/jour-local";
import { court, type Anomalie, type AnomalieSuivie } from "./anomalies";
import type { Options } from "./derouler";
import type { EtatEnBase } from "./etat-en-base";
import type { Livre } from "./livre";

/**
 * Le rapport d'une simulation, en Markdown. Il ne porte ni durée réelle, ni nom
 * de base, ni identifiant : une même graine et une même période donnent le même
 * fichier, ce que l'empreinte en tête permet de vérifier d'un coup d'œil.
 */

export type JourneeVecue = {
  rang: number;
  jour: string;
  deposes: number;
  servies: number;
  justes: number;
  ratees: number;
  entrainees: number;
  faits: string[];
  anomalies: Anomalie[];
  concepts: number;
  serie: number;
  xp: number;
  pierres: number;
  emails: number;
};

export type Resultat = Options & {
  journees: JourneeVecue[];
  anomalies: AnomalieSuivie[];
  etat: EtatEnBase;
  livre: Livre;
};

const DOSSIER = path.join("scripts", "simulation", "rapports");
/** Le seuil du brief : ce qu'un essai à la main n'atteint jamais. */
const INTERVALLE_LONG = 40;

function tableau(entetes: string[], lignes: (string | number)[][]): string {
  const rangee = (cases: (string | number)[]) =>
    `| ${cases.map((valeur) => String(valeur).replaceAll("|", "\\|")).join(" | ")} |`;

  return [rangee(entetes), rangee(entetes.map(() => "---")), ...lignes.map(rangee)].join("\n");
}

function jourParJour(journees: JourneeVecue[]): string {
  return tableau(
    [
      "J",
      "Date",
      "Posées",
      "Justes",
      "Ratées",
      "Entraînement",
      "Concepts",
      "Série",
      "XP",
      "Pierres",
      "E-mails",
      "Ce qui s'est passé",
    ],
    journees.map((journee) => [
      journee.rang,
      journee.jour,
      journee.servies,
      journee.justes,
      journee.ratees,
      journee.entrainees,
      journee.concepts,
      journee.serie,
      journee.xp,
      journee.pierres,
      journee.emails,
      journee.faits.join(", ") || (journee.servies + journee.entrainees === 0 ? "pas venu" : ""),
    ]),
  );
}

function listeDesAnomalies(anomalies: AnomalieSuivie[]): string {
  if (anomalies.length === 0) return "Aucune règle n'a été prise en défaut.";

  return tableau(
    ["Gravité", "Règle", "Où", "Détail", "Depuis", "Jours"],
    anomalies.map(({ gravite, regle, sujet, detail, premierJour, jours }) => [
      gravite,
      regle,
      sujet,
      detail,
      `J${premierJour}`,
      jours,
    ]),
  );
}

/** Le parcours de chaque concept : ses notes, et quand il revient. */
function parcoursDesConcepts({ etat, livre, profil }: Resultat): string {
  return tableau(
    ["Concept", "État", "Notes en session", "Dernière session", "Revient le", "Intervalle"],
    etat.concepts
      .map((concept) => {
        const sessions = livre.sessionsDe(concept.id);
        const dernier = sessions.at(-1);
        const retour = jourLocal(concept.due, profil.fuseau);
        const intervalle = dernier ? joursEntre(dernier.jour, retour) : 0;

        return { concept, sessions, dernier, retour, intervalle };
      })
      .sort((un, autre) => autre.intervalle - un.intervalle)
      .map(({ concept, sessions, dernier, retour, intervalle }) => [
        court(concept.concept, 48),
        concept.state,
        sessions.map(({ note }) => note[0]).join(" "),
        dernier?.jour ?? "jamais",
        dernier ? retour : "",
        dernier ? `${intervalle} j` : "",
      ]),
  );
}

function resume({ journees, anomalies, livre, etat, profil }: Resultat): string {
  const sessions = livre.passages.filter(({ mode }) => mode === "SESSION");
  const longs = etat.concepts.filter((concept) => {
    const dernier = livre.sessionsDe(concept.id).at(-1);

    return (
      dernier && joursEntre(dernier.jour, jourLocal(concept.due, profil.fuseau)) > INTERVALLE_LONG
    );
  }).length;
  const graves = anomalies.filter(({ gravite }) => gravite === "grave").length;

  return [
    `- Jours simulés : ${journees.length}, dont ${journees.filter(({ servies }) => servies > 0).length} avec une session`,
    `- Dépôts : ${livre.depots.length}, pour ${etat.concepts.length} concepts encore présents`,
    `- Réponses en session : ${sessions.length}, dont ${sessions.filter(({ note }) => note === "AGAIN").length} ratées`,
    `- Réponses à l'entraînement : ${livre.passages.length - sessions.length}`,
    `- Concepts programmés à plus de ${INTERVALLE_LONG} jours : ${longs}`,
    `- Anomalies : ${anomalies.length}, dont ${graves} graves`,
  ].join("\n");
}

function corps(resultat: Resultat): string {
  return [
    `## En bref\n\n${resume(resultat)}`,
    `## Anomalies\n\n${listeDesAnomalies(resultat.anomalies)}`,
    `## Jour par jour\n\n${jourParJour(resultat.journees)}`,
    `## Où en est chaque concept\n\nNotes : A raté, H difficile, G bien, E facile.\n\n${parcoursDesConcepts(resultat)}`,
  ].join("\n\n");
}

export type RapportEcrit = { chemin: string; empreinte: string };

export function ecrireLeRapport(resultat: Resultat): RapportEcrit {
  const { profil, graine, premierJour, journees } = resultat;
  const dernierJour = journees.at(-1)?.jour ?? premierJour;
  const contenu = corps(resultat);
  const empreinte = createHash("sha256").update(contenu).digest("hex").slice(0, 12);
  const chemin = path.join(
    DOSSIER,
    `${profil.cle}-${graine}-${dernierJour}-${journees.length}j.md`,
  );

  mkdirSync(DOSSIER, { recursive: true });
  writeFileSync(
    chemin,
    [
      `# Simulation « ${profil.cle} », du ${premierJour} au ${dernierJour}`,
      `${profil.description} Fuseau ${profil.fuseau}, langue ${profil.langue}.`,
      `Empreinte \`${empreinte}\`. Pour la rejouer :`,
      `\`\`\`bash\nnpm run verifier:duree -- --profil=${profil.cle} --graine=${graine} --fin=${dernierJour} --jours=${journees.length}\n\`\`\``,
      contenu,
      "",
    ].join("\n\n"),
  );

  return { chemin, empreinte };
}
