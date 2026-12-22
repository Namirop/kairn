import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import path from "node:path";
import { ADRESSE_DES_ECRANS, PORT_DES_ECRANS } from "./environnement";

/** L'application construite, comme en production : ni rechargement, ni pastille de Next. */

const NEXT = path.join("node_modules", "next", "dist", "bin", "next");
const ATTENTE_MAXIMALE_S = 60;

export type Serveur = {
  /** Ce que le serveur a écrit en erreur depuis son départ. */
  erreurs: string[];
  arreter: () => void;
};

export function construire(): void {
  const resultat = spawnSync(process.execPath, [NEXT, "build"], { encoding: "utf8" });

  if (resultat.status !== 0) {
    throw new Error(`La construction a échoué :\n${resultat.stdout}\n${resultat.stderr}`);
  }
}

async function repond(): Promise<boolean> {
  try {
    return (await fetch(`${ADRESSE_DES_ECRANS}/connexion`)).ok;
  } catch {
    // Pas encore à l'écoute.
    return false;
  }
}

async function attendre(processus: ChildProcess, erreurs: string[]): Promise<void> {
  for (let essai = 0; essai < ATTENTE_MAXIMALE_S * 2; essai += 1) {
    if (processus.exitCode !== null) {
      throw new Error(`Le serveur s'est arrêté au démarrage :\n${erreurs.join("\n")}`);
    }
    if (await repond()) return;

    await new Promise((suite) => setTimeout(suite, 500));
  }

  throw new Error(`Le serveur ne répond pas après ${ATTENTE_MAXIMALE_S} s.`);
}

export async function demarrerLeServeur(): Promise<Serveur> {
  // Un serveur resté ouvert répondrait à la place du nôtre, sur une autre base.
  if (await repond()) throw new Error(`Le port ${PORT_DES_ECRANS} est déjà pris.`);

  const erreurs: string[] = [];
  const processus = spawn(process.execPath, [NEXT, "start", "-p", String(PORT_DES_ECRANS)], {
    env: process.env,
    stdio: ["ignore", "ignore", "pipe"],
  });

  processus.stderr.on("data", (morceau: Buffer) => {
    erreurs.push(...morceau.toString().split("\n").filter(Boolean));
  });

  const arreter = () => void processus.kill();
  process.once("exit", arreter);

  await attendre(processus, erreurs);

  return { erreurs, arreter };
}
