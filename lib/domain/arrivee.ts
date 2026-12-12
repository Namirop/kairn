import type { LangueDuProduit } from "./langue-du-produit";

/**
 * Par où quelqu'un arrive : un lien court par compte, `direct` pour tout le
 * reste. Le cookie qui le retient ne porte que ce canal, jamais de quoi
 * distinguer une personne d'une autre.
 */

export const ARRIVEES = ["tt-fr", "tt-en", "ig-fr", "ig-en", "direct"] as const;

export type Arrivee = (typeof ARRIVEES)[number];

export type LienCourt = { langue: LangueDuProduit; arrivee: Arrivee };

/**
 * Les liens courts des bios. Ils servent l'accueil sans changer d'adresse :
 * l'onglet Pages de Vercel Analytics les compte aussi. Chacun doit figurer au
 * `matcher` de `proxy.ts`, qui n'accepte que des valeurs écrites en dur.
 */
export const LIENS_COURTS: Readonly<Record<string, LienCourt>> = {
  "/tt": { langue: "FR", arrivee: "tt-fr" },
  "/en/tt": { langue: "EN", arrivee: "tt-en" },
  "/ig": { langue: "FR", arrivee: "ig-fr" },
  "/en/ig": { langue: "EN", arrivee: "ig-en" },
};

export const COOKIE_D_ARRIVEE = "kairn_arrivee";

export const JOURS_DU_COOKIE_D_ARRIVEE = 30;

/** `comptee` : la visite est déjà dans les totaux, la recompter compterait des pages. */
export type ArriveeRetenue = { arrivee: Arrivee; comptee: boolean };

const MARQUE_COMPTEE = ".vu";

export function arriveeReconnue(valeur: string): Arrivee | null {
  return ARRIVEES.find((arrivee) => arrivee === valeur) ?? null;
}

/** Nul pour un cookie absent ou trafiqué : il vient du navigateur. */
export function lireLArriveeRetenue(valeur: string | null | undefined): ArriveeRetenue | null {
  if (!valeur) return null;

  const comptee = valeur.endsWith(MARQUE_COMPTEE);
  const arrivee = arriveeReconnue(comptee ? valeur.slice(0, -MARQUE_COMPTEE.length) : valeur);

  return arrivee ? { arrivee, comptee } : null;
}

export function ecrireLArriveeRetenue({ arrivee, comptee }: ArriveeRetenue): string {
  return comptee ? `${arrivee}${MARQUE_COMPTEE}` : arrivee;
}

/** Ce qu'il faut poser, ou rien : la première arrivée gagne. */
export function premiereArrivee(
  cookie: string | null | undefined,
  arrivee: Arrivee,
): ArriveeRetenue | null {
  return lireLArriveeRetenue(cookie) ? null : { arrivee, comptee: false };
}
