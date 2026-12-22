import { PALETTE } from "@/lib/email/templates/gabarit";
import { jetonsDeLaFeuille } from "../verification/cases/jetons-de-la-feuille";
import type { CasDEmail } from "./cas-d-emails";

/** Ce qu'un rendu ne montre pas à l'œil. Chaque contrôle rend ses défauts, en phrases. */

/** Les couleurs des emails sont en dur : elles divergeraient des jetons sans bruit. */
export function controlerLaPalette(): string[] {
  const jetons = jetonsDeLaFeuille();

  return Object.entries(PALETTE)
    .filter(([nom, valeur]) => jetons[nom]?.toLowerCase() !== valeur)
    .map(([nom, valeur]) => `Palette : ${nom} vaut ${valeur}, son jeton ${jetons[nom] ?? "—"}.`);
}

/** Gmail coupe un message au-delà, et masque alors le lien de désinscription. */
const POIDS_MAXIMUM_EN_OCTETS = 102 * 1024;

const ENTITES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"' };

function phrasesDuHtml(html: string): string[] {
  const corps = html
    .slice(html.indexOf("<img"))
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<br>/g, " ")
    .replace(/<\/span>/g, "")
    .replace(/<span[^>]*>/g, "")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&(amp|lt|gt|quot);/g, (entite) => ENTITES[entite] ?? entite);

  return corps
    .split("\n")
    .map((ligne) => ligne.replace(/\s+/g, " ").trim())
    .filter((ligne) => ligne.length > 1);
}

/**
 * Les phrases du HTML absentes de la version texte. À lire, pas à exiger : un libellé
 * de bouton devient une adresse, et le pied s'y dit autrement.
 */
export function phrasesAbsentesDuTexte({ email }: CasDEmail): string[] {
  const texte = email.text.replace(/\s+/g, " ").toLowerCase();

  return phrasesDuHtml(email.html).filter((phrase) => !texte.includes(phrase.toLowerCase()));
}

export function controlerLeMessage({ nom, langue, email }: CasDEmail): string[] {
  const qui = `${nom} (${langue})`;
  const liens = [...email.html.matchAll(/<a href="([^"]+)"/g)].map(([, lien]) => lien ?? "");
  const poids = Buffer.byteLength(email.html);

  return [
    ...liens
      .filter((lien) => !email.text.includes(lien))
      .map((lien) => `${qui} : la version texte n'a pas le lien ${lien}.`),
    ...(poids > POIDS_MAXIMUM_EN_OCTETS ? [`${qui} : ${poids} octets, Gmail coupera.`] : []),
    ...(/undefined|\[object|\{\w+\}/.test(email.html + email.text + email.subject)
      ? [`${qui} : une valeur n'est pas arrivée jusqu'au texte.`]
      : []),
  ];
}

/**
 * Dans la page : chaque texte contre le premier fond peint au-dessus de lui, au
 * seuil AA. Le texte large (24 px, ou 18,66 px en gras) se contente de 3 pour 1.
 */
export function contrastesInsuffisants(): string[] {
  const canaux = (couleur: string) => (couleur.match(/[\d.]+/g) ?? []).map(Number);
  const luminance = (couleur: string) => {
    const [r = 0, v = 0, b = 0] = canaux(couleur).map((valeur) => {
      const c = valeur / 255;

      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * r + 0.7152 * v + 0.0722 * b;
  };
  const defauts: string[] = [];
  const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  while (marcheur.nextNode()) {
    const texte = marcheur.currentNode.textContent?.trim();
    const parent = marcheur.currentNode.parentElement;

    if (!texte || !parent || parent.offsetHeight === 0) continue;

    let fond = "rgb(255, 255, 255)";

    for (let porteur: Element | null = parent; porteur; porteur = porteur.parentElement) {
      const peint = getComputedStyle(porteur).backgroundColor;

      if (canaux(peint)[3] !== 0) {
        fond = peint;
        break;
      }
    }

    const { color, fontSize, fontWeight } = getComputedStyle(parent);
    const [clair = 0, sombre = 0] = [luminance(color), luminance(fond)].sort((a, b) => b - a);
    const ratio = (clair + 0.05) / (sombre + 0.05);
    const corps = Number.parseFloat(fontSize);
    const large = corps >= 24 || (corps >= 18.66 && Number(fontWeight) >= 700);

    if (ratio < (large ? 3 : 4.5)) {
      defauts.push(`${ratio.toFixed(2)} pour 1 : « ${texte.slice(0, 40)} »`);
    }
  }

  return defauts;
}
