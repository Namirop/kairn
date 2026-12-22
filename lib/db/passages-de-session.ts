/**
 * Les passages qui comptent pour la mémoire, du plus récent au plus ancien. Un
 * passage d'entraînement est dans la même table, mais ne décide de rien : ni
 * état, ni progression, ni question suivante. Toute relecture qui tranche sur un
 * concept passe par ici, sans quoi il s'y glisse en silence.
 */
export const PASSAGES_DE_SESSION = {
  where: { mode: "SESSION" },
  orderBy: { reviewedAt: "desc" },
} as const;
