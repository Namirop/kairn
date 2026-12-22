import type { ConceptPose } from "./contenus";

/**
 * Ce qu'un vrai dépôt finit toujours par contenir et qu'un exemple soigné ne
 * montre jamais : mots insécables, code, syntaxe brute, textes démesurés ou d'un
 * mot. Une question par concept, sauf secours : la session les sert toutes, chacune à son format.
 */

const ADRESSE_SANS_COUPURE =
  "https://exemple.org/documentation/reference/tres-long-chemin-sans-aucune-espace/v2/configuration-avancee?parametre=valeur&autre=encore";
const TYPE_SANS_COUPURE =
  "Record<string,Partial<Omit<ConfigurationDuServiceDeSynchronisation,'identifiantInterne'>>>";
const PHRASE =
  "La répétition espacée repousse chaque rappel un peu plus loin que le précédent, à condition que le précédent ait réussi. ";

export const CONCEPTS_PIEGES: readonly ConceptPose[] = [
  {
    concept: "`writeFileSync` écrit un fichier en bloquant le programme.",
    tags: ["node"],
    question: {
      format: "CODE",
      question: "Un programme exécute `writeFileSync(",
      answerKey: "Il attend la fin de l'écriture avant de passer à la suite.",
    },
    // La question coupée doit s'effacer devant celle-ci, sans perdre le concept.
    secours: {
      format: "TRUE_FALSE",
      question: "`writeFileSync` rend la main avant la fin de l'écriture.",
      answerKey: "Non : le programme attend.",
      payload: { expected: false },
    },
  },
  {
    concept: "Un type générique peut en imbriquer d'autres.",
    tags: ["typescript", "configuration-du-service-de-synchronisation-interne", "types", "code"],
    question: {
      format: "MCQ",
      question: `Que décrit \`${TYPE_SANS_COUPURE}\` ?`,
      answerKey: `Un objet dont chaque valeur est une configuration partielle, sans son identifiant : \`${TYPE_SANS_COUPURE}\`.`,
      payload: {
        options: [
          TYPE_SANS_COUPURE,
          "Rien",
          PHRASE.repeat(2),
          `Une adresse comme ${ADRESSE_SANS_COUPURE}`,
        ],
        correctIndex: 2,
      },
    },
  },
  {
    concept: "`async` rend toujours une promesse.",
    tags: ["javascript"],
    question: {
      format: "CODE",
      question:
        "Que produit ce code ?\n```js\nasync function lireLaConfigurationDuService(identifiant, options = { delai: 3000, essais: 5, journal: console.log }) {\n  return 42;\n}\n\nconsole.log(typeof lireLaConfigurationDuService());\n```",
      answerKey: "`object` : l'appel rend une promesse, et `typeof` d'une promesse vaut `object`.",
    },
  },
  {
    concept: "La Terre tourne.",
    tags: ["astronomie"],
    question: {
      format: "TRUE_FALSE",
      question: "La Terre tourne.",
      answerKey: "Oui.",
      payload: { expected: true },
    },
  },
  {
    concept: `L'intervalle s'allonge. ${PHRASE.repeat(4)}`,
    tags: ["mémoire", "apprentissage"],
    question: {
      format: "EXPLAIN",
      question: `${PHRASE.repeat(5)}Explique pourquoi.`,
      answerKey: PHRASE.repeat(14),
    },
  },
  {
    concept: "L'énergie au repos vaut E = mc².",
    tags: ["physique"],
    question: {
      format: "SHORT_ANSWER",
      question:
        'Dans « E = mc² », que vaut E si m < 0,001 kg & c ≈ 3×10⁸ m/s ? (∑ᵢ xᵢ², √2, x_1^2, "guillemets droits", <b>balise</b>)',
      answerKey:
        "Moins de 9×10¹³ J.\n\n- m est la masse\n- c est la vitesse de la lumière\n\n| Grandeur | Unité |\n|---|---|\n| Énergie | joule |\n| Masse | kilogramme |",
    },
  },
  {
    concept: "La photosynthèse produit du dioxygène.",
    tags: ["biologie"],
    question: {
      format: "CLOZE",
      question: "___ transforme la lumière en matière.",
      answerKey: "C'est ainsi que la plante fabrique ses sucres.",
      payload: {
        sentence: "___ transforme la lumière en matière.",
        accepted: ["La photosynthèse chlorophyllienne oxygénique"],
        leurres: ["La respiration", "La fermentation alcoolique des levures", "La transpiration"],
      },
    },
  },
  {
    concept: "Bonjour se dit 你好 en chinois et مرحبا en arabe.",
    tags: ["langues", "你好"],
    question: {
      format: "MCQ",
      question: "Comment dit-on « bonjour » en arabe ?",
      answerKey: "مرحبا se lit de droite à gauche.",
      payload: { options: ["مرحبا", "你好", "こんにちは", "🙂 Привет"], correctIndex: 0 },
    },
  },
  {
    concept: "Un tableau se lit par la fin avec `at(-1)`.",
    tags: ["javascript"],
    question: {
      format: "CLOZE",
      question: "Pour lire le dernier élément, `tableau.at(___)` suffit.",
      answerKey: "Un index négatif compte depuis la fin.",
      payload: {
        sentence: "Pour lire le dernier élément, `tableau.at(___)` suffit.",
        accepted: ["-1"],
        leurres: ["0", "1", "length"],
      },
    },
  },
];

/** Un dépôt entier du même genre, tel qu'on le collerait. */
export const TEXTE_PIEGE = [
  `Voir ${ADRESSE_SANS_COUPURE}`,
  "# Un titre\n\n- une liste\n  - imbriquée\n\n1. puis\n2. une autre",
  `\`\`\`ts\ntype Configuration = ${TYPE_SANS_COUPURE};\n\`\`\``,
  "| Colonne | Une colonne au titre bien plus long | Encore une |\n|---|---|---|\n| a | b | c |",
  PHRASE.repeat(40),
].join("\n\n");
