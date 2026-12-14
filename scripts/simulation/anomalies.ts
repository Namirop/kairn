/** Ce que les contrôles trouvent, regroupé : un même défaut vu trente jours est une ligne. */

export type Gravite = "grave" | "moyenne" | "mineure";

const ORDRE: Record<Gravite, number> = { grave: 0, moyenne: 1, mineure: 2 };

export type Anomalie = {
  /** La règle qui ne tient pas, écrite comme une règle. */
  regle: string;
  gravite: Gravite;
  /** Le concept, le dépôt ou le compteur concerné. */
  sujet: string;
  detail: string;
};

export type AnomalieSuivie = Anomalie & { premierJour: number; jours: number };

export class RegistreDesAnomalies {
  readonly #suivies = new Map<string, AnomalieSuivie & { dernierJour: number }>();

  noter(jour: number, anomalies: readonly Anomalie[]): void {
    for (const anomalie of anomalies) {
      const cle = `${anomalie.regle}|${anomalie.sujet}`;
      const connue = this.#suivies.get(cle);

      if (!connue) {
        this.#suivies.set(cle, { ...anomalie, premierJour: jour, dernierJour: jour, jours: 1 });
      } else if (connue.dernierJour !== jour) {
        connue.jours += 1;
        connue.dernierJour = jour;
      }
    }
  }

  lister(): AnomalieSuivie[] {
    return [...this.#suivies.values()].sort(
      (une, autre) =>
        ORDRE[une.gravite] - ORDRE[autre.gravite] ||
        une.regle.localeCompare(autre.regle, "fr") ||
        une.premierJour - autre.premierJour,
    );
  }
}

/** Un concept se désigne par son début : le rapport ne montre pas d'identifiants. */
export function court(texte: string, longueur = 60): string {
  const plat = texte.replace(/\s+/g, " ").trim();

  return plat.length > longueur ? `${plat.slice(0, longueur - 1)}…` : plat;
}
