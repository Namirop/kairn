import { prisma } from "@/lib/db/client";
import { ROUTES } from "@/lib/auth/routes";
import { APPAREILS, type Appareil } from "./appareils";

/** Quelles pages se visitent, dans quelle situation et sur quels écrans. */

export type Visite = {
  /** `null` : sans compte. */
  compte: string | null;
  chemin: string;
  nom: string;
  appareil: Appareil;
  langue: "FR" | "EN";
  /** Le code attendu, quand la page est censée ne pas exister. */
  absente: boolean;
};

const DU_VIDE = [
  ROUTES.aujourdhui,
  ROUTES.reviser,
  ROUTES.entrainement,
  ROUTES.depots,
  ROUTES.depotNouveau,
  ROUTES.reglages,
  ROUTES.commentCaMarche,
  ROUTES.signalements,
];

const PAR_COMPTE: Record<string, readonly string[]> = {
  vide: [...DU_VIDE, "/depots/inconnu"],
  debutant: [ROUTES.aujourdhui, ROUTES.reviser, ROUTES.entrainement, ROUTES.depots],
  pieges: [ROUTES.aujourdhui, ROUTES.depots, ROUTES.entrainement],
  etats: [ROUTES.aujourdhui, ROUTES.depots, ROUTES.reviser],
  absent: [ROUTES.aujourdhui, ROUTES.reviser, ROUTES.reglages],
  plafond: [ROUTES.depotNouveau, ROUTES.reglages, ROUTES.aujourdhui],
  abonne: [ROUTES.reglages, ROUTES.depotNouveau],
  "simulation-regulier": [ROUTES.aujourdhui, ROUTES.depots, ROUTES.reviser, ROUTES.reglages],
  administrateur: [
    ROUTES.admin,
    ROUTES.adminDepense,
    ROUTES.adminComptes,
    ROUTES.adminEntonnoir,
    ROUTES.adminContenu,
    ROUTES.adminSignalements,
    ROUTES.adminRetours,
    ROUTES.adminPilotage,
  ],
};

const SANS_COMPTE = [
  ROUTES.accueil,
  ROUTES.tarifs,
  ROUTES.connexion,
  ROUTES.inscription,
  ROUTES.confidentialite,
  ROUTES.mentionsLegales,
  "/desinscription",
  "/adresse-perdue/nulle-part",
];

/** Ceux dont chaque dépôt est une situation à part. */
const DEPOTS_A_OUVRIR = ["pieges", "etats", "simulation-regulier"];
const DEPOTS_PAR_COMPTE = 8;

async function pagesDesDepots(): Promise<{ compte: string; chemin: string }[]> {
  const listes = await Promise.all(
    DEPOTS_A_OUVRIR.map((userId) =>
      prisma.input.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: DEPOTS_PAR_COMPTE,
        select: { id: true },
      }),
    ),
  );

  return listes.flatMap((depots, rang) =>
    depots.map(({ id }) => ({
      compte: DEPOTS_A_OUVRIR[rang] ?? "",
      chemin: `${ROUTES.depots}/${id}`,
    })),
  );
}

/** Le français partout ; l'anglais, dont les textes sont plus courts, aux deux extrêmes. */
const APPAREILS_PAR_LANGUE = {
  FR: Object.values(APPAREILS),
  EN: [APPAREILS.petit, APPAREILS.bureau],
} as const satisfies Record<Visite["langue"], readonly Appareil[]>;

function nommerLaVisite(compte: string | null, chemin: string, rang: number): string {
  const page = chemin.startsWith(`${ROUTES.depots}/c`)
    ? `depot-${rang}`
    : chemin.replace(/^\//, "").replaceAll("/", "-") || "accueil";

  return `${compte ?? "visiteur"}_${page}`;
}

export async function listerLesVisites(langue: Visite["langue"]): Promise<Visite[]> {
  const pages = [
    ...SANS_COMPTE.map((chemin) => ({ compte: null, chemin })),
    ...Object.entries(PAR_COMPTE).flatMap(([compte, chemins]) =>
      chemins.map((chemin) => ({ compte, chemin })),
    ),
    ...(await pagesDesDepots()),
  ];

  return APPAREILS_PAR_LANGUE[langue].flatMap((appareil) =>
    pages.map(({ compte, chemin }, rang) => ({
      compte,
      // Sans compte, la langue vient de l'adresse.
      chemin: compte === null && langue === "EN" ? `/en${chemin}`.replace(/\/$/, "") : chemin,
      nom: nommerLaVisite(compte, chemin, rang),
      appareil,
      langue,
      absente: /inconnu|nulle-part/.test(chemin),
    })),
  );
}

export async function passerLesComptesEn(langue: Visite["langue"]): Promise<void> {
  await prisma.userSettings.updateMany({ data: { langue } });
}
