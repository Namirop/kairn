"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Trash2 } from "lucide-react";
import { supprimerMonCompteAction, type EtatSuppression } from "@/app/(app)/reglages/actions";
import { useEnvoi } from "@/components/formulaires/use-envoi";
import { GroupeDeReglages, RANGEE } from "@/components/reglages/reglage";
import { Button } from "@/components/ui/button";
import { MOT_DE_CONFIRMATION } from "@/lib/domain/confirmation-de-suppression";
import { useLangue } from "@/lib/i18n/use-langue";

/**
 * Emporter ses données, ou les effacer. La suppression, irréversible, demande
 * de recopier un mot (une case se coche sans lire), et son formulaire ne se
 * déplie qu'au clic.
 *
 * Sans titre : c'est le thème de la page des réglages qui le porte. Deux
 * rangées séparées d'un filet, chacune avec son bouton : emporter, puis effacer.
 */
export function MesDonnees() {
  const [ouvert, setOuvert] = useState(false);
  const [etat, action, enCours] = useEnvoi<EtatSuppression>(supprimerMonCompteAction, {});
  const t = useTranslations("compte.donnees");
  const mot = MOT_DE_CONFIRMATION[useLangue()];

  return (
    <GroupeDeReglages>
      <div
        className={`${RANGEE} gap-x-pas-6 gap-y-pas-3 flex flex-col sm:flex-row sm:items-center sm:justify-between`}
      >
        <p className="text-petit max-w-prose text-stone-500">{t("texte")}</p>
        <Button asChild variant="outline" size="sm" className="shrink-0 self-start sm:self-auto">
          <a href="/api/mon-compte/export" download>
            <Download aria-hidden />
            {t("telecharger")}
          </a>
        </Button>
      </div>

      <div className={RANGEE}>
        {ouvert ? (
          <form action={action} noValidate className="max-w-prose">
            <p className="text-petit text-stone-500">{t("avertissement")}</p>

            <label htmlFor="confirmation" className="mt-pas-4 text-petit block text-stone-500">
              {t("recopie", { mot })}
            </label>
            <input
              id="confirmation"
              name="confirmation"
              autoComplete="off"
              // 16 px sur mobile : en deçà, Safari zoome à la mise au point.
              className="rounded-champ mt-pas-2 px-pas-4 md:text-petit focus-visible:border-alerte bg-surface-feuille h-11 w-full max-w-64 border border-transparent text-base text-stone-900 shadow-(--profondeur-creux) outline-none"
            />

            {/* Place réservée : l'erreur ne décale pas les boutons. */}
            <p className="mt-pas-2 text-petit min-h-5" role="status" aria-live="polite">
              {etat.erreur ? <span className="text-alerte">{etat.erreur}</span> : null}
            </p>

            <div className="gap-pas-3 mt-pas-4 flex flex-wrap">
              <Button type="submit" variant="destructive" size="sm" disabled={enCours}>
                {enCours ? t("suppression") : t("supprimer")}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setOuvert(false)}>
                {t("annuler")}
              </Button>
            </div>
          </form>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOuvert(true)}
            className="text-alerte"
          >
            <Trash2 aria-hidden />
            {t("ouvrir")}
          </Button>
        )}
      </div>
    </GroupeDeReglages>
  );
}
