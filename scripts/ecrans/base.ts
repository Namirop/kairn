import { spawnSync } from "node:child_process";
import {
  adresseDeLaBase,
  demarrerPostgres,
  sql,
  type BaseDeSimulation,
} from "@/scripts/simulation/base-locale";

/**
 * La base du parcours d'écran : une copie de la dernière simulation, pour avoir
 * un compte qui a vraiment vécu soixante jours, à laquelle `comptes.ts` ajoute
 * les situations qu'aucune simulation ne produit d'elle-même.
 */

const PREFIXE_DU_MODELE = "simulation_regulier_";

/** Assez de vécu pour des concepts consolidés et un cairn haut. */
const JOURS_MINIMUM = 60;

/** Bien au-delà de tout écart entre deux lignes : voir `ramenerAAujourdhui`. */
const DETOUR_EN_JOURS = 20_000;

function derniereSimulation(): string | null {
  const noms = sql(
    "postgres",
    `SELECT datname FROM pg_database WHERE datname LIKE '${PREFIXE_DU_MODELE}%'
     ORDER BY substring(datname from '[0-9]+$')::bigint DESC`,
  )
    .split("\n")
    .filter(Boolean);

  // Un passage interrompu ou d'un jour laisse aussi sa base.
  const complete = noms.find((nom) => {
    const jours = sql(
      nom,
      `SELECT coalesce(max("reviewedAt")::date - min("reviewedAt")::date, 0) FROM public."Review"`,
    );

    return Number(jours) >= JOURS_MINIMUM - 5;
  });

  return complete ?? null;
}

function simuler(): void {
  console.log(`Aucune simulation de ${JOURS_MINIMUM} jours en base : elle est lancée d'abord.`);
  // Sort en 1 dès qu'il y a une anomalie : seule la base produite compte ici.
  spawnSync("npm", ["run", "verifier:duree", "--", `--jours=${JOURS_MINIMUM}`], {
    stdio: "inherit",
    shell: true,
  });
}

/**
 * Décale toutes les dates du même nombre de jours, pour que la simulation finisse
 * aujourd'hui. En deux temps, par un détour lointain : une date dans une clé
 * unique heurterait sinon la ligne du lendemain, pas encore déplacée.
 */
function ramenerAAujourdhui(base: string): void {
  sql(
    base,
    `DO $corps$
     DECLARE
       ecart int;
       pas int;
       cible record;
     BEGIN
       SELECT floor(extract(epoch FROM pg_catalog.now() - instant) / 86400)::int
         INTO ecart FROM simulation.horloge;
       FOREACH pas IN ARRAY ARRAY[${DETOUR_EN_JOURS}, ecart - ${DETOUR_EN_JOURS}] LOOP
         FOR cible IN
           SELECT c.table_name,
                  string_agg(format('%I = %I + make_interval(days => %s)', c.column_name, c.column_name, pas), ', ') AS affectations
           FROM information_schema.columns c
           WHERE c.table_schema = 'public'
             AND c.table_name <> '_prisma_migrations'
             AND c.data_type IN ('date', 'timestamp without time zone', 'timestamp with time zone')
           GROUP BY c.table_name
         LOOP
           EXECUTE format('UPDATE public.%I SET %s', cible.table_name, cible.affectations);
         END LOOP;
       END LOOP;
     END $corps$`,
  );
}

export async function clonerLaDerniereSimulation(nom: string): Promise<BaseDeSimulation> {
  await demarrerPostgres();

  if (!derniereSimulation()) simuler();

  const modele = derniereSimulation();

  if (!modele) throw new Error("La simulation n'a pas laissé de base exploitable.");

  // La copie perd le chemin de recherche du modèle : `now()` y redevient le vrai.
  sql("postgres", `CREATE DATABASE ${nom} TEMPLATE ${modele}`);
  ramenerAAujourdhui(nom);

  return { nom, url: adresseDeLaBase(nom) };
}
