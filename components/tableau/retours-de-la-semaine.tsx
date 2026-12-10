import { useTranslations } from "next-intl";
import { jourEnDateUtc } from "@/lib/domain/jour-local";
import type { RetourDuJour } from "@/lib/domain/retours-a-venir";
import { ETIQUETTE_INTL } from "@/lib/i18n/langues";
import { useLangue } from "@/lib/i18n/use-langue";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Ce qui revient les sept jours qui viennent, une ligne par jour : le nom du
 * jour, une barre, le compte. En lignes et non en colonnes, pour que le nom
 * du jour tienne en entier dans une case étroite.
 *
 * Une seule teinte, celle de la pierre : la barre mesure une quantité, elle ne
 * demande rien. Chaque compte est écrit à côté de sa barre, la longueur ne fait
 * que le rendre comparable d'un coup d'œil. Chaque ligne a son rail, même vide :
 * une semaine calme se lit comme sept jours à zéro, pas comme une case vide.
 *
 * Les jours sont des jours civils déjà tranchés dans le fuseau de
 * l'utilisateur : on les écrit en UTC pour ne pas les décaler une seconde fois.
 */
export function RetoursDeLaSemaine({ retours }: { retours: RetourDuJour[] }) {
  const t = useTranslations("tableau.aujourdhui.semaine");
  const etiquette = ETIQUETTE_INTL[useLangue()];
  const court = new Intl.DateTimeFormat(etiquette, {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const long = new Intl.DateTimeFormat(etiquette, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const plus = Math.max(0, ...retours.map((retour) => retour.nombre));
  const total = retours.reduce((somme, retour) => somme + retour.nombre, 0);

  return (
    <section aria-labelledby="titre-semaine" className="flex h-full flex-col">
      <h2 id="titre-semaine" className="font-display text-titre-bloc leading-tight font-bold">
        {t("titre")}
      </h2>

      {/* Une grille partagée par les lignes (`subgrid`) : la colonne des jours
          prend la largeur du plus long nom, la barre a tout le reste. */}
      <ol className="mt-pas-6 gap-x-pas-4 gap-y-pas-4 grid grid-cols-[max-content_minmax(0,1fr)_max-content]">
        {retours.map((retour, rang) => {
          const date = jourEnDateUtc(retour.jour);

          return (
            <li key={retour.jour} className="col-span-3 grid grid-cols-subgrid items-center">
              <span className="sr-only">
                {t("retour", {
                  jour: rang === 0 ? t("demain") : long.format(date),
                  nombre: retour.nombre,
                })}
              </span>

              <span
                aria-hidden
                className="text-petit font-medium whitespace-nowrap text-stone-500 first-letter:uppercase"
              >
                {rang === 0 ? t("demain") : court.format(date)}
              </span>

              {/* Ancrée à gauche dans son rail. Rien à zéro : une barre d'un
                    pixel se lirait comme un concept. */}
              <span
                aria-hidden
                className="rounded-galet bg-craie-creux block h-2.5 overflow-hidden"
              >
                {retour.nombre > 0 ? (
                  <span
                    className="rounded-galet block h-full bg-stone-700"
                    style={{ width: `${(retour.nombre / plus) * 100}%` }}
                  />
                ) : null}
              </span>

              <span
                aria-hidden
                className={cn(
                  "text-petit min-w-[2ch] text-right font-mono tabular-nums",
                  retour.nombre > 0 ? "font-medium text-stone-900" : "text-stone-500",
                )}
              >
                {retour.nombre}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="pt-pas-6 text-petit mt-auto text-stone-500">
        {plus === 0 ? t("vide") : t("total", { nombre: total })}
      </p>
    </section>
  );
}
