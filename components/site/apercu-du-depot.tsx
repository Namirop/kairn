import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { RETOUR_MAXIMUM_DUN_APERCU, type ExempleDeDepot } from "@/lib/domain/invites-de-depot";

/**
 * La fiche posée sous le titre de l'essai : ce qu'un dépôt peut donner, sur
 * l'exemple choisi. Une ligne par chose, le concept, la question, son retour,
 * rangées comme sur une fiche : elle se lit d'un coup d'œil, avant qu'on dépose
 * quoi que ce soit.
 *
 * Quand l'exemple change, les lignes se reposent l'une après l'autre (`key`) :
 * un remplacement sec se lirait comme un rechargement.
 */
export function ApercuDuDepot({ exemple }: { exemple: ExempleDeDepot }) {
  const t = useTranslations("site.essai");
  const { apercu } = exemple;

  return (
    <figure className="fiche-dexemple" aria-label={t("apercu.titre")}>
      <figcaption className="text-mono font-mono text-stone-500">
        {t("apercu.legende", { etiquette: exemple.etiquette })}
      </figcaption>

      <dl key={exemple.etiquette}>
        <LigneDeFiche libelle={t("apercu.concept")}>
          <p className="text-petit leading-snug">{apercu.concept}</p>
        </LigneDeFiche>

        <LigneDeFiche libelle={t(`libelleFormat.${apercu.format}`)}>
          <p className="leading-snug font-medium">
            {apercu.enonce[0]}
            {apercu.enonce.length === 2 ? (
              <>
                {" "}
                <span aria-hidden className="trou-de-lapercu" /> <span className="sr-only">…</span>
                {apercu.enonce[1]}
              </>
            ) : null}
          </p>

          {apercu.options ? (
            <ul className="mt-pas-2 gap-pas-2 flex flex-wrap">
              {apercu.options.map((option) => (
                <li key={option} className="option-de-fiche text-petit">
                  {option}
                </li>
              ))}
            </ul>
          ) : null}
        </LigneDeFiche>

        <LigneDeFiche libelle={t("apercu.revient")}>
          <div className="gap-pas-4 flex items-center">
            <p className="font-medium">{t("apercu.retour", { jours: apercu.retour })}</p>
            <RegleDuRetour jours={apercu.retour} />
          </div>
        </LigneDeFiche>
      </dl>
    </figure>
  );
}

function LigneDeFiche({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="ligne-de-fiche">
      <dt className="text-mono font-mono text-stone-500">{libelle}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * La semaine qui suit le dépôt, un trait par jour : le jour même en encre, le
 * jour du retour en pierre. Le texte d'à côté dit déjà la même chose.
 */
function RegleDuRetour({ jours }: { jours: number }) {
  return (
    <span aria-hidden className="regle-du-retour">
      {Array.from({ length: RETOUR_MAXIMUM_DUN_APERCU + 1 }, (_, jour) => (
        <i key={jour} data-jour={jour === 0 ? "depot" : jour === jours ? "retour" : undefined} />
      ))}
    </span>
  );
}
