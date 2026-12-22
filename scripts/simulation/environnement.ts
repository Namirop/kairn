/**
 * Ce que l'application croit être son environnement. Rien n'est lu d'un `.env` :
 * les clés d'envoi, de paiement et de modèle sont retirées, le modèle est simulé.
 */

const PREFIXES_RETIRES = [
  "ANTHROPIC_",
  "BATTEMENT_",
  "EMAIL_",
  "GOOGLE_",
  "OPENROUTER",
  "RESEND_",
  "STRIPE_",
  "VOYAGE_",
];

/** Le jeton des crons de la simulation : il n'ouvre rien ailleurs. */
export const JETON_DES_CRONS = "simulation-crons";

export function poserLEnvironnement(urlDeLaBase: string): void {
  for (const cle of Object.keys(process.env)) {
    if (PREFIXES_RETIRES.some((prefixe) => cle.startsWith(prefixe))) delete process.env[cle];
  }

  Object.assign(process.env, {
    DATABASE_URL: urlDeLaBase,
    DIRECT_URL: urlDeLaBase,
    BETTER_AUTH_SECRET: "simulation-secret-sans-valeur-ailleurs",
    BETTER_AUTH_URL: "http://localhost:3000",
    CRON_SECRET: JETON_DES_CRONS,
    AI_ENABLED: "true",
    MOCK_AI: "true",
    AI_FOURNISSEUR: "openrouter",
    AI_MODEL: "simulation",
    AI_MAX_TOKENS: "10000",
    AI_DAILY_CALL_CAP: "50",
    AI_DAILY_CALL_CAP_PAR_COMPTE: "20",
    AI_DAILY_CALL_CAP_ANONYME: "15",
  });
}

/**
 * À appeler une fois le code applicatif chargé : un module qui importerait
 * `dotenv/config` aurait remis les clés retirées.
 */
export function refuserLesClesRevenues(): void {
  const revenues = Object.keys(process.env).filter((cle) =>
    PREFIXES_RETIRES.some((prefixe) => cle.startsWith(prefixe)),
  );

  if (revenues.length > 0) {
    throw new Error(`Un module a rechargé le .env : ${revenues.join(", ")}. Simulation refusée.`);
  }
}

/** Toute requête HTTP échoue et se note : la simulation n'a personne à joindre. */
export function couperLeReseau(): string[] {
  const tentatives: string[] = [];

  globalThis.fetch = (cible) => {
    const url = cible instanceof Request ? cible.url : String(cible);

    tentatives.push(url);
    return Promise.reject(new Error(`Requête sortante interdite pendant la simulation : ${url}`));
  };

  return tentatives;
}
