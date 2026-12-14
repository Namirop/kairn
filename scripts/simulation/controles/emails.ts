import type { NotificationType } from "@/lib/db/types";
import { heureLocale, jourLocal } from "@/lib/domain/jour-local";
import type { Anomalie } from "../anomalies";
import { estRevisable, type EtatEnBase } from "../etat-en-base";
import type { Livre } from "../livre";

/** Un e-mail part quand il y a quelque chose à dire, une seule fois. */

const HEURE_DE_LALERTE = 21;
const UNE_FOIS_DANS_LA_VIE: NotificationType[] = ["ACCUEIL", "RELANCE_COMPTE_VIDE"];

export type CadreDesEmails = { fuseau: string; heureDuRappel: number };

/**
 * `type|jour` de chaque e-mail que le passage de cron de cet instant doit envoyer.
 * L'état n'est lu qu'aux deux heures où un e-mail peut partir.
 */
export async function emailsDusMaintenant(
  lireLEtat: () => Promise<EtatEnBase>,
  livre: Livre,
  instant: Date,
  { fuseau, heureDuRappel }: CadreDesEmails,
): Promise<string[]> {
  const heure = heureLocale(instant, fuseau);

  if (heure !== heureDuRappel && heure !== HEURE_DE_LALERTE) return [];

  const jour = jourLocal(instant, fuseau);
  const { concepts } = await lireLEtat();
  const attend = concepts.some(
    (concept) =>
      estRevisable(concept) &&
      jourLocal(concept.due, fuseau) <= jour &&
      (concept.lastReview === null || jourLocal(concept.lastReview, fuseau) !== jour),
  );

  if (!attend) return [];
  if (heure === heureDuRappel) return [`DAILY_REMINDER|${jour}`];

  return livre.serie > 0 && livre.dernierJour !== jour ? [`STREAK_ALERT|${jour}`] : [];
}

export function controlerLesEmails(
  etat: EtatEnBase,
  attendus: ReadonlySet<string>,
  envois: number,
): Anomalie[] {
  const partis = etat.emails.map(({ type, day }) => `${type}|${day.toISOString().slice(0, 10)}`);
  const quotidiens = partis.filter(
    (cle) => !UNE_FOIS_DANS_LA_VIE.some((type) => cle.startsWith(type)),
  );
  const anomalie = (gravite: Anomalie["gravite"], regle: string, sujet: string): Anomalie => ({
    gravite,
    regle,
    sujet,
    detail: "",
  });

  return [
    ...[...attendus]
      .filter((cle) => !quotidiens.includes(cle))
      .map((cle) => anomalie("grave", "Un rappel dû part", cle)),
    ...quotidiens
      .filter((cle) => !attendus.has(cle))
      .map((cle) => anomalie("grave", "Aucun rappel ne part sans rien à réviser", cle)),
    ...UNE_FOIS_DANS_LA_VIE.filter(
      (type) => etat.emails.filter((email) => email.type === type).length > 1,
    ).map((type) => anomalie("grave", "L'accueil et la relance partent une fois", type)),
    // Le registre fusionne deux envois du même jour : seul le compte des envois les trahit.
    ...(envois > partis.length
      ? [
          {
            ...anomalie("grave", "Un e-mail part une fois par type et par jour", "envois"),
            detail: `${envois} envois pour ${partis.length} lignes au registre`,
          },
        ]
      : []),
  ];
}
