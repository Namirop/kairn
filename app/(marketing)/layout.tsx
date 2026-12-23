import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Link } from "@/components/coquille/lien";
import { Marque } from "@/components/coquille/marque";
import { CapsuleDuSite } from "@/components/site/capsule-du-site";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { CRAIE } from "@/lib/design/couleurs-hors-css";
import { langueDepuisCode } from "@/lib/domain/langue-devinee";
import { EN_TETE_DU_CHEMIN, adressePublique, versionsDeLaPage } from "@/lib/i18n/adresses";
import { langueDeLaRequete } from "@/lib/i18n/langue-de-la-requete";
import { EN_TETE_DE_LANGUE } from "@/lib/i18n/langues";
import { MESSAGES } from "@/lib/i18n/messages";
import { TAILLE_DE_PARTAGE } from "@/lib/site/dessin-de-partage";

/** La barre d'état du téléphone prolonge le sol de la page. */
export const viewport: Viewport = { themeColor: CRAIE };

/**
 * La coquille publique.
 *
 * Aucune mesure ici : chaque panneau porte la sienne, et le fond va d'un bord à
 * l'autre. L'en-tête est une capsule qui flotte au-dessus de la page. Elle lit
 * la session pour ne pas proposer « Se connecter » à quelqu'un de connecté ; le
 * prix est que les pages légales ne sont plus statiques.
 */
/**
 * Chaque page publique désigne sa version dans l'autre langue, et celles de
 * `/en` leur carte de partage anglaise. Un `openGraph` posé ici remplace celui
 * de la racine en entier, image comprise : il reprend donc ce qu'elle y mettait.
 */
/** Un `openGraph` posé ici remplace celui de la racine en entier : il le reprend donc. */
export async function generateMetadata(): Promise<Metadata> {
  const enTetes = await headers();
  const chemin = enTetes.get(EN_TETE_DU_CHEMIN);
  const alternates = chemin ? { languages: versionsDeLaPage(chemin) } : undefined;

  if (langueDepuisCode(enTetes.get(EN_TETE_DE_LANGUE)) !== "EN") return { alternates };

  const t = await getTranslations("racine");
  const image = { url: "/partage/en", ...TAILLE_DE_PARTAGE, alt: MESSAGES.EN.site.partage.alt };

  return {
    alternates,
    openGraph: {
      type: "website",
      siteName: "Kairn",
      title: "Kairn",
      description: t("description"),
      locale: t("localeOpenGraph"),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: "Kairn",
      description: t("description"),
      images: [image.url],
    },
  };
}

export default async function CoquilleSite({ children }: { children: React.ReactNode }) {
  const utilisateur = await lireLUtilisateur();
  const langue = await langueDeLaRequete();
  const t = await getTranslations("site.accueil.entete");

  return (
    <div data-sol="site" className="bg-surface-papier relative flex min-h-dvh flex-col">
      {/* L'en-tête colle en haut et laisse voir ce qui défile autour de sa
          capsule. Sa hauteur (`h-20`) est reprise par la pile de la page
          d'accueil, qui remonte dessous pour que le ciel passe derrière : les
          deux se changent ensemble. Seule la capsule prend les clics : la
          bande vide autour d'elle, posée sur la page, les laisse passer. */}
      <header className="px-pas-3 md:px-pas-6 pointer-events-none sticky top-0 z-40 flex h-20 items-center">
        <CapsuleDuSite>
          <Link
            href={ROUTES.accueil}
            className="lien-de-capsule rounded-galet py-pas-2 pr-pas-4 pl-pas-3 flex items-center transition-colors"
          >
            <Marque taille={26} />
          </Link>

          <nav className="gap-pas-1 flex items-center">
            <Link
              href={utilisateur ? ROUTES.aujourdhui : ROUTES.connexion}
              className="lien-de-capsule rounded-galet px-pas-4 md:px-pas-6 py-pas-3 font-medium transition-colors"
            >
              {utilisateur ? t("aujourdhui") : t("seConnecter")}
            </Link>

            {/* Le visiteur a un second geste, l'essai. `<a>` et non `Link` :
                sur l'accueil, c'est un saut dans la page, que la pile de
                feuilles rattrape. Sur le ciel, il attend que l'ouverture,
                qui porte le même geste, soit passée (`ciel.css`). Masqué sur
                les téléphones étroits, où la capsule ne tient pas trois
                cibles. */}
            {utilisateur ? null : (
              <Button asChild variant="lichen" className="essai-de-capsule max-[26rem]:hidden">
                <a href={`${adressePublique(ROUTES.accueil, langue)}#depot`}>{t("essayer")}</a>
              </Button>
            )}
          </nav>
        </CapsuleDuSite>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
