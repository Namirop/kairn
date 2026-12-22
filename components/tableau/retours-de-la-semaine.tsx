import { useTranslations } from "next-intl";
import { jourEnDateUtc } from "@/lib/domain/jour-local";
import type { RetourDuJour } from "@/lib/domain/retours-a-venir";
import { ETIQUETTE_INTL } from "@/lib/i18n/langues";
import { useLangue } from "@/lib/i18n/use-langue";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Ce qui revient les sept jours qui viennent : le total en grand, puis une
 * colonne par jour, de demain à la fin de la semaine. En colonnes, pour que la
 * semaine se lise comme un calendrier, de gauche à droite ; demain, le premier,
 * est en gras.
 *
 * Les barres sont à l'accent : ce qui revient, c'est ce que le produit va
 * demander. Une seule teinte, la hauteur mesure. Chaque compte est écrit
 * au-dessus de sa barre ; un jour vide garde une amorce, pour se lire comme un
 * zéro et non comme un trou dans la semaine.
 *
 * Une semaine sans aucun retour se dit en une phrase : sept colonnes à zéro
 * prendraient la place d'un graphique pour ne rien montrer.
 *
 * Les jours sont des jours civils déjà tranchés dans le fuseau de
 * l'utilisateur : on les écrit en UTC pour ne pas les décaler une seconde fois.
 */
export function RetoursDeLaSemaine({ retours }: { retours: RetourDuJour[] }) {
  const t = useTranslations("tableau.aujourdhui.semaine");
  const total = retours.reduce((somme, retour) => somme + retour.nombre, 0);

  return (
    <section aria-labelledby="titre-semaine" className="flex h-full flex-col">
      <h2 id="titre-semaine" className="font-display text-titre-bloc leading-tight font-bold">
        {t("titre")}
      </h2>

      {total > 0 ? (
        <>
          <p className="mt-pas-3 gap-x-pas-3 flex flex-wrap items-baseline">
            <span className="font-display text-[3rem] leading-none font-bold tracking-[-0.03em] text-stone-900 tabular-nums">
              {total}
            </span>
            <span className="text-petit font-medium text-stone-500">
              {t("totalUnite", { nombre: total })}
            </span>
          </p>
          <ColonnesDesJours retours={retours} />
        </>
      ) : (
        <p className="mt-pas-3 text-petit text-stone-500">{t("vide")}</p>
      )}
    </section>
  );
}

function ColonnesDesJours({ retours }: { retours: RetourDuJour[] }) {
  const t = useTranslations("tableau.aujourdhui.semaine");
  const etiquette = ETIQUETTE_INTL[useLangue()];
  const jourDeSemaine = new Intl.DateTimeFormat(etiquette, { weekday: "short", timeZone: "UTC" });
  const quantieme = new Intl.DateTimeFormat(etiquette, { day: "numeric", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(etiquette, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const plus = Math.max(...retours.map((retour) => retour.nombre));

  return (
    <ol className="mt-pas-6 gap-x-pas-2 md:gap-x-pas-3 grid flex-1 grid-cols-7">
      {retours.map((retour, rang) => {
        const date = jourEnDateUtc(retour.jour);
        const part = retour.nombre / plus;

        return (
          <li key={retour.jour} className="flex flex-col">
            <span className="sr-only">
              {t("retour", {
                jour: rang === 0 ? t("demain") : long.format(date),
                nombre: retour.nombre,
              })}
            </span>

            {/* Le rail de la colonne : la barre s'y pose depuis le bas, et son
                compte juste au-dessus d'elle. Positionnés, pour que la hauteur
                en pourcentage se lise sur le rail quelle que soit la case. */}
            <span aria-hidden className="relative min-h-32 flex-1">
              <span
                className={cn(
                  "absolute inset-x-0 bottom-0 mx-auto max-w-12",
                  retour.nombre > 0
                    ? "bg-accent rounded-[0.5rem] shadow-(--profondeur-bouton)"
                    : "bg-craie-creux h-1.5 rounded-full",
                )}
                style={retour.nombre > 0 ? { height: `${Math.max(part * 82, 6)}%` } : undefined}
              />
              {retour.nombre > 0 ? (
                <span
                  className="text-petit absolute inset-x-0 text-center font-semibold text-stone-900 tabular-nums"
                  style={{ bottom: `calc(${Math.max(part * 82, 6)}% + 0.375rem)` }}
                >
                  {retour.nombre}
                </span>
              ) : null}
            </span>

            <span
              aria-hidden
              className={cn(
                "mt-pas-3 text-petit text-center leading-tight whitespace-nowrap",
                rang === 0 ? "font-semibold text-stone-900" : "text-stone-500",
              )}
            >
              <span className="block first-letter:uppercase">{jourDeSemaine.format(date)}</span>
              <span
                className={cn(
                  "block tabular-nums",
                  rang === 0 ? "text-stone-900" : "font-semibold text-stone-700",
                )}
              >
                {quantieme.format(date)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
