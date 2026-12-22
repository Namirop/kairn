import { prisma } from "@/lib/db/client";
import { TEXTE_PIEGE } from "./contenus-pieges";

/** Un dépôt arrêté à chaque étape de la chaîne, et à chacune de ses fins. */

const DEUX_CONCEPTS = [
  "Le lichen est une symbiose entre un champignon et une algue.",
  "Un cairn balise un sentier de montagne.",
];
const MOTIF_LONG =
  "Ce texte parle d'un rendez-vous et de son adresse : rien n'y décrit une chose à retenir. Ajoute ce que tu as appris pendant ce rendez-vous, ou la notion dont on t'a parlé, et redépose-le.";

function concepts(userId: string, { douteux = false } = {}) {
  return {
    create: DEUX_CONCEPTS.map((concept) => ({
      userId,
      concept,
      tags: ["montagne"],
      uncertain: douteux,
    })),
  };
}

export async function deposerDansTousLesEtats(userId: string): Promise<void> {
  const enFile = { status: "QUEUED" } as const;
  const base = { userId, sourceType: "TEXT" } as const;

  const depots = [
    {
      ...base,
      sourceType: "IMAGE" as const,
      rawContent: "",
      status: "PROCESSING" as const,
      jobs: { create: { ...enFile, kind: "OCR" as const } },
    },
    {
      ...base,
      rawContent: "En découpage.",
      status: "PROCESSING" as const,
      jobs: { create: { ...enFile, kind: "ATOMS" as const } },
    },
    {
      ...base,
      rawContent: "Questions en cours d'écriture.",
      status: "PROCESSING" as const,
      atoms: concepts(userId),
      jobs: { create: { ...enFile, kind: "VARIANTS" as const } },
    },
    {
      ...base,
      rawContent: "Questions remises à plus tard.",
      status: "PROCESSING" as const,
      atoms: concepts(userId),
      jobs: {
        create: {
          ...enFile,
          kind: "VARIANTS" as const,
          notBefore: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        },
      },
    },
    { ...base, rawContent: "Vidé de ses concepts.", status: "READY" as const },
    {
      ...base,
      rawContent: "RDV mardi 14 h, 3 rue des Lilas",
      status: "REJECTED" as const,
      failureReason: MOTIF_LONG,
    },
    { ...base, rawContent: TEXTE_PIEGE, status: "FAILED" as const },
    {
      ...base,
      rawContent: TEXTE_PIEGE,
      status: "READY" as const,
      instruction: "Garde seulement ce qui concerne la mémoire, et laisse le code de côté.",
      texteRetenu: TEXTE_PIEGE.slice(-900),
      conceptsTronques: true,
      texteTronque: true,
      atoms: concepts(userId, { douteux: true }),
    },
  ];

  for (const data of depots) await prisma.input.create({ data });
}
