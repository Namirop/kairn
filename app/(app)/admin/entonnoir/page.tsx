// i18n-ignore-fichier — outil de l'administrateur, qui reste en français par décision du 08/10/2026.
import type { Metadata } from "next";
import { BlocCumulDArrivees } from "@/components/administration/bloc-cumul-d-arrivees";
import { BlocEntonnoir } from "@/components/administration/bloc-entonnoir";
import { PageAdmin } from "@/components/administration/page-admin";
import { exigerUnAdministrateur } from "@/lib/auth/garde-admin";
import { lireLEntonnoir } from "@/lib/db/administration-entonnoir";
import { cumulsParArrivee } from "@/lib/domain/entonnoir";
import { ilYA } from "@/lib/domain/fenetre-utc";
import { jourLocal } from "@/lib/domain/jour-local";

export const metadata: Metadata = { title: "Entonnoir · Administration" };

/** Les cumuls d'abord : à ce volume, c'est eux qui comparent les canaux, pas un jour seul. */
export const dynamic = "force-dynamic";

const JOURS_LUS = 30;

export default async function PageEntonnoir() {
  await exigerUnAdministrateur();

  const maintenant = new Date();
  const lignes = await lireLEntonnoir(maintenant, JOURS_LUS);
  const depuis = (jours: number) => jourLocal(ilYA(maintenant, jours - 1), "UTC");

  return (
    <PageAdmin
      titre="Entonnoir"
      contexte="Ce que chaque canal amène, de la visite à l'inscription. Des totaux par jour UTC : rien ne relie un passage à une personne."
    >
      {lignes.length === 0 ? (
        <p className="text-petit max-w-prose text-stone-500">
          Rien de compté encore. La première visite de la page d&apos;accueil ouvrira le tableau.
        </p>
      ) : (
        <>
          <BlocCumulDArrivees
            intitule="Sept derniers jours"
            contexte="Aujourd'hui compris. Un passage est compté le jour où il a lieu : un essai peut venir d'une visite de la veille."
            cumuls={cumulsParArrivee(lignes, depuis(7))}
          />
          <BlocCumulDArrivees
            intitule="Trente derniers jours"
            contexte="« Direct » réunit tout ce qui n'est pas passé par un lien de bio."
            cumuls={cumulsParArrivee(lignes, depuis(JOURS_LUS))}
          />
          <BlocEntonnoir lignes={lignes} />
        </>
      )}
    </PageAdmin>
  );
}
