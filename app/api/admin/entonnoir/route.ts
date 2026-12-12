import { z } from "zod";
import { porteLeJeton } from "@/lib/auth/jeton-porteur";
import { lireLEntonnoir } from "@/lib/db/administration-entonnoir";

/**
 * L'entonnoir pour le studio de contenu, en JSON Lines : une ligne par jour et
 * par canal, à recopier telle quelle. Le jour en cours y est, et monte encore.
 *
 * Un jeton à part de `CRON_SECRET` : celui-ci vit sur un poste de travail, et
 * sa fuite ne doit ouvrir que des totaux.
 */

export const dynamic = "force-dynamic";

const schemaDeLaFenetre = z.coerce.number().int().min(1).max(366).default(30);

export async function GET(requete: Request) {
  if (!porteLeJeton(requete, "ENTONNOIR_SECRET")) {
    // i18n-ignore — réponse technique d'API, lue par du code et jamais rendue par un écran
    return Response.json({ erreur: "Non autorisé." }, { status: 401 });
  }

  const jours = new URL(requete.url).searchParams.get("jours") ?? undefined;
  const fenetre = schemaDeLaFenetre.safeParse(jours);

  if (!fenetre.success) {
    // i18n-ignore — réponse technique d'API, lue par du code et jamais rendue par un écran
    return Response.json({ erreur: "`jours` attend un entier de 1 à 366." }, { status: 400 });
  }

  const lignes = await lireLEntonnoir(new Date(), fenetre.data);

  return new Response(lignes.map((ligne) => `${JSON.stringify(ligne)}\n`).join(""), {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
