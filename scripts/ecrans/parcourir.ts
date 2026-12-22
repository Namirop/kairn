import { ouvrirLesNavigateurs } from "./appareils";
import { essayerTousLesBoutons } from "./boutons-sans-effet";
import type { ConstatSitue } from "./constat";
import { jouerLesGestesMaladroits } from "./gestes-maladroits";
import { regarderToutesLesPages } from "./regarder";
import { jouerToutesLesSessions } from "./sessions";
import { listerLesVisites, passerLesComptesEn } from "./visites";

/** Enchaîne les parties demandées. Les pages d'abord : les suivantes écrivent en base. */
export async function parcourir({
  parties,
  dossier,
  chrono,
}: {
  parties: ReadonlySet<string>;
  dossier: string;
  chrono: (quoi: string) => void;
}): Promise<ConstatSitue[]> {
  const navigateurs = await ouvrirLesNavigateurs();
  const constats: ConstatSitue[] = [];

  if (parties.has("pages")) {
    for (const langue of ["FR", "EN"] as const) {
      await passerLesComptesEn(langue);
      const visites = await listerLesVisites(langue);

      constats.push(...(await regarderToutesLesPages(navigateurs, visites, dossier)));
      chrono(`${visites.length} pages regardées en ${langue}`);
    }
    await passerLesComptesEn("FR");
  }

  if (parties.has("sessions")) {
    constats.push(...(await jouerToutesLesSessions(navigateurs, dossier)));
    chrono("sessions jouées");
  }

  if (parties.has("gestes")) {
    constats.push(...(await jouerLesGestesMaladroits(navigateurs, dossier)));
    chrono("gestes maladroits joués");
    constats.push(...(await essayerTousLesBoutons(navigateurs)));
    chrono("boutons essayés");
  }

  await Promise.all(Object.values(navigateurs).map((navigateur) => navigateur.close()));

  return constats;
}
