import { GET as passerLesJobs } from "@/app/api/cron/jobs/route";
import { GET as passerLesRappels } from "@/app/api/cron/rappels/route";
import { prisma } from "@/lib/db/client";
import { lireLaSerieEnCours } from "@/lib/db/serie";
import { tirageDe } from "@/lib/domain/tirage-deterministe";
import { RegistreDesAnomalies, type Anomalie } from "./anomalies";
import { instantLocal, jourDecale } from "./calendrier";
import { preparerLesDepots } from "./contenus";
import { controlerLesCompteurs } from "./controles/compteurs";
import { controlerLesDepots } from "./controles/depots";
import { controlerLesEcheances } from "./controles/echeances";
import { controlerLesEmails, emailsDusMaintenant } from "./controles/emails";
import { controlerLaSerieAffichee, serieAttendue } from "./controles/serie";
import { JETON_DES_CRONS, refuserLesClesRevenues } from "./environnement";
import { lireLEtat, type EtatEnBase } from "./etat-en-base";
import { Journaux } from "./journaux";
import type { Geste, Profil } from "./profils";
import type { JourneeVecue, Resultat } from "./rapport";
import { sEntrainer } from "./entrainement";
import { reviser, type BilanDeRevision, type Intentions } from "./revisions";
import { TempsSimule } from "./temps-simule";
import { Utilisateur } from "./utilisateur";

/** Le déroulé, jour après jour : les gestes, les crons, puis les contrôles. */

const INSCRIPTION = 18 * 60;
/** Après les sessions qui passent minuit, avant les premiers gestes. */
const HEURE_DES_CONTROLES = 29 * 60;

export type Options = { profil: Profil; graine: string; premierJour: string; jours: number };

async function passerLeCron(route: (requete: Request) => Promise<Response>): Promise<void> {
  const reponse = await route(
    new Request("http://simulation.test/api/cron", {
      headers: { authorization: `Bearer ${JETON_DES_CRONS}` },
    }),
  );

  if (!reponse.ok) throw new Error(`Un cron a répondu ${reponse.status}.`);
}

export async function derouler(options: Options, tentativesReseau: string[]): Promise<Resultat> {
  const { profil, graine, premierJour, jours } = options;
  const tirage = tirageDe(`${graine}:${profil.cle}`);
  const depots = preparerLesDepots(tirage, profil.langue === "EN" ? "en" : "fr");
  const inscription = instantLocal(premierJour, INSCRIPTION, profil.fuseau);
  const emailsAttendus = new Set<string>();
  const journaux = new Journaux();
  const registre = new RegistreDesAnomalies();

  refuserLesClesRevenues();
  journaux.installer();

  const temps = new TempsSimule(inscription, async (instant) => {
    const attendus = await emailsAttendusA(instant);

    for (const cle of attendus) emailsAttendus.add(cle);

    await passerLeCron(passerLesJobs);
    await passerLeCron(passerLesRappels);
  });
  const utilisateur = new Utilisateur(profil, temps, tirage, depots);

  async function emailsAttendusA(instant: Date): Promise<string[]> {
    return emailsDusMaintenant(() => lireLEtat(utilisateur.id), utilisateur.livre, instant, profil);
  }

  await temps.avancerJusqua(new Date(inscription.getTime() + 1));
  await utilisateur.sInscrire();

  const journees: JourneeVecue[] = [];
  const intentions: Intentions = { maitriser: null, signaler: false };

  for (let rang = 1; rang <= jours; rang += 1) {
    const jour = jourDecale(premierJour, rang - 1);
    const journee = await vivreLaJournee(utilisateur, rang, jour, intentions);

    await temps.avancerJusqua(instantLocal(jour, HEURE_DES_CONTROLES, profil.fuseau));

    const etat = await lireLEtat(utilisateur.id);

    const serie = await lireLaSerieEnCours(utilisateur.id, temps.maintenant);

    registre.noter(rang, [
      ...journee.anomalies,
      ...controlerLaSerieAffichee(
        serie,
        serieAttendue(etat, utilisateur.livre, temps.maintenant, profil.fuseau),
      ),
      ...controlerLesDepots(etat, utilisateur.livre, temps.maintenant),
      ...controlerLesEcheances(etat, utilisateur.livre, temps.maintenant),
      ...controlerLesCompteurs(etat, utilisateur.livre, { inscription, fuseau: profil.fuseau }),
      ...controlerLesEmails(etat, emailsAttendus, journaux.emails),
      ...anomaliesDesJournaux(journaux.relever()),
      ...anomaliesDuReseau(tentativesReseau),
    ]);
    journees.push({ ...journee, ...relever(etat, serie, jour) });
  }

  const etat = await lireLEtat(utilisateur.id);

  await prisma.$disconnect();

  return { ...options, journees, anomalies: registre.lister(), etat, livre: utilisateur.livre };
}

