import type { Viewport } from "next";
import { redirect } from "next/navigation";
import { AccordFuseau } from "@/components/compte/accord-fuseau";
import { BarreBasse } from "@/components/coquille/barre-basse";
import { EnTete } from "@/components/coquille/en-tete";
import { Rail } from "@/components/coquille/rail";
import { TooltipProvider } from "@/components/ui/tooltip";
import { estAdministrateur } from "@/lib/auth/admin";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { lireFuseauUtilisateur } from "@/lib/db/reglages-du-compte";
import { FEUILLE } from "@/lib/design/couleurs-hors-css";

/** La barre d'état du téléphone prolonge l'en-tête, posé juste dessous. */
export const viewport: Viewport = { themeColor: FEUILLE };

/** `proxy.ts` n'a regardé que le cookie ; ici la session est vérifiée pour de bon. */
export default async function CoquilleApplication({ children }: { children: React.ReactNode }) {
  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const fuseau = await lireFuseauUtilisateur(utilisateur.id);

  // Un raccourci de navigation seulement : l'accès admin est gardé page par page.
  const administrateur = estAdministrateur(utilisateur.email);

  return (
    <TooltipProvider delayDuration={200}>
      {/* Sur téléphone, la page défile avec la fenêtre. Sur bureau, l'écran
          entier est un cadre fixe : la feuille garde ses quatre coins en vue,
          comme un écran dans son boîtier, et c'est son contenu qui défile. */}
      <div
        data-sol="craie"
        className="bg-surface-craie md:bg-surface-roche flex min-h-dvh flex-col md:h-dvh md:overflow-hidden"
      >
        {/* Le cadre de roche : le rail s'y pose sans fond propre. `data-surface`
            lui donne la lumière de la roche. */}
        <div
          aria-hidden
          data-surface="roche"
          className="bg-surface-roche grain grain-clair fixed inset-0 hidden overflow-hidden md:block"
        />
        <Rail administrateur={administrateur} />
        {/* Le décalage du rail vit ici, et la règle de passage le reprend à
            zéro quand le rail s'efface — voir `app/styles/coquille.css`.
            Positionnée, la colonne passe au-dessus du cadre. */}
        <div
          data-colonne
          className="md:pl-rail md:p-pas-3 relative flex flex-1 flex-col md:min-h-0"
        >
          <EnTete />
          {/* Ni mesure ni rembourrage : chaque écran est une pile de panneaux
              qui porte les siens. Sur bureau, la feuille est le conteneur qui
              défile : ce qui colle (`sticky`) colle à son bord, pas à la
              fenêtre. Sur téléphone, un cran d'air sous l'en-tête collant :
              sans lui, le titre de la page s'y tasse. La session n'a pas
              d'en-tête, et n'en prend pas. */}
          <main
            data-ecran
            className="pt-pas-4 md:rounded-feuille md:ascenseur-feuille md:bg-surface-craie flex flex-1 flex-col has-[[data-passage]]:pt-0 md:min-h-0 md:overflow-y-auto md:overscroll-contain md:pt-0 md:shadow-(--profondeur-feuille)"
          >
            {children}
          </main>
        </div>
        <BarreBasse administrateur={administrateur} />
        <AccordFuseau enregistre={fuseau} />
      </div>
    </TooltipProvider>
  );
}
