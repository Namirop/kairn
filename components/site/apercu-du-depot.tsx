import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { espacesInsecables } from "@/lib/domain/espaces-insecables";
import type { ExempleDeDepot } from "@/lib/domain/invites-de-depot";

/**
 * La fiche posée sous le titre de l'essai : ce qu'un dépôt peut donner, sur
 * l'exemple choisi. Une ligne par chose, le concept, la question, son retour,
 * rangées comme sur une fiche : elle se lit d'un coup d'œil, avant qu'on dépose
 * quoi que ce soit. Le retour ferme la fiche sur un sentier de trois pierres,
 * dont la deuxième, celle qui répond à « quand ? », est la seule en couleur.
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
          <p className="text-petit leading-snug">{espacesInsecables(apercu.concept)}</p>
        </LigneDeFiche>

        <LigneDeFiche libelle={t(`libelleFormat.${apercu.format}`)}>
          <p className="leading-snug font-medium">
            {espacesInsecables(apercu.enonce[0])}
            {apercu.enonce.length === 2 ? (
              <>
                {" "}
                <span aria-hidden className="trou-de-lapercu" />
                <span className="sr-only">…</span>
                {espacesInsecables(apercu.enonce[1])}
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

        <div className="retour-de-fiche">
          <dt className="text-mono font-mono text-stone-500">{t("apercu.revient")}</dt>
          <dd>
            <ol>
              <li>{t("apercu.depot")}</li>
              <li data-retour>{t("apercu.retour", { jours: apercu.retour })}</li>
              <li>{t("apercu.ensuite")}</li>
            </ol>
          </dd>
        </div>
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
