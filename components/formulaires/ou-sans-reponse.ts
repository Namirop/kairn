import { unstable_rethrow } from "next/navigation";

/**
 * Attend une Server Action et rend `repli` si elle ne répond pas. Réseau coupé,
 * elle rejette : non attrapé, ce rejet fige le bouton qui attend, ou remplace la
 * page par l'écran d'incident et emporte la saisie.
 */
export async function ouSansReponse<T, const R>(appel: Promise<T>, repli: R): Promise<T | R> {
  try {
    return await appel;
  } catch (erreur) {
    // Une redirection demandée par l'action arrive aussi par un rejet.
    unstable_rethrow(erreur);
    console.error("Une action est restée sans réponse", erreur);

    return repli;
  }
}
