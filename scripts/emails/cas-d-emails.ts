import type { Langue } from "@/lib/db/types";
import { composerLAccueil } from "@/lib/email/templates/accueil";
import { composerLAlerteDeBascule } from "@/lib/email/templates/alerte-de-bascule";
import { composerLAlerteDePaiement } from "@/lib/email/templates/alerte-de-paiement";
import { composerLAlerteDePlafond } from "@/lib/email/templates/alerte-de-plafond";
import { composerLAlerteDeRetour } from "@/lib/email/templates/alerte-de-retour";
import { composerLAlerteDeStreak } from "@/lib/email/templates/alerte-de-streak";
import { composerLeCodeDeConnexion } from "@/lib/email/templates/code-de-connexion";
import type { EmailRendu } from "@/lib/email/templates/gabarit";
import { composerLeRappelQuotidien } from "@/lib/email/templates/rappel-quotidien";
import { composerLaRelanceDuCompteVide } from "@/lib/email/templates/relance-du-compte-vide";

/** Un exemplaire de chaque email que Kairn envoie, sur des données inventées. */

export type CasDEmail = { nom: string; titre: string; langue: Langue; email: EmailRendu };

const INSTANT = new Date("2026-12-22T16:23:00Z");

const LIENS = {
  lienDeSession: "https://exemple.test/aujourdhui",
  lienDeDepot: "https://exemple.test/depots/nouveau",
  lienDeDesinscription: "https://exemple.test/desinscription?jeton=exemple",
};

type Composition = { nom: string; titre: string; composer: (langue: Langue) => EmailRendu };

const POUR_LES_PERSONNES: Composition[] = [
  {
    nom: "code",
    titre: "Code de connexion",
    composer: (langue) => composerLeCodeDeConnexion({ code: "481205", minutes: 10 }, langue),
  },
  {
    nom: "accueil-vide",
    titre: "Accueil, compte vide",
    composer: (langue) => composerLAccueil({ nombreDeConcepts: 0 }, LIENS, langue),
  },
  {
    nom: "accueil-plein",
    titre: "Accueil, essai repris",
    composer: (langue) => composerLAccueil({ nombreDeConcepts: 5 }, LIENS, langue),
  },
  {
    nom: "relance",
    titre: "Relance du compte vide",
    composer: (langue) => composerLaRelanceDuCompteVide({}, LIENS, langue),
  },
  {
    nom: "rappel",
    titre: "Rappel quotidien, série en cours",
    composer: (langue) => composerLeRappelQuotidien({ dus: 14, currentStreak: 6 }, LIENS, langue),
  },
  {
    nom: "rappel-sans-serie",
    titre: "Rappel quotidien, un concept, sans série",
    composer: (langue) => composerLeRappelQuotidien({ dus: 1, currentStreak: 0 }, LIENS, langue),
  },
  {
    nom: "serie",
    titre: "Alerte de série",
    composer: (langue) => composerLAlerteDeStreak({ currentStreak: 6, dus: 14 }, LIENS, langue),
  },
];

/** Un seul lecteur, francophone. */
const INTERNES: Composition[] = [
  {
    nom: "plafond-80",
    titre: "Interne — plafond global à 80 %",
    composer: () =>
      composerLAlerteDePlafond({
        compteur: "GLOBAL",
        cible: null,
        seuil: 80,
        utilisees: 40,
        plafond: 50,
        variable: "AI_DAILY_CALL_CAP",
        depenseDuJourUsd: "0.42",
        instant: INSTANT,
      }),
  },
  {
    nom: "plafond-100",
    titre: "Interne — un compte a pris sa part",
    composer: () =>
      composerLAlerteDePlafond({
        compteur: "COMPTE",
        cible: "cmb3k2v9x0000exemple",
        seuil: 100,
        utilisees: 20,
        plafond: 20,
        variable: "AI_DAILY_CALL_CAP_PER_USER",
        depenseDuJourUsd: "0.42",
        instant: INSTANT,
      }),
  },
  {
    nom: "bascule",
    titre: "Interne — bascules de modèle",
    composer: () =>
      composerLAlerteDeBascule({
        bascules: 5,
        seuil: 5,
        motif: "OpenRouter 502 : upstream provider returned an error (request_id=req_exemple)",
        instant: INSTANT,
      }),
  },
  {
    nom: "paiement",
    titre: "Interne — webhook de paiement",
    composer: () =>
      composerLAlerteDePaiement({
        type: "checkout.session.completed",
        code: "COMPTE_INTROUVABLE",
        motif: "Aucun compte ne porte le client cus_exemple.",
        instant: INSTANT,
      }),
  },
  {
    nom: "retour",
    titre: "Interne — retour d'une personne",
    composer: () =>
      composerLAlerteDeRetour({
        sujet: "Un défaut",
        ecran: "Session",
        message:
          "Quand je valide une réponse au clavier, la correction s'ouvre mais le bouton suivant reste hors de l'écran.",
        contexte: "Chrome 143, Windows, 1440 × 900",
        avecCapture: true,
        lien: "https://exemple.test/admin/retours",
      }),
  },
];

export function casDEmails(): CasDEmail[] {
  const personnes = POUR_LES_PERSONNES.flatMap(({ nom, titre, composer }) =>
    (["FR", "EN"] as const).map((langue) => ({ nom, titre, langue, email: composer(langue) })),
  );
  const internes = INTERNES.map(({ nom, titre, composer }) => ({
    nom,
    titre,
    langue: "FR" as const,
    email: composer("FR"),
  }));

  return [...personnes, ...internes];
}