/** Le relevé du soir, tel que le tableau de bord le montrerait. */
function relever(etat: EtatEnBase, serie: number, jour: string) {
  return {
    concepts: etat.concepts.length,
    serie,
    xp: etat.compteurs.xp,
    pierres: etat.compteurs.atomsConsolidated,
    emails: etat.emails.filter(({ day }) => day.toISOString().slice(0, 10) === jour).length,
  };
}

async function vivreLaJournee(
  utilisateur: Utilisateur,
  rang: number,
  jour: string,
  intentions: Intentions,
) {
  const { profil, temps, tirage } = utilisateur;
  const bilan = { deposes: 0, servies: 0, justes: 0, ratees: 0, entrainees: 0 };
  const faits: string[] = [];
  const anomalies: Anomalie[] = [];

  for (const { minutes, geste } of profil.journee(rang, tirage)) {
    await temps.avancerJusqua(instantLocal(jour, minutes, profil.fuseau));

    if (geste.type === "REVISER" || geste.type === "S_ENTRAINER") {
      const fait =
        geste.type === "REVISER"
          ? await reviser(utilisateur, geste.part, intentions)
          : await sEntrainer(utilisateur, geste.tours);

      anomalies.push(...fait.anomalies);
      if (geste.type === "S_ENTRAINER") bilan.entrainees += fait.servies;
      else compter(bilan, fait);
      faits.push(...tenirLesIntentions(intentions, fait));
      if (geste.type === "REVISER" && geste.part < 1 && fait.servies > 0) {
        faits.push("session interrompue");
      }
    } else {
      const fait = await faire(utilisateur, geste, intentions);

      if (fait && geste.type === "DEPOSER") bilan.deposes += 1;
      if (fait) faits.push(fait);
    }
  }

  return { rang, jour, ...bilan, faits, anomalies };
}

function compter(
  bilan: { servies: number; justes: number; ratees: number },
  fait: BilanDeRevision,
): void {
  bilan.servies += fait.servies;
  bilan.justes += fait.justes;
  bilan.ratees += fait.ratees;
}

function tenirLesIntentions(intentions: Intentions, fait: BilanDeRevision): string[] {
  if (fait.maitrisee) intentions.maitriser = null;
  if (fait.signalee) intentions.signaler = false;

  return [
    ...(fait.maitrisee ? ["« je maîtrise ça »"] : []),
    ...(fait.signalee ? ["question signalée"] : []),
  ];
}

type GesteHorsRevision = Exclude<Geste, { type: "REVISER" | "S_ENTRAINER" }>;

/** Rend de quoi l'écrire au rapport, ou `null` si rien ne s'y prêtait. */
async function faire(
  utilisateur: Utilisateur,
  geste: GesteHorsRevision,
  intentions: Intentions,
): Promise<string | null> {
  switch (geste.type) {
    case "DEPOSER": {
      const laisse = geste.laisseAuCron ?? false;
      const fait = await utilisateur.deposer(geste.quoi, laisse);

      return fait
        ? `dépôt${geste.quoi === "suivant" ? "" : ` (${geste.quoi})`}${laisse ? " laissé au cron" : ""}`
        : null;
    }
    case "CONFIRMER_UN_DOUTEUX":
      return (await utilisateur.confirmerUnDouteux()) ? "concept douteux confirmé" : null;
    case "MODIFIER_UN_CONCEPT":
      return (await utilisateur.modifierUnConcept()) ? "concept modifié" : null;
    case "SUPPRIMER_UN_CONCEPT":
      return (await utilisateur.supprimerUnConcept()) ? "concept supprimé" : null;
    case "REMETTRE_DANS_LE_CYCLE":
      return (await utilisateur.remettreDansLeCycle()) ? "concept remis dans le cycle" : null;
    case "DECLARER_MAITRISE":
      intentions.maitriser = geste.apres;
      return null;
    case "SIGNALER_UNE_QUESTION":
      intentions.signaler = true;
      return null;
  }
}

function anomaliesDesJournaux(messages: string[]): Anomalie[] {
  return messages.map((message) => ({
    gravite: "moyenne",
    regle: "L'application n'écrit ni erreur ni avertissement",
    sujet: message.replace(/\bc[a-z0-9]{24}\b/g, "…").slice(0, 160),
    detail: "",
  }));
}

function anomaliesDuReseau(tentatives: string[]): Anomalie[] {
  return tentatives.map((url) => ({
    gravite: "grave",
    regle: "Rien ne sort de la machine",
    sujet: url,
    detail: "requête interceptée",
  }));
}
