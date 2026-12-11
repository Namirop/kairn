import { useTranslations } from "next-intl";
import { PLAFOND_GRATUIT, PLAFOND_PAYANT } from "@/lib/domain/plafond-du-plan";
import { PRIX_ANNUEL, PRIX_MENSUEL } from "@/lib/domain/prix";
import { useLangue } from "@/lib/i18n/use-langue";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Les deux offres, côte à côte, de forme identique pour que la seule
 * différence saute aux yeux : le nombre de concepts, seule chose que le produit
 * lit du plan. C'est lui qui porte la display, le prix passe dessous.
 *
 * Les cartes des écrans connectés : la gratuite est une feuille posée sur la
 * craie, la payante une carte de roche, comme « Ton offre » dans les réglages.
 * Le rembourrage est le même des deux côtés : sans quoi les deux colonnes ne
 * se liraient plus sur les mêmes lignes.
 */

/** La carte, feuille ou roche. */
const CARTE = "p-pas-6 md:p-pas-8 rounded-carte relative overflow-hidden max-md:text-center";

export function Offres() {
  const t = useTranslations("site.tarifs.offres");
  // Premium n'est pas vendu en anglais : la colonne payante y dit la limite,
  // sans prix en euros ni rien qui mène à une caisse.
  const vendable = useLangue() === "FR";

  return (
    <div className="gap-pas-4 md:gap-pas-6 grid items-stretch md:grid-cols-2">
      <Offre
        nom={t("gratuit.nom")}
        prix={t("gratuit.prix")}
        cadence={t("gratuit.cadence")}
        concepts={PLAFOND_GRATUIT}
        raison={t("gratuit.raison")}
      />

      {vendable ? (
        <Offre
          nom={t("complet.nom")}
          prix={t("complet.prix", { prix: PRIX_MENSUEL })}
          cadence={t("complet.cadence")}
          second={t("complet.second", { annuel: PRIX_ANNUEL })}
          concepts={PLAFOND_PAYANT}
          raison={t("complet.raison")}
          vendue
        />
      ) : (
        <PremiumIndisponible />
      )}
    </div>
  );
}

/**
 * La colonne payante, là où elle ne se vend pas.
 *
 * Elle garde sa place, en feuille comme la gratuite : la comparaison reste
 * lisible, et ce qui manque se dit au lieu de disparaître. Pas de nombre en
 * display — on ne met pas en avant ce qu'on ne peut pas offrir.
 */
function PremiumIndisponible() {
  const t = useTranslations("site.tarifs.offres");

  return (
    <div className={cn(CARTE, "bg-surface-feuille shadow-(--profondeur-carte)")}>
      <p className="text-petit font-semibold text-stone-500">{t("indisponible.nom")}</p>
      <p className="mt-pas-4 text-h2-app font-semibold text-stone-900">{t("indisponible.titre")}</p>
      <p className="mt-pas-3 text-petit text-stone-500">
        {t("indisponible.texte", { concepts: PLAFOND_PAYANT })}
      </p>
    </div>
  );
}

function Offre({
  nom,
  prix,
  cadence,
  second,
  concepts,
  raison,
  vendue = false,
}: {
  nom: string;
  prix: string;
  cadence: string;
  second?: string;
  concepts: number;
  raison: string;
  /** L'offre payante. C'est elle qui est posée. */
  vendue?: boolean;
}) {
  const t = useTranslations("site.tarifs.offres");
  // Sur la roche, les clairs ; sur la feuille, l'encre.
  const encre = vendue ? "text-stone-50" : "text-stone-900";
  const second_ = vendue ? "text-stone-300" : "text-stone-500";

  return (
    <div
      className={cn(
        CARTE,
        "flex flex-col",
        vendue
          ? "bg-surface-roche grain grain-clair shadow-(--profondeur-carte-haute)"
          : "bg-surface-feuille shadow-(--profondeur-carte)",
      )}
    >
      <p className={cn("text-petit relative z-10 font-semibold", second_)}>{nom}</p>

      <p
        className={cn(
          "mt-pas-4 font-display text-nombre relative z-10 leading-none font-extrabold tracking-[-0.04em] tabular-nums",
          encre,
        )}
      >
        {concepts}
      </p>
      <p className={cn("mt-pas-2 text-corps relative z-10 font-medium", encre)}>
        {t("conceptsParMois")}
      </p>

      <div
        className={cn(
          "mt-pas-6 pt-pas-6 relative z-10 flex-1 border-t",
          vendue ? "border-stone-50/12" : "border-stone-900/10",
        )}
      >
        <p className="gap-pas-2 flex flex-wrap items-baseline max-md:justify-center">
          <span className={cn("text-h2-app font-bold tabular-nums", encre)}>{prix}</span>
          <span className={cn("text-petit", second_)}>{cadence}</span>
        </p>

        {second ? <p className={cn("mt-pas-1 text-petit", second_)}>{second}</p> : null}

        <p className={cn("mt-pas-3 text-petit text-pretty", second_)}>{raison}</p>
      </div>
    </div>
  );
}
