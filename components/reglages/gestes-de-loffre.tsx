"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import {
  type EtatDuPaiement,
  payerAction,
  portailAction,
  renouvellementAction,
} from "@/app/(app)/reglages/paiement";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRIX_ANNUEL, PRIX_MENSUEL } from "@/lib/domain/prix";

/**
 * Les boutons qui engagent de l'argent, et ce qu'ils disent quand ils échouent.
 *
 * Ce sont les seuls gestes du produit qui ouvrent un paiement, résilient ou
 * envoient chez Stripe : isolés ici, tout ajout d'un geste d'argent se voit en
 * revue.
 */

/**
 * Les deux cadences. Quand le paiement est fermé, c'est l'écran hôte qui dit
 * quoi afficher à la place.
 */
export function Achat({ ouvert }: { ouvert: boolean }) {
  const [etat, action, enCours] = useActionState<EtatDuPaiement, FormData>(payerAction, {});
  const t = useTranslations("compte.offre.achat");

  if (!ouvert) return null;

  return (
    <>
      <div className="gap-pas-3 flex flex-wrap">
        <Cadence action={action} cadence="month" enCours={enCours} variante="default">
          {t("mensuel", { prix: PRIX_MENSUEL })}
        </Cadence>
        <Cadence action={action} cadence="year" enCours={enCours} variante="outline">
          {t("annuel", { prix: PRIX_ANNUEL })}
        </Cadence>
      </div>

      <p className="mt-pas-3 text-petit text-stone-500">{t("note")}</p>

      <Message erreur={etat.erreur} />
    </>
  );
}

function Cadence({
  action,
  cadence,
  enCours,
  variante,
  children,
}: {
  action: (donnees: FormData) => void;
  cadence: "month" | "year";
  enCours: boolean;
  variante: "default" | "outline";
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="cadence" value={cadence} />
      <Button type="submit" variant={variante} size="sm" disabled={enCours}>
        {children}
      </Button>
    </form>
  );
}

/** Arrêter, ou revenir sur son arrêt. Jamais les deux : l'un est l'inverse de l'autre. */
export function Renouvellement({ resilieALaFin }: { resilieALaFin: boolean }) {
  const [etat, action, enCours] = useActionState<EtatDuPaiement, FormData>(
    renouvellementAction,
    {},
  );
  const t = useTranslations("compte.offre");

  return (
    <form action={action}>
      <input type="hidden" name="geste" value={resilieALaFin ? "reprendre" : "arreter"} />

      {/* Pas de rouge : arrêter ne supprime rien, la reprise est à un clic. */}
      <Button
        type="submit"
        variant={resilieALaFin ? "default" : "outline"}
        size="sm"
        disabled={enCours}
      >
        {resilieALaFin ? t("reprendre") : t("arreter")}
      </Button>

      <Message erreur={etat.erreur} />
    </form>
  );
}

/**
 * Le passage vers le portail Stripe : un bouton secondaire, pas un lien gris
 * qui se perdait sous le texte. Le libellé nomme les deux seules choses que la
 * configuration du portail autorise.
 */
export function Portail() {
  const [etat, action, enCours] = useActionState<EtatDuPaiement, FormData>(portailAction, {});
  const t = useTranslations("compte.offre");

  return (
    <form action={action}>
      <Button type="submit" variant="outline" size="sm" disabled={enCours}>
        <ReceiptText aria-hidden />
        {t("portail")}
      </Button>

      <Message erreur={etat.erreur} />
    </form>
  );
}

/**
 * Le message n'occupe aucune place tant qu'il est vide : réservée sous chacun
 * des trois gestes, elle écarterait trop la carte. Sous son bouton, il ne décale
 * que ce qui suit.
 */
function Message({ erreur }: { erreur?: string }) {
  return (
    <p className="mt-pas-2 text-petit empty:mt-0" role="status" aria-live="polite">
      {erreur ? <span className="text-alerte">{erreur}</span> : null}
    </p>
  );
}
