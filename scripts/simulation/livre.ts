import type { ReviewRating, VariantFacet } from "@/lib/db/types";
import { joursEntre } from "@/lib/domain/jour-local";

/**
 * Le livre de comptes de la simulation : ce que l'utilisateur a fait, noté au
 * moment où il le fait. Les contrôles comparent la base à ce livre, jamais la
 * base à elle-même : un compteur faux se relirait faux deux fois.
 */

export type PassageNote = {
  atomId: string;
  facette: VariantFacet;
  note: ReviewRating;
  mode: "SESSION" | "TRAINING";
  instant: Date;
  jour: string;
  maitrise: boolean;
};

export type DepotNote = {
  inputId: string;
  instant: Date;
  jour: string;
  /** Ce que la base doit en dire une fois la file vidée. */
  statutAttendu: "READY" | "REJECTED";
  conceptsSupprimes: number;
};

export class Livre {
  readonly passages: PassageNote[] = [];
  readonly depots: DepotNote[] = [];
  readonly supprimes = new Set<string>();
  /** Concepts réécrits : leur planification est repartie de zéro à cet instant. */
  readonly reecrits = new Map<string, Date>();
  /** Concepts remis dans le cycle : dus tout de suite, quel que soit leur intervalle. */
  readonly remisDansLeCycle = new Set<string>();

  xp = 0;
  serie = 0;
  record = 0;
  dernierJour: string | null = null;

  /**
   * L'entraînement ne rapporte rien et ne compte pas dans la série : seuls les
   * passages de session bougent les compteurs. `rendezVousManque` ne sert qu'au
   * premier passage d'un jour.
   */
  noterLePassage(passage: PassageNote, rendezVousManque: boolean): void {
    if (passage.mode === "SESSION") {
      const precedent = this.sessionsDe(passage.atomId).at(-1);
      const rattrape = precedent?.note === "AGAIN" && passage.note !== "AGAIN";

      this.xp += rattrape ? 2 : 1;
      this.remisDansLeCycle.delete(passage.atomId);

      if (this.dernierJour !== passage.jour) {
        this.serie = this.dernierJour === null || rendezVousManque ? 1 : this.serie + 1;
        this.record = Math.max(this.record, this.serie);
        this.dernierJour = passage.jour;
      }
    }

    this.passages.push(passage);
  }

  /** Déclaré après la réponse : le dernier passage le dit, aucun autre ne s'ajoute. */
  noterLaMaitrise(atomId: string): void {
    const dernier = this.sessionsDe(atomId).at(-1);

    if (dernier) dernier.maitrise = true;
  }

  /** Ses passages partent avec lui ; l'XP et la série qu'ils ont donnés restent acquis. */
  oublier(atomId: string, inputId: string): void {
    const depot = this.depots.find((candidat) => candidat.inputId === inputId);

    if (depot) depot.conceptsSupprimes += 1;

    this.supprimes.add(atomId);
  }

  sessionsDe(atomId: string): PassageNote[] {
    return this.passages.filter(
      (passage) => passage.atomId === atomId && passage.mode === "SESSION",
    );
  }

  /** Les jours entiers écoulés sans passage avant celui-ci. */
  joursSautes(jour: string): number {
    return this.dernierJour === null ? 0 : Math.max(0, joursEntre(this.dernierJour, jour) - 1);
  }
}
