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
 * Posées sur le lac : la gratuite est une vitre, comme les cartes des trois
 * gestes de l'accueil ; la payante est une feuille posée dessus, la seule
 * surface claire du panneau. Le rembourrage est le même des deux côtés : sans
 * quoi les deux colonnes ne se liraient plus sur les mêmes lignes.
 */

/** La carte, vitre ou feuille. */
const CARTE = "p-pas-6 md:p-pas-8 rounded-[calc(var(--r-carte)*1.5)] max-md:text-center";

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
 * Elle garde sa place, en vitre comme la gratuite : la comparaison reste
 * lisible, et ce qui manque se dit au lieu de disparaître. Pas de nombre en
 * display — on ne met pas en avant ce qu'on ne peut pas offrir.
 */
function PremiumIndisponible() {
  const t = useTranslations("site.tarifs.offres");

  return (
    <div className={cn(CARTE, "carte-de-geste")}>
      <p className="text-petit font-semibold text-stone-100">{t("indisponible.nom")}</p>
      <p className="text-h2-app font-semibold text-stone-50">{t("indisponible.titre")}</p>
      <p className="text-petit text-stone-100">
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
  // Sur la feuille, l'encre ; sur la vitre, les clairs du lac.
  const encre = vendue ? "text-stone-900" : "text-stone-50";
  const second_ = vendue ? "text-stone-500" : "text-stone-100";

  return (
    <div
      className={cn(
        CARTE,
        "flex flex-col",
        vendue
          ? "bg-surface-feuille shadow-(--profondeur-carte-haute)"
          : "border border-stone-50/12 bg-stone-50/7 shadow-[inset_0_1px_0] shadow-stone-50/12",
      )}
    >
      <p className={cn("text-petit font-semibold", second_)}>{nom}</p>

      <p
        className={cn(
          "mt-pas-4 font-display text-nombre leading-none font-extrabold tracking-[-0.04em] tabular-nums",
          encre,
        )}
      >
        {concepts}
      </p>
      <p className={cn("mt-pas-2 text-corps font-medium", encre)}>{t("conceptsParMois")}</p>

      <div
        className={cn(
          "mt-pas-6 pt-pas-6 flex-1 border-t",
          vendue ? "border-stone-900/10" : "border-stone-50/15",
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
