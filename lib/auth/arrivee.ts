import { cookies } from "next/headers";
import {
  COOKIE_D_ARRIVEE,
  ecrireLArriveeRetenue,
  JOURS_DU_COOKIE_D_ARRIVEE,
  lireLArriveeRetenue,
  type Arrivee,
  type ArriveeRetenue,
} from "@/lib/domain/arrivee";

/** Le cookie d'arrivée, posé par `proxy.ts` : il dit quel total du jour augmenter, rien de plus. */

export const OPTIONS_DU_COOKIE_D_ARRIVEE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: JOURS_DU_COOKIE_D_ARRIVEE * 24 * 60 * 60,
} as const;

async function lireLaRetenue(): Promise<ArriveeRetenue | null> {
  return lireLArriveeRetenue((await cookies()).get(COOKIE_D_ARRIVEE)?.value);
}

/** Sans cookie, l'arrivée est directe : un compte créé sans passer par l'accueil en est une. */
export async function arriveeDuVisiteur(): Promise<Arrivee> {
  return (await lireLaRetenue())?.arrivee ?? "direct";
}

/** Nul sans cookie : un navigateur qui les refuse compterait une visite par page. */
export async function visiteACompter(): Promise<Arrivee | null> {
  const retenue = await lireLaRetenue();

  return retenue && !retenue.comptee ? retenue.arrivee : null;
}

/** Les trente jours repartent d'ici, quelques secondes après la pose. */
export async function marquerLaVisiteComptee(arrivee: Arrivee): Promise<void> {
  (await cookies()).set(
    COOKIE_D_ARRIVEE,
    ecrireLArriveeRetenue({ arrivee, comptee: true }),
    OPTIONS_DU_COOKIE_D_ARRIVEE,
  );
}
