import { spawnSync } from "node:child_process";
import path from "node:path";

/**
 * La base de la simulation : un PostgreSQL local, dans un conteneur Docker qui
 * ne sert qu'à elle. L'adresse est écrite ici et jamais lue d'un `.env` : aucune
 * faute de configuration ne peut envoyer soixante jours d'usage vers Neon.
 *
 * Chaque lancement crée sa base et n'en efface aucune, pour relire ensuite un
 * état dans l'application. Tout s'enlève avec le conteneur :
 * `docker rm -f -v kairn-simulation`.
 */

const CONTENEUR = "kairn-simulation";
const IMAGE = "postgres:17-alpine";
/** Sous 49152 : au-dessus, Windows réserve des plages au hasard à chaque démarrage. */
const PORT = 25439;
const MOT_DE_PASSE = "simulation";

/**
 * Rien à protéger d'une coupure de courant : sans ces écritures, tout va deux
 * fois plus vite. Le nettoyage automatique, lui, passe selon l'heure réelle et
 * déplace les lignes : un tri qui ne départage pas ses ex æquo les rendrait
 * alors dans un autre ordre d'un lancement à l'autre.
 */
const REGLAGES = ["fsync=off", "synchronous_commit=off", "full_page_writes=off", "autovacuum=off"];

const ATTENTE_MAXIMALE_S = 60;

/**
 * Le code applicatif lit `now()` en SQL pour ses limites de débit. Placée avant
 * `pg_catalog` dans le chemin de recherche, cette fonction lui rend l'heure
 * simulée. La table n'existe que dans une base de simulation : avancer l'horloge
 * échoue donc partout ailleurs.
 */
const HORLOGE_EN_BASE = `
  CREATE SCHEMA simulation;
  CREATE TABLE simulation.horloge (instant timestamptz NOT NULL);
  INSERT INTO simulation.horloge VALUES ('epoch');
  CREATE FUNCTION simulation.now() RETURNS timestamptz LANGUAGE sql STABLE
    AS 'SELECT instant FROM simulation.horloge';
`;

function lancer(commande: string, parametres: string[], env?: NodeJS.ProcessEnv): string {
  const resultat = spawnSync(commande, parametres, {
    encoding: "utf8",
    env: env ?? process.env,
  });

  if (resultat.error) throw resultat.error;

  if (resultat.status !== 0) {
    throw new Error(`${commande} ${parametres[0] ?? ""} a échoué :\n${resultat.stderr}`);
  }

  return resultat.stdout.trim();
}

export function sql(base: string, requete: string): string {
  return lancer("docker", [
    "exec",
    CONTENEUR,
    "psql",
    "--username=postgres",
    `--dbname=${base}`,
    "--set=ON_ERROR_STOP=1",
    "--tuples-only",
    "--no-align",
    `--command=${requete}`,
  ]);
}

function demarrerLeConteneur(): void {
  const etat = lancer("docker", [
    "ps",
    "--all",
    `--filter=name=^${CONTENEUR}$`,
    "--format={{.State}}",
  ]);

  if (etat === "running") return;

  if (etat !== "") {
    lancer("docker", ["start", CONTENEUR]);
    return;
  }

  lancer("docker", [
    "run",
    "--detach",
    `--name=${CONTENEUR}`,
    // Sur la boucle locale seulement : le mot de passe est dans le dépôt.
    `--publish=127.0.0.1:${PORT}:5432`,
    `--env=POSTGRES_PASSWORD=${MOT_DE_PASSE}`,
    "--env=TZ=UTC",
    IMAGE,
    ...REGLAGES.flatMap((reglage) => ["-c", reglage]),
  ]);
}

async function attendreLaBase(): Promise<void> {
  for (let essai = 0; essai < ATTENTE_MAXIMALE_S; essai += 1) {
    try {
      sql("postgres", "SELECT 1");
      return;
    } catch {
      // Le serveur démarre encore.
      await new Promise((suite) => setTimeout(suite, 1000));
    }
  }

  throw new Error(`${CONTENEUR} ne répond pas après ${ATTENTE_MAXIMALE_S} s.`);
}

export type BaseDeSimulation = { nom: string; url: string };

export function adresseDeLaBase(nom: string): string {
  return `postgresql://postgres:${MOT_DE_PASSE}@127.0.0.1:${PORT}/${nom}`;
}

export async function demarrerPostgres(): Promise<void> {
  demarrerLeConteneur();
  await attendreLaBase();
}

/** Une base neuve, migrée comme en production, dont l'horloge est prête à avancer. */
export async function preparerLaBase(nom: string): Promise<BaseDeSimulation> {
  if (!/^[a-z0-9_]+$/.test(nom)) throw new Error(`Nom de base refusé : ${nom}`);

  await demarrerPostgres();
  sql("postgres", `CREATE DATABASE ${nom}`);

  const url = adresseDeLaBase(nom);

  lancer(
    process.execPath,
    [path.join("node_modules", "prisma", "build", "index.js"), "migrate", "deploy"],
    { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
  );
  sql(nom, HORLOGE_EN_BASE);
  // Après les migrations, qui doivent trouver le vrai `now()`.
  sql(nom, `ALTER DATABASE ${nom} SET search_path = simulation, pg_catalog, public`);

  return { nom, url };
}
