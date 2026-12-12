import { porteLeJeton } from "@/lib/auth/jeton-porteur";

/** Publiques par nature, sans session : `CRON_SECRET` en Bearer. */
export function estUnCronAutorise(requete: Request): boolean {
  return porteLeJeton(requete, "CRON_SECRET");
}
