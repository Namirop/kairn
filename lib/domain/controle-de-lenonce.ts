import type { VariantAControler } from "./controle-question";
import type { Manquement } from "./manquement";
import { motsNormalises } from "./mots-normalises";
import { renvoiAuConcept } from "./renvoi-au-concept";
import { estCoupe } from "./texte-coupe";

/**
 * Ce que l'énoncé affiché laisse lire : une coquille à la place de la question,
 * une phrase coupée, un renvoi au concept qu'on ne montre pas, ou la réponse elle-même.
 */

/** Nombre de mots en deçà duquel une réponse citée ne prouve rien. */
const MOTS_MINIMUM_POUR_CITER = 3;

/**
 * Une coquille à la place de la question. Invisible à l'écran pour un CLOZE,
 * elle fausse pourtant la mesure du radotage. Signalée, pas refusée.
 */
const COQUILLES = [
  /^placeholder\d*$/i,
  /^Complète la phrase\b/i,
  /^Complete the (?:sentence|key claim|statement)\b/i,
  /^Complète l'affirmation\b/i,
];

function estCoquille(texte: string): boolean {
  return COQUILLES.some((r) => r.test(texte.trim()));
}

function controlerCoquille(variant: VariantAControler): Manquement[] {
  // Un CLOZE affiche `cloze.sentence`, pas `question`. Un cloze absent est
  // déjà signalé par `controlerCloze`.
  if (variant.format === "CLOZE") {
    if (!variant.cloze) return [];
    if (!estCoquille(variant.cloze.sentence)) return [];
    return [
      {
        regle: "question coquille",
        detail: `charge d'un CLOZE qui ne porte pas la phrase à trou : « ${variant.cloze.sentence.slice(0, 80)} »`,
      },
    ];
  }

  if (!estCoquille(variant.question)) return [];

  return [
    {
      regle: "question coquille",
      detail: `texte de question qui ne porte pas la question réelle : « ${variant.question.slice(0, 80)} »`,
    },
  ];
}

/** Refusée à la génération ; comptée ici pour comparer les modèles sur ce défaut. */
function controlerCoupure(variant: VariantAControler): Manquement[] {
  const affiche = variant.format === "CLOZE" ? (variant.cloze?.sentence ?? "") : variant.question;

  if (!estCoupe(affiche)) return [];

  return [{ regle: "énoncé coupé", detail: `l'énoncé s'arrête sur « ${affiche.slice(-60)} »` }];
}

/**
 * Un renvoi au concept, que la révision ne montre jamais. Signalé, pas refusé :
 * la tournure est maladroite, pas fausse, et jeter l'appel coûterait plus.
 */
function controlerRenvoi(variant: VariantAControler): Manquement[] {
  const affiche = variant.format === "CLOZE" ? (variant.cloze?.sentence ?? "") : variant.question;
  const renvoi = renvoiAuConcept(affiche);

  if (!renvoi) return [];

  return [
    {
      regle: "renvoi au concept",
      detail: `la question renvoie à « ${renvoi} », qu'on ne montre pas`,
    },
  ];
}

/** La réponse attendue ne doit pas se lire dans l'énoncé. */
function controlerReponseCachee(variant: VariantAControler): Manquement[] {
  const [premierePhrase = ""] = variant.answerKey.split(/[.\n]/);
  const reponse = motsNormalises(premierePhrase);

  if (reponse.trim().split(" ").filter(Boolean).length < MOTS_MINIMUM_POUR_CITER) return [];
  if (!motsNormalises(variant.question).includes(reponse)) return [];

  return [
    { regle: "réponse citée", detail: `« ${premierePhrase.trim()} » figure dans la question` },
  ];
}

/** Tout ce que l'énoncé de cette question laisse lire de travers. */
export function controlerLEnonce(variant: VariantAControler): Manquement[] {
  return [
    ...controlerCoquille(variant),
    ...controlerCoupure(variant),
    ...controlerRenvoi(variant),
    ...controlerReponseCachee(variant),
  ];
}
