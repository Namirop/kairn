import { fsrs, generatorParameters, Rating, State, type Card, type Grade } from "ts-fsrs";

/**
 * L'ordonnanceur ts-fsrs qui convient à un passage.
 *
 * Par défaut, ts-fsrs repose un concept neuf ou raté plusieurs fois dans la même
 * journée, en minutes, et « Approchant » y répète l'étape sans jamais en sortir.
 * Une session ne repose rien le jour même : ces minutes deviennent un jour, et un
 * concept toujours approchant reviendrait chaque matin, sans fin.
 *
 * Les étapes ne servent donc qu'à faire revenir le lendemain un premier passage
 * ou un raté. Tous les autres s'espacent.
 */

type Ordonnanceurs = Record<"aEtapes" | "sansEtapes", ReturnType<typeof fsrs>>;

function ordonnanceurs(etaler: boolean): Ordonnanceurs {
  const reglages = { enable_fuzz: etaler };

  return {
    aEtapes: fsrs(generatorParameters(reglages)),
    sansEtapes: fsrs(generatorParameters({ ...reglages, enable_short_term: false })),
  };
}

export type Planificateur = (carte: Card, maintenant: Date, note: Grade) => Card;

/**
 * `etaler` brouille un peu les échéances (`enable_fuzz`) : les retours d'une même
 * journée se répartissent, et la charge des sessions se lisse.
 */
export function planificateur({ etaler }: { etaler: boolean }): Planificateur {
  const { aEtapes, sansEtapes } = ordonnanceurs(etaler);

  return (carte, maintenant, note) => {
    const demain = carte.state === State.New || note === Rating.Again;

    return (demain ? aEtapes : sansEtapes).next(carte, maintenant, note).card;
  };
}
