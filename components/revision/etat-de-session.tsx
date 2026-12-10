import { useTranslations } from "next-intl";
import { heureLue } from "@/components/revision/heure-lue";
import { PileDeSession } from "@/components/revision/pile-de-session";
import type { ProchainRappel } from "@/lib/domain/prochain-rappel";
import { useLangue } from "@/lib/i18n/use-langue";

/**
 * Où en est la session du jour : la série, le chemin parcouru, le prochain
 * rappel (seulement s'il est réglé). En colonne sur grand écran, en bande
 * au-dessus.
 *
 * En colonne, chaque mesure est un creux dans la roche ; en bande, il ne reste
 * que le compte, sa barre et la série, pour tenir sur une ligne.
 */

/** Un bloc de la colonne : un creux dans la roche, comme les mesures du cairn. */
const CREUX = "rounded-carte bg-roche-creux p-pas-4";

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
    <div className="px-pas-4 py-pas-3 md:px-pas-8 lg:px-pas-4 lg:py-pas-6 gap-pas-4 lg:gap-pas-3 flex h-full items-center lg:flex-col lg:items-stretch">
      {/* Le compte et sa barre : le seul bloc qui reste en bande sur téléphone. */}
      <div className="gap-pas-4 lg:p-pas-6 lg:rounded-carte lg:bg-roche-creux flex min-w-0 flex-1 items-center lg:flex-none lg:flex-col lg:items-stretch">
        <p className="gap-pas-2 flex shrink-0 items-baseline">
          <span className="font-display text-titre-bloc leading-none font-extrabold tracking-[-0.04em] text-stone-50 tabular-nums lg:text-[3.5rem]">
            {faites}
            <span className="text-stone-400">/{total}</span>
          </span>
          <span className="text-petit font-medium text-stone-300">{t("concepts")}</span>
        </p>

        <div
          aria-hidden
          className="rounded-galet bg-roche-creux lg:bg-surface-roche lg:mt-pas-4 h-2 flex-1 overflow-hidden lg:flex-none"
        >
          <div
            className="rounded-galet h-full bg-stone-50 transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${part}%` }}
          />
        </div>
      </div>

      {/* La pile n'existe qu'en colonne : en bande, elle tiendrait dans 60 px
          et ne se lirait plus. */}
      <div className={`${CREUX} pt-pas-8 hidden flex-1 items-end justify-center lg:flex`}>
        <PileDeSession rang={faites} total={total} clair />
      </div>

      {serie > 0 ? (
        <p className="lg:p-pas-4 lg:rounded-carte lg:bg-roche-creux shrink-0">
          <span className="text-ember-clair font-display text-corps lg:text-titre-bloc font-bold tabular-nums">
            {serie}
          </span>{" "}
          <span className="text-petit font-medium text-stone-300">{t("serie", { serie })}</span>
        </p>
      ) : null}

      {/* Sur téléphone et tablette, la bande tient sur une ligne : le rappel se
          lit au tableau de bord. */}
      {rappel ? (
        <p className={`${CREUX} hidden lg:block`}>
          <span className="text-petit block font-medium text-stone-300">{t("prochainRappel")}</span>
          <span className="text-corps mt-pas-1 block font-semibold text-stone-50">
            {/* L'heure du rappel, dans le calendrier de la personne et non en UTC. */}
            {t("quandLeRappelTombe", {
              jour: rappel.jour,
              heure: rappel.heure,
              heureLue: heureLue(rappel.heure, langue),
            })}
          </span>
        </p>
      ) : null}
    </div>
  );
}
