import { prisma } from "@/lib/db/client";
import { poserLInstant } from "./horloge";

const PASSAGE_DES_CRONS_MS = 15 * 60 * 1000;

/**
 * Le temps qui passe : avancer joue au passage tous les crons que le trajet
 * traverse, à leur heure, y compris au milieu d'une session.
 */
export class TempsSimule {
  #instant: Date;

  constructor(
    depart: Date,
    private readonly passerLesCrons: (instant: Date) => Promise<void>,
  ) {
    this.#instant = depart;
  }

  get maintenant(): Date {
    return this.#instant;
  }

  /** Un instant déjà passé ne fait pas reculer : le geste commence en retard. */
  async avancerJusqua(cible: Date): Promise<void> {
    for (;;) {
      const prochain = new Date(
        (Math.floor(this.#instant.getTime() / PASSAGE_DES_CRONS_MS) + 1) * PASSAGE_DES_CRONS_MS,
      );

      if (prochain > cible) break;

      await this.#poser(prochain);
      await this.passerLesCrons(prochain);
    }

    if (cible > this.#instant) await this.#poser(cible);
  }

  async passer(ms: number): Promise<void> {
    await this.avancerJusqua(new Date(this.#instant.getTime() + ms));
  }

  /** Le processus et la base changent d'heure ensemble. */
  async #poser(instant: Date): Promise<void> {
    this.#instant = instant;
    poserLInstant(instant);
    await prisma.$executeRaw`UPDATE simulation.horloge SET instant = ${instant}`;
  }
}
