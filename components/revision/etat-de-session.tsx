import { useTranslations } from "next-intl";
import { heureLue } from "@/components/revision/heure-lue";
import { PileDeSession } from "@/components/revision/pile-de-session";
import type { ProchainRappel } from "@/lib/domain/prochain-rappel";
import { useLangue } from "@/lib/i18n/use-langue";

/**
 * Où en est la session du jour : le chemin parcouru, la pile qui monte, la
 * série, le prochain rappel (seulement s'il est réglé). En carte de roche sur
 * grand écran, en bande au-dessus des questions ailleurs.
 *
 * Dans la carte, une seule matière : les mesures sont séparées par des filets
 * clairs, pas creusées chacune dans son puits. Le compte en tête, la pile au
 * milieu (elle prend la hauteur qui reste et se pose au bas, comme un cairn),
 * la série et le rappel au pied. En bande, il ne reste que le compte, sa barre
 * et la série, pour tenir sur une ligne.
 */

/** Le filet entre deux mesures de la carte. */
const FILET = "lg:border-t lg:border-stone-50/10";

export function EtatDeSession({
  faites,
  total,
  serie,
  rappel,
}: {
  /** Combien de concepts sont passés. */
  faites: number;
  total: number;
  serie: number;
  /** Quand tombe le prochain rappel quotidien. Nul quand il est coupé. */
  rappel: ProchainRappel | null;
}) {
  const t = useTranslations("revision.session.etat");
  const langue = useLangue();
  const part = total > 0 ? Math.min(100, Math.round((faites / total) * 100)) : 0;

  return (
    <div className="px-pas-4 py-pas-4 md:px-pas-8 lg:p-pas-6 gap-pas-6 flex h-full items-center lg:flex-col lg:items-stretch lg:gap-0">
      {/* Le compte et sa barre : le seul bloc qui reste en bande sur téléphone. */}
      <div className="gap-pas-4 lg:pb-pas-6 flex min-w-0 flex-1 items-center lg:flex-none lg:flex-col lg:items-stretch">
        <p className="gap-pas-2 flex shrink-0 items-baseline">
          <span className="font-display text-titre-bloc leading-none font-extrabold tracking-[-0.04em] text-stone-50 tabular-nums lg:text-[3.5rem]">
            {faites}
            <span className="text-stone-50/40">/{total}</span>
          </span>
          <span className="text-petit font-medium text-stone-50/70">{t("concepts")}</span>
        </p>

        <div
          aria-hidden
          className="rounded-galet lg:mt-pas-4 h-2 flex-1 overflow-hidden bg-stone-50/12 lg:flex-none"
        >
          <div
            className="rounded-galet bg-lichen h-full transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${part}%` }}
          />
        </div>
      </div>

      {/* La pile n'existe qu'en carte : en bande, elle tiendrait dans 60 px et
          ne se lirait plus. */}
      <div className={`${FILET} py-pas-6 hidden min-h-0 flex-1 items-end justify-center lg:flex`}>
        <PileDeSession rang={faites} total={total} clair />
      </div>

      {serie > 0 || rappel ? (
        <dl className={`${FILET} gap-pas-4 lg:pt-pas-6 flex shrink-0 lg:grid lg:grid-cols-2`}>
          {serie > 0 ? (
            <div>
              <dt className="text-petit font-medium text-stone-50/70 max-lg:sr-only">
                {t("serieIntitule")}
              </dt>
              <dd className="lg:mt-pas-1 gap-pas-2 flex items-baseline">
                <span className="text-ember-clair font-display text-corps lg:text-titre-bloc font-bold tabular-nums">
                  {serie}
                </span>
                <span className="text-petit font-medium text-stone-50/70">
                  {t("serie", { serie })}
                </span>
              </dd>
            </div>
          ) : null}

          {/* Sur téléphone et tablette, la bande tient sur une ligne : le rappel
              se lit au tableau de bord. */}
          {rappel ? (
            <div className="hidden lg:block">
              <dt className="text-petit font-medium text-stone-50/70">{t("prochainRappel")}</dt>
              <dd className="text-corps mt-pas-1 font-semibold text-stone-50">
                {/* L'heure du rappel, dans le calendrier de la personne et non
                    en UTC. */}
                {t("quandLeRappelTombe", {
                  jour: rappel.jour,
                  heure: rappel.heure,
                  heureLue: heureLue(rappel.heure, langue),
                })}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}
