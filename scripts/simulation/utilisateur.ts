import sharp from "sharp";
import { envoyerLAccueil } from "@/lib/auth/email-d-accueil";
import { prisma } from "@/lib/db/client";
import {
  confirmerConcept,
  desarchiverConcept,
  modifierConcept,
  supprimerConcept,
} from "@/lib/db/concepts";
import { ouvrirLeCompte } from "@/lib/db/ouverture-du-compte";
import { deposer } from "@/lib/depots/deposer";
import { jourLocal } from "@/lib/domain/jour-local";
import { executerLeJob } from "@/lib/jobs/runner";
import { DEPOTS_PARTICULIERS, type DepotParticulier } from "./contenus";
import { entier, type Tirage } from "./hasard";
import { Livre } from "./livre";
import type { Profil } from "./profils";
import type { TempsSimule } from "./temps-simule";

/** L'ordre de grandeur d'un appel au modèle, mesuré en production. */
const DUREE_D_UN_TRAVAIL_MS = 20_000;

/** Le compte simulé, son livre, et ses gestes hors révision. */
export class Utilisateur {
  readonly livre = new Livre();
  readonly id: string;
  #envois = 0;

  constructor(
    readonly profil: Profil,
    readonly temps: TempsSimule,
    readonly tirage: Tirage,
    private readonly aDeposer: string[],
  ) {
    this.id = `simulation-${profil.cle}`;
  }

  get jour(): string {
    return jourLocal(this.temps.maintenant, this.profil.fuseau);
  }

  async sInscrire(): Promise<void> {
    const { cle, fuseau, langue, heureDuRappel, plafond } = this.profil;

    await prisma.user.create({
      data: {
        id: this.id,
        email: `${cle}@simulation.test`,
        name: "Utilisateur simulé",
        emailVerified: true,
      },
    });
    await ouvrirLeCompte(this.id, fuseau, langue);
    await prisma.userSettings.update({
      where: { userId: this.id },
      data: { dailyReminderHour: heureDuRappel, sessionCap: plafond },
    });
    await envoyerLAccueil(this.id);
  }

  /** `false` s'il n'a plus rien à déposer. */
  async deposer(quoi: "suivant" | DepotParticulier, laisseAuCron: boolean): Promise<boolean> {
    const texte = quoi === "suivant" ? this.aDeposer.shift() : DEPOTS_PARTICULIERS[quoi];

    if (texte === undefined) return false;

    this.#envois += 1;

    const donnees = new FormData();
    donnees.set("texte", texte);
    donnees.set("cleEnvoi", `simulation-envoi-${this.#envois}`);
    if (quoi.startsWith("capture")) donnees.set("image", await captureDeTest());

    const resultat = await deposer(this.id, donnees);

    if (!resultat.ok) throw new Error(`Dépôt refusé le ${this.jour} : ${resultat.motif}`);

    this.livre.depots.push({
      inputId: resultat.inputId,
      instant: this.temps.maintenant,
      jour: this.jour,
      statutAttendu: quoi === "rejet" || quoi === "captureIllisible" ? "REJECTED" : "READY",
      conceptsSupprimes: 0,
    });

    if (!laisseAuCron) await this.viderLaFile(resultat.inputId);

    return true;
  }

  /** Ce que `after()` ferait derrière la requête : chaque travail, puis ceux qu'il crée. */
  async viderLaFile(inputId: string): Promise<void> {
    for (;;) {
      const job = await prisma.generationJob.findFirst({
        where: {
          inputId,
          status: "QUEUED",
          OR: [{ notBefore: null }, { notBefore: { lte: this.temps.maintenant } }],
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });

      if (!job) return;

      await this.temps.passer(DUREE_D_UN_TRAVAIL_MS);
      await executerLeJob(job.id);
    }
  }

  async confirmerUnDouteux(): Promise<boolean> {
    const concept = await prisma.atom.findFirst({
      where: { userId: this.id, uncertain: true, input: { nature: "FACTUEL" } },
      orderBy: { id: "asc" },
    });

    if (!concept) return false;

    await confirmerConcept(concept.id, this.id);
    await this.viderLaFile(concept.inputId);

    return true;
  }

  /** Toujours le même concept : la seconde fois éprouve le plafond hebdomadaire. */
  async modifierUnConcept(): Promise<boolean> {
    const concept = await prisma.atom.findFirst({
      where: { userId: this.id, uncertain: false, reps: { gt: 0 } },
      orderBy: { id: "asc" },
    });
    const deja = [...this.livre.reecrits.keys()][0];
    const choisi = deja ? await prisma.atom.findUnique({ where: { id: deja } }) : concept;

    if (!choisi) return false;

    await modifierConcept(choisi.id, this.id, `${choisi.concept} (précisé le ${this.jour})`);
    this.livre.reecrits.set(choisi.id, this.temps.maintenant);
    await this.viderLaFile(choisi.inputId);

    return true;
  }

  async supprimerUnConcept(): Promise<boolean> {
    const concepts = await prisma.atom.findMany({
      where: { userId: this.id, reps: { gt: 1 }, archivedByUser: false },
      orderBy: { id: "asc" },
    });
    const choisi = concepts[entier(this.tirage, 0, concepts.length - 1)];

    if (!choisi || !(await supprimerConcept(choisi.id, this.id))) return false;

    this.livre.oublier(choisi.id, choisi.inputId);

    return true;
  }

  async remettreDansLeCycle(): Promise<boolean> {
    const concept = await prisma.atom.findFirst({
      where: { userId: this.id, archivedByUser: true },
      orderBy: { archivedAt: "asc" },
    });

    if (!concept || !(await desarchiverConcept(concept.id, this.id))) return false;

    this.livre.remisDansLeCycle.add(concept.id);

    return true;
  }
}

/** Une image vide, mais réelle : le dépôt la relit et la recompresse. */
async function captureDeTest(): Promise<File> {
  const png = await sharp({
    create: { width: 320, height: 180, channels: 3, background: { r: 22, g: 25, b: 26 } },
  })
    .png()
    .toBuffer();

  return new File([new Uint8Array(png)], "capture.png", { type: "image/png" });
}
