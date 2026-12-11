import "dotenv/config";
import { prisma } from "@/lib/db/client";
import { lireFuseauUtilisateur } from "@/lib/db/reglages-du-compte";
import { jourLocal } from "@/lib/domain/jour-local";
import { ADRESSE_DE_DEMONSTRATION } from "@/prisma/seed/compte-de-demonstration";

/**
 * Rouvre la journée d'un compte de développement, pour revoir l'écran de
 * session une fois la journée faite. Monter le plafond n'y suffit pas : la
 * session ne sert que ce qui est dû, et un concept revu aujourd'hui ne revient
 * que demain (`estServableAujourdhui`).
 *
 * Chaque concept revu aujourd'hui recule son dernier passage d'un jour et
 * redevient dû maintenant : il quitte le compte du plafond et la session le
 * repose. Les passages enregistrés ne bougent pas. Seuls les concepts revus
 * aujourd'hui sont touchés, et le planning des autres reste le même.
 *
 *   npm run rouvrir:journee                        # compte de démonstration, simulation
 *   npm run rouvrir:journee -- --pour-de-vrai
 *   npm run rouvrir:journee -- moi@exemple.fr --pour-de-vrai
 *
 * Jamais en production : on réécrirait l'historique d'une vraie personne.
 */
const UN_JOUR_MS = 24 * 60 * 60 * 1000;

async function main(): Promise<string> {
  if (process.env.NODE_ENV === "production") throw new Error("Refusé en production.");

  const email = process.argv.slice(2).find((argument) => !argument.startsWith("--"));
  const adresse = email ?? ADRESSE_DE_DEMONSTRATION;
  const compte = await prisma.user.findUnique({ where: { email: adresse }, select: { id: true } });

  if (!compte) throw new Error(`Aucun compte pour ${adresse}.`);

  const maintenant = new Date();
  const fuseau = await lireFuseauUtilisateur(compte.id);
  const aujourdhui = jourLocal(maintenant, fuseau);
  const recents = await prisma.atom.findMany({
    where: {
      userId: compte.id,
      lastReview: { gte: new Date(maintenant.getTime() - 2 * UN_JOUR_MS) },
    },
    select: { id: true, lastReview: true },
  });
  const revus = recents.filter(
    (atome) => atome.lastReview && jourLocal(atome.lastReview, fuseau) === aujourdhui,
  );

  console.info(`${revus.length} concept(s) revu(s) aujourd'hui sur ${adresse}.`);

  if (revus.length === 0) return "Rien à rouvrir.";

  if (!process.argv.includes("--pour-de-vrai")) {
    return "Simulation : rien n'a été écrit. Ajoute --pour-de-vrai pour rouvrir la journée.";
  }

  await prisma.$transaction(
    revus.map((atome) =>
      prisma.atom.update({
        where: { id: atome.id },
        data: {
          lastReview: new Date((atome.lastReview ?? maintenant).getTime() - UN_JOUR_MS),
          due: maintenant,
        },
      }),
    ),
  );

  return `Journée rouverte : ${revus.length} concept(s) à revoir, dans la limite du plafond.`;
}

main()
  .then((bilan) => console.info(bilan))
  .catch((erreur: unknown) => {
    console.error("La réouverture a échoué.", erreur);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
