/** Ce qu'un contrôle reproche à un écran. */
export type Gravite = "grave" | "moyenne" | "mineure";

export type Constat = {
  regle: string;
  gravite: Gravite;
  /** L'élément en cause, assez décrit pour le retrouver. */
  ou: string;
  detail: string;
};

/** Le même constat, avec la vue où il a été fait. */
export type ConstatSitue = Constat & { vue: string };
