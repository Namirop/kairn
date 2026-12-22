import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ConstatSitue, Gravite } from "./constat";
import type { Serveur } from "./serveur";

/** Le rapport : un défaut par ligne, quel que soit le nombre de vues où il se répète. */

const ORDRE: readonly Gravite[] = ["grave", "moyenne", "mineure"];
const VUES_CITEES = 4;

const NON_COUVERT = [
  "Le rebond de l'iPhone au bout du défilement, son clavier et ses zones sûres : à vérifier au doigt.",
  "L'application installée, hors ligne et le partage depuis une autre application.",
  "L'achat, le portail de paiement et la connexion par code : aucune clé n'est posée.",
  "Ce qui est laid, vide ou mal équilibré sans être faux : ouvrir les captures.",
];

type Defaut = ConstatSitue & { vues: string[] };

function regrouper(constats: readonly ConstatSitue[]): Defaut[] {
  const groupes = Map.groupBy(constats, ({ regle, ou }) => `${regle}|${ou}`);

  return [...groupes.values()]
    .flatMap(([premier, ...autres]) =>
      premier
        ? [{ ...premier, vues: [...new Set([premier, ...autres].map(({ vue }) => vue))] }]
        : [],
    )
    .sort(
      (a, b) =>
        ORDRE.indexOf(a.gravite) - ORDRE.indexOf(b.gravite) || b.vues.length - a.vues.length,
    );
}

function decrire({ ou, detail, vues }: Defaut): string {
  const suite = vues.length > VUES_CITEES ? ` et ${vues.length - VUES_CITEES} autres` : "";

  return `- ${ou.replaceAll("`", "'")} — ${detail}\n  - ${vues.slice(0, VUES_CITEES).join(" ; ")}${suite}`;
}

export function ecrireLeRapport({
  dossier,
  constats,
  serveur,
}: {
  dossier: string;
  constats: readonly ConstatSitue[];
  serveur: Serveur;
}): { chemin: string; graves: number; distincts: number } {
  const defauts = regrouper(constats);
  const parRegle = Map.groupBy(defauts, ({ gravite, regle }) => `${gravite} — ${regle}`);
  const chemin = path.join(dossier, "rapport.md");

  mkdirSync(dossier, { recursive: true });
  writeFileSync(
    chemin,
    [
      "# Parcours des écrans",
      `${defauts.length} constat(s) distinct(s). Les captures sont dans ce dossier.`,
      ...[...parRegle].map(
        ([regle, liste]) => `## ${regle} (${liste.length})\n\n${liste.map(decrire).join("\n")}`,
      ),
      `## Erreurs du serveur\n\n\`\`\`\n${[...new Set(serveur.erreurs)].slice(0, 60).join("\n") || "Aucune."}\n\`\`\``,
      `## Ce que ce parcours ne voit pas\n\n${NON_COUVERT.map((ligne) => `- ${ligne}`).join("\n")}`,
    ].join("\n\n"),
  );

  return {
    chemin,
    graves: defauts.filter(({ gravite }) => gravite === "grave").length,
    distincts: defauts.length,
  };
}
