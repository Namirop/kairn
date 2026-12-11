import { useTranslations } from "next-intl";
import { IndiceTactile, Infobulle } from "@/components/ui/infobulle";
import { avancementDuNiveau } from "@/lib/domain/progression";

/**
 * La progression, à côté du cairn. C'est la seule récompense du produit (on ne
 * félicite pas, on montre ce qui est construit), d'où le grand chiffre.
 *
 * Chaque mesure est une tuile creusée dans la roche, au fer à gauche. La série
 * porte l'ember, seule occurrence du produit. Le niveau a sa barre de part
 * parcourue, en clair et jamais en accent : sur ce panneau, le lichen
 * appartient au sommet du cairn. Les explications passent par `Infobulle`, qui
 * s'ouvre aussi au doigt — un survol seul les cacherait sur téléphone.
 */

const TUILE =
  "rounded-carte bg-roche-creux p-pas-4 md:p-pas-6 flex h-full w-full flex-col items-start justify-start text-left";
const ETIQUETTE = "text-petit gap-pas-1 inline-flex items-center font-medium text-stone-300";
const CHIFFRE =
  "font-display text-nombre mt-pas-2 leading-none font-bold tracking-[-0.03em] tabular-nums";

function Serie({ streak }: { streak: number }) {
  const t = useTranslations("tableau.aujourdhui.progression");

  if (streak === 0) {
    return (
      <div className={TUILE}>
        <p className={ETIQUETTE}>{t("serie")}</p>
        <p className="mt-pas-3 text-corps text-stone-50">{t("serieVide")}</p>
      </div>
    );
  }

  return (
    <Infobulle className={TUILE} contenu={t("serieAide")}>
      <p className={ETIQUETTE}>
        {t("serie")}
        <IndiceTactile />
      </p>
      <p className={`${CHIFFRE} text-ember-clair`}>{streak}</p>
      <p className="text-petit text-ember-clair mt-pas-2 font-medium">
        {t("serieUnite", { nombre: streak })}
      </p>
    </Infobulle>
  );
}

function Niveau({ xp }: { xp: number }) {
  const { niveau, part, restant } = avancementDuNiveau(xp);
  const t = useTranslations("tableau.aujourdhui.progression");

  return (
    <Infobulle className={TUILE} contenu={t("niveauAide")}>
      <p className={ETIQUETTE}>
        {t("niveau")}
        <IndiceTactile />
      </p>
      <p className={CHIFFRE}>{niveau}</p>

      {/* Le rail est en `stone-700` et non dans le gris des séparateurs, sinon
          il ne dirait pas ce qui reste. */}
      <span
        aria-hidden
        className="mt-pas-4 rounded-galet block h-1.5 w-full overflow-hidden bg-stone-700"
      >
        <span
          className="rounded-galet block h-full bg-stone-50"
          style={{ width: `${Math.round(part * 100)}%` }}
        />
      </span>

      <p className="text-petit mt-pas-2 text-stone-300 tabular-nums">
        {t("restant", { restant, suivant: niveau + 1 })}
      </p>
    </Infobulle>
  );
}

/** Les deux mesures côte à côte, de même hauteur : elles se lisent ensemble. */
export function ProgressionDuCairn({ streak, xp }: { streak: number; xp: number }) {
  return (
    <div className="gap-pas-3 md:gap-pas-4 grid w-full grid-cols-2 items-stretch">
      <Serie streak={streak} />
      <Niveau xp={xp} />
    </div>
  );
}
