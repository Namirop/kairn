import { parseArgs } from "node:util";
import { estUnJour, jourDecale } from "./calendrier";
import { preparerLaBase } from "./base-locale";
import { couperLeReseau, poserLEnvironnement } from "./environnement";
import { rendreLeHasardReproductible } from "./hasard";
import { installerLHorloge } from "./horloge";
import { PROFILS } from "./profils";

/**
 * Rejoue des semaines d'usage en quelques minutes, sur une base locale jetable :
 * un utilisateur simulé dépose, révise, rate, s'absente, et chaque jour la base
 * est comparée à ce qu'il a fait. Modèle simulé, réseau coupé, aucun e-mail.
 * Demande Docker. Le rapport va dans `scripts/simulation/rapports/`.
 *
 *   npm run verifier:duree
 *   npm run verifier:duree -- --jours=120 --graine=autre --fin=2026-12-14
 */

function lireLesOptions() {
  const { values } = parseArgs({
    options: {
      profil: { type: "string", default: "regulier" },
      graine: { type: "string", default: "kairn" },
      jours: { type: "string", default: "60" },
      fin: { type: "string", default: new Date().toISOString().slice(0, 10) },
    },
  });
  const profil = PROFILS.find(({ cle }) => cle === values.profil);
  const jours = Number(values.jours);

  if (!profil) {
    throw new Error(`Profil inconnu. Au choix : ${PROFILS.map(({ cle }) => cle).join(", ")}.`);
  }
  if (!Number.isInteger(jours) || jours < 1 || jours > 366) {
    throw new Error("--jours attend un nombre entier, de 1 à 366.");
  }
  if (!estUnJour(values.fin)) throw new Error("--fin attend une date, comme 2026-12-14.");
  if (!/^[a-z0-9]+$/.test(values.graine)) {
    throw new Error("--graine n'accepte que des minuscules et des chiffres.");
  }

  return { profil, jours, graine: values.graine, premierJour: jourDecale(values.fin, 1 - jours) };
}

async function main(): Promise<void> {
  const options = lireLesOptions();
  const { profil, graine, jours, premierJour } = options;
  const depart = performance.now();

  console.log(`Simulation « ${profil.cle} », ${jours} jours depuis le ${premierJour}…`);

  const base = await preparerLaBase(`simulation_${profil.cle}_${graine}_${Date.now()}`);

  // Avant le premier import du code applicatif, qui lit l'environnement et
  // fabrique des identifiants dès son chargement.
  poserLEnvironnement(base.url);
  rendreLeHasardReproductible(graine);
  installerLHorloge(new Date(`${premierJour}T00:00:00.000Z`));

  const tentativesReseau = couperLeReseau();
  const { ouvrirUneSeuleConnexion } = await import("./connexion");

  ouvrirUneSeuleConnexion(base.url);

  const { derouler } = await import("./derouler");
  const { ecrireLeRapport } = await import("./rapport");
  const resultat = await derouler(options, tentativesReseau);
  const { chemin, empreinte } = ecrireLeRapport(resultat);
  const graves = resultat.anomalies.filter(({ gravite }) => gravite === "grave").length;

  console.log(`${resultat.anomalies.length} anomalie(s), dont ${graves} grave(s).`);
  console.log(`Rapport : ${chemin} (empreinte ${empreinte})`);
  console.log(`Base : ${base.nom}, en ${Math.round((performance.now() - depart) / 1000)} s`);

  process.exitCode = resultat.anomalies.length === 0 ? 0 : 1;
}

void main();
