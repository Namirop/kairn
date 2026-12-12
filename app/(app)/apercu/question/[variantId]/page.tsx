import { notFound, redirect } from "next/navigation";
import { ApercuQuestion, type EtatDApercu } from "./apercu-question";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { lireVariantePourApercu } from "@/lib/db/apercu";
import { questionServie } from "@/lib/db/question-servie";
import { trouverLesCompteurs } from "@/lib/db/reglages-du-compte";
import { lireSessionDuJour } from "@/lib/db/session-du-jour";
import { langueDeLaRequete } from "@/lib/i18n/langue-de-la-requete";
import { ETIQUETTE_INTL } from "@/lib/i18n/langues";

/**
 * Outillage, pas produit : une vraie question dans un état choisi, posée dans
 * la scène de la session et la coquille de l'application, pour les captures.
 * Inerte hors développement et sans `ASSETS_PREVIEW=1`.
 */

/** Jamais mise en cache : elle lit une ligne de la base à chaque appel. */
export const dynamic = "force-dynamic";

function estEtat(valeur: string | undefined): valeur is EtatDApercu {
  return valeur === "question" || valeur === "juste" || valeur === "faux" || valeur === "revele";
}

export default async function PageApercuQuestion({
  params,
  searchParams,
}: {
  params: Promise<{ variantId: string }>;
  /** `themes=non` : la carte d'un concept sans thème, pour une capture cadrée. */
  searchParams: Promise<{ etat?: string; themes?: string }>;
}) {
  // Garde avant toute lecture de base, et aucune au build de prod.
  if (process.env.NODE_ENV === "production" || process.env.ASSETS_PREVIEW !== "1") notFound();

  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const { variantId } = await params;
  const { etat, themes } = await searchParams;
  const maintenant = new Date();
  const [donnees, session, compteurs] = await Promise.all([
    lireVariantePourApercu(variantId),
    lireSessionDuJour(utilisateur.id, maintenant),
    trouverLesCompteurs(utilisateur.id),
  ]);

  if (!donnees) notFound();

  // Le compte et la série sont ceux du compte, comme sur `/reviser`.
  const jour = new Intl.DateTimeFormat(ETIQUETTE_INTL[await langueDeLaRequete()], {
    day: "numeric",
    month: "long",
    timeZone: session.fuseau,
  }).format(maintenant);

  return (
    <ApercuQuestion
      question={questionServie(
        themes === "non" ? { ...donnees.concept, tags: [] } : donnees.concept,
        donnees.variante,
      )}
      etat={estEtat(etat) ? etat : "juste"}
      jour={jour}
      total={Math.max(1, session.questions.length)}
      serie={compteurs?.currentStreak ?? 0}
    />
  );
}
