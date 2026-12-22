import extractAtoms from "@/lib/ai/fixtures/extract-atoms.json";
import generateVariants from "@/lib/ai/fixtures/generate-variants.json";
import { entier, type Tirage } from "./hasard";
import fige from "@/scripts/assets/fige/demo.json";

/**
 * Ce que l'utilisateur simulé dépose, et ce que le modèle simulé en rend. Les
 * fixtures du mode mock ne portent qu'un jeu de questions : on leur ajoute les
 * vraies sorties déjà payées de `scripts/assets/fige/demo.json`. Elles passent
 * par le même `callAI` et les mêmes validations.
 *
 * Le JSON est importé, et non lu par `scripts/assets/fige.ts` : ce module charge
 * le `.env`, donc les clés que `environnement.ts` vient de retirer.
 */

type ConceptFige = (typeof fige)["depots"][number]["concepts"][number];
type VariantFige = ConceptFige["variants"][number];

/** La même taille de groupe que `CONCEPTS_PAR_JOB`, dont dépend le rang attendu. */
const CONCEPTS_PAR_ENVOI = 3;
const CONCEPTS_PAR_DEPOT_MAXIMUM = 4;
const FACETTES = ["RECOGNITION", "MECHANISM", "BOUNDARY", "APPLICATION"] as const;

function questionRendue(variant: VariantFige): Record<string, unknown> {
  return {
    format: variant.format,
    question: variant.question,
    answerKey: variant.answerKey,
    estVraie: variant.estVraie,
    mcq: variant.options
      ? { options: variant.options, correctIndex: variant.correctIndex }
      : undefined,
    cloze: variant.cloze ?? undefined,
  };
}

function lotRendu(concept: ConceptFige, rang: number): Record<string, unknown> {
  const parFacette = FACETTES.map((facette) => {
    const variant = concept.variants.find((candidat) => candidat.facet === facette);

    if (!variant) throw new Error(`Facette ${facette} absente du figé : ${concept.concept}`);

    return [facette.toLowerCase(), questionRendue(variant)];
  });

  return { rang, ...Object.fromEntries(parFacette) };
}

/** Un cas se choisit sur le texte qu'il reconnaît : le premier trouvé gagne. */
function ajouterLesCas(fichier: { cases: unknown[] }, cas: Record<string, unknown>[]): void {
  fichier.cases.unshift(...cas);
}

function groupes<T>(liste: T[], taille: number): T[][] {
  return Array.from({ length: Math.ceil(liste.length / taille) }, (_, rang) =>
    liste.slice(rang * taille, (rang + 1) * taille),
  );
}

/**
 * La pile des dépôts à venir, et les réponses du modèle qui vont avec. Les
 * grands sujets du figé sont recoupés en petits dépôts d'un à quatre concepts :
 * c'est ainsi qu'on dépose, et dix concepts d'un coup videraient le stock.
 */
export function preparerLesDepots(tirage: Tirage, langue: "fr" | "en"): string[] {
  const depots: ConceptFige[][] = [];

  for (const sujet of fige.depots.filter((depot) => depot.cle.endsWith(`-${langue}`))) {
    const restants = sujet.concepts.filter((concept) => concept.variants.length > 0);

    while (restants.length > 0) {
      depots.push(restants.splice(0, entier(tirage, 1, CONCEPTS_PAR_DEPOT_MAXIMUM)));
    }
  }

  // Mélangés, pour que deux dépôts voisins ne parlent pas toujours du même sujet.
  const ordonnes = depots
    .map((concepts) => ({ concepts, rang: tirage() }))
    .sort((un, autre) => un.rang - autre.rang)
    .map(({ concepts }) => concepts);
  const textes = ordonnes.map((concepts) => concepts.map(({ concept }) => concept).join("\n\n"));

  ajouterLesCas(
    extractAtoms,
    ordonnes.map((concepts, rang) => ({
      name: `simulation-depot-${rang + 1}`,
      keywords: [textes[rang]],
      output: {
        nature: "FACTUEL",
        atoms: concepts.map(({ concept, tags }) => ({ concept, tags, uncertain: false })),
      },
    })),
  );

  // Les groupes d'abord : le premier concept d'un groupe désigne aussi son cas seul.
  const envois = ordonnes.flatMap((concepts) => groupes(concepts, CONCEPTS_PAR_ENVOI));
  const seuls = ordonnes.flat().map((concept) => [concept]);

  ajouterLesCas(
    generateVariants,
    [...envois, ...seuls].map((concepts) => ({
      name: "simulation-questions",
      keywords: [concepts[0]?.concept],
      output: { lots: concepts.map((concept, rang) => lotRendu(concept, rang + 1)) },
    })),
  );

  return textes;
}

/** Les cas que le figé ne porte pas, reconnus par les mots-clés des fixtures. */
export const DEPOTS_PARTICULIERS = {
  rejet: "Liste de courses : citrons, riz, lentilles corail, savon.",
  douteux:
    "CREATE INDEX CONCURRENTLY bloque les écritures pendant toute la construction, et s'il est interrompu il laisse un index invalide à supprimer.",
  fiction:
    "Dans notre campagne, le dragon des cendres crache une poussière qui s'enflamme à l'air humide, et il fuit la pluie.",
  captureLisible: "",
  captureIllisible: "capture floue",
} as const;

export type DepotParticulier = keyof typeof DEPOTS_PARTICULIERS;
