import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import type { ChargeDuJour } from "@/lib/domain/selection-session";
import { PhraseDuJour, PourquoiCertainsAttendent } from "./phrases-du-compteur";

/**
 * Ce qu'il y a à revoir aujourd'hui : le chiffre, qui est le titre de l'écran,
 * puis sa phrase, puis le geste.
 *
 * Le chiffre est celui de la session, pas celui du retard : un retard de 38
 * décourage quand la session en servira 20, et le reste revient demain sans
 * perte. Le total reste dit sous le compteur, le cacher serait mentir.
 *
 * Ses phrases à zéro et en attente vivent dans `phrases-du-compteur.tsx`.
 */
export function CompteurDu({
  charge,
  aDesAtoms,
  conceptsSansQuestions,
  plafond,
  faitsAujourdhui,
  detteSignalee,
}: {
  charge: ChargeDuJour;
  aDesAtoms: boolean;
  /** Combien de concepts n'ont pas encore une seule question écrite. */
  conceptsSansQuestions: number;
  /** Le plafond de session du compte, et ce qu'il en reste consommé aujourd'hui. */
  plafond: number;
  faitsAujourdhui: number;
  /**
   * Le signal de dette est affiché juste en dessous : il dit déjà ce qui attend,
   * en mieux, et la phrase d'attente ferait doublon.
   */
  detteSignalee: boolean;
}) {
  const { aujourdhui, enAttente } = charge;
  const questionsEnRoute = aDesAtoms && conceptsSansQuestions > 0;
  const t = useTranslations("tableau.aujourdhui");

  return (
    // Sur téléphone, le compteur est seul dans la largeur : centré, comme le
    // chiffre d'un écran d'accueil. Sur grand écran, il partage la rangée
    // avec « Ce qui revient » et se tient au fer à gauche, sur leur axe.
    <section aria-labelledby="titre-aujourdhui" className="max-md:text-center">
      <h1 id="titre-aujourdhui" className="text-petit font-semibold text-stone-500">
        {t("titre")}
      </h1>

      {/* Interlignage sous un : des chiffres n'ont pas de jambage, et une ligne
          pleine éloignerait l'étiquette du nombre qu'elle nomme. Échelle :
          `--t-compteur`. */}
      <p className="mt-pas-3 font-display text-compteur leading-[0.8] font-extrabold tracking-[-0.045em] tabular-nums">
        {aujourdhui}
      </p>

      <p className="mt-pas-4 font-display text-titre-bloc max-w-md leading-snug font-semibold text-stone-900 max-md:mx-auto">
        {aujourdhui === 0 ? (
          <PhraseDuJour
            aDesAtoms={aDesAtoms}
            questionsEnRoute={questionsEnRoute}
            faitsAujourdhui={faitsAujourdhui}
          />
        ) : (
          t("compteur.aRevoir", { nombre: aujourdhui })
        )}
      </p>

      {enAttente > 0 && !detteSignalee ? (
        <p className="mt-pas-2 text-petit max-w-prose text-stone-500 max-md:mx-auto">
          <PourquoiCertainsAttendent enAttente={enAttente} plafond={plafond} />
        </p>
      ) : null}

      {/* Des concepts encore sans question : sans cette phrase, ils
          manqueraient à la session sans explication. */}
      {questionsEnRoute && aujourdhui > 0 ? (
        <p className="mt-pas-2 text-petit max-w-prose text-stone-500 max-md:mx-auto">
          {t("compteur.sansQuestions", { nombre: conceptsSansQuestions })}
        </p>
      ) : null}

      {aujourdhui > 0 ? (
        <Button asChild size="lg" className="mt-pas-8 w-full md:w-auto">
          <Link href={ROUTES.reviser}>
            {t("compteur.commencer")}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </Button>
      ) : aDesAtoms && !questionsEnRoute ? (
        // L'entraînement ne se propose que quand la session n'a rien à donner :
        // côte à côte, les deux boutons auraient l'air de se valoir.
        <div className="mt-pas-8 flex flex-col items-center md:items-start">
          <Button asChild size="lg" variant="outline" className="w-full md:w-fit">
            <Link href={ROUTES.entrainement}>{t("compteur.entrainer")}</Link>
          </Button>
          <span className="mt-pas-2 text-petit text-stone-500">{t("compteur.entrainerAide")}</span>
        </div>
      ) : aDesAtoms ? null : (
        // Rien déposé : le geste qui manque est le dépôt, pas la révision.
        <Button asChild size="lg" className="mt-pas-8 w-full md:w-auto">
          <Link href={`${ROUTES.depots}/nouveau`}>{t("compteur.deposer")}</Link>
        </Button>
      )}
    </section>
  );
}
