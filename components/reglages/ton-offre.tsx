import { useTranslations } from "next-intl";
import { Link } from "@/components/coquille/lien";
import { AttenteDuPaiement } from "@/components/reglages/attente-du-paiement";
import { Portail, Renouvellement } from "@/components/reglages/gestes-de-loffre";
import { OffreComplete } from "@/components/reglages/offre-complete";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { type Plan } from "@/lib/domain/plafond-du-plan";
import { useLangue } from "@/lib/i18n/use-langue";

/**
 * Registre des réglages, pas d'une page de vente : la comparaison vit sur les
 * tarifs. En anglais Premium n'est pas ouvert : rien à prendre ni de portail
 * pour qui n'a jamais payé ; un compte qui paie garde ses gestes.
 */

type Props = {
  /** Terme dépassé déjà pris en compte. */
  plan: Plan;
  plafond: number;
  /** Déjà dit dans le fuseau de l'utilisateur. Nul si le compte n'a jamais payé. */
  terme: string | null;
  resilieALaFin: boolean;
  /** Faux quand les clés Stripe manquent : l'écran informe sans proposer. */
  ouvert: boolean;
  /** Retour de Stripe, paiement accepté — le webhook n'est peut-être pas encore passé. */
  retourDePaiement: boolean;
  /** Un dossier Stripe, même sans paiement : sans lui, le portail mène à une erreur. */
  dossier: boolean;
};

export function TonOffre({
  plan,
  plafond,
  terme,
  resilieALaFin,
  ouvert,
  retourDePaiement,
  dossier,
}: Props) {
  const t = useTranslations("compte.offre");
  const paye = plan !== "GRATUIT";
  // Rien ne mène vers une caisse en euros depuis l'interface anglaise.
  const vend = useLangue() === "FR";
  const portail = dossier && ouvert && (vend || paye);

  return (
    // Deux feuilles côte à côte dès qu'il y a la place : l'offre en cours et
    // celle qu'on peut prendre se comparent d'un coup d'œil.
    <section className="gap-pas-3 grid md:grid-cols-2">
      {/* Le nom de la section est porté par la carte du thème qui la pose. */}
      <div className="p-pas-4 md:p-pas-6 rounded-champ bg-surface-feuille">
        <p className="font-display text-titre-page leading-none font-extrabold tracking-[-0.035em] text-stone-900">
          {paye ? t("complet") : t("gratuit")}
        </p>
        <p className="mt-pas-2 text-petit font-medium text-stone-500 tabular-nums">
          {t("parMois", { plafond })}
        </p>

        <p className="mt-pas-4 pt-pas-4 text-petit max-w-prose border-t border-stone-900/10 text-stone-500">
          <Etat
            paye={paye}
            terme={terme}
            resilieALaFin={resilieALaFin}
            ouvert={ouvert}
            vend={vend}
            retourDePaiement={retourDePaiement}
          />
        </p>

        {retourDePaiement && !paye ? (
          <div className="mt-pas-3">
            <AttenteDuPaiement />
          </div>
        ) : null}

        {!paye && !vend ? (
          <p className="mt-pas-3 text-petit max-w-prose text-stone-500">{t("indisponible")}</p>
        ) : null}

        {!paye && !ouvert && vend ? (
          <p className="mt-pas-4">
            <Button asChild variant="ghost" size="sm">
              <Link href={ROUTES.tarifs}>{t("voirTarifs")}</Link>
            </Button>
          </p>
        ) : null}

        {paye || portail ? (
          <div className="gap-pas-4 mt-pas-6 flex flex-wrap items-center">
            {paye ? <Renouvellement resilieALaFin={resilieALaFin} /> : null}
            {portail ? <Portail /> : null}
          </div>
        ) : null}
      </div>

      {/* Une feuille sœur et non un bloc dans la première : emboîtées, les deux
          surfaces sont trop proches en luminance pour se séparer. */}
      {!paye && ouvert && vend ? <OffreComplete /> : null}
    </section>
  );
}

/** Toujours exactement une phrase. */
function Etat({
  paye,
  terme,
  resilieALaFin,
  ouvert,
  vend,
  retourDePaiement,
}: Omit<Props, "plan" | "plafond" | "dossier"> & { paye: boolean; vend: boolean }) {
  const t = useTranslations("compte.offre.etat");

  if (paye && resilieALaFin) return <>{t("arrete", { terme: terme ?? "" })}</>;

  if (paye && retourDePaiement) return <>{t("paye", { terme: terme ?? "" })}</>;

  if (paye) return <>{t("renouvele", { terme: terme ?? "" })}</>;

  // Le navigateur revient souvent avant le webhook : sinon on lirait « Gratuit »
  // juste après avoir payé.
  if (retourDePaiement) return <>{t("enRoute")}</>;

  // En anglais, rien à attendre, et la phrase suivante dit déjà la limite.
  if (!ouvert && vend) return <>{t("ferme")}</>;

  return <>{t("gratuit")}</>;
}
