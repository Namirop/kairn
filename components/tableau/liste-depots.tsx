import { useTranslations } from "next-intl";
import { PointDeTravail } from "@/components/depots/point-de-travail";
import { Badge } from "@/components/ui/badge";
import type { DepotListe } from "@/lib/db/depots";
import { conceptsLisibles, travailEnCours } from "@/lib/domain/etat-depot";

/**
 * L'avancement d'un dépôt. Un dépôt prêt affiche ce qu'il a produit, pas son
 * état ; le compte de concepts paraît dès qu'il existe, sans attendre les
 * questions. L'alerte est réservée à la panne : un texte qui ne portait rien à
 * retenir n'est pas une avarie.
 */
export function Avancement({ depot }: { depot: DepotListe }) {
  const tEtat = useTranslations("etatDepot");
  const t = useTranslations("tableau.aujourdhui.depots");
  const concepts = t("concepts", { nombre: depot.nombreAtoms });

  if (depot.etat === "echec") return <Badge variant="alerte">{tEtat(depot.etat)}</Badge>;

  if (depot.etat === "pret") {
    return <span className="font-semibold text-stone-700 tabular-nums">{concepts}</span>;
  }

  return (
    <>
      {conceptsLisibles(depot.etat) ? (
        <span className="font-semibold text-stone-700 tabular-nums">{concepts}</span>
      ) : null}
      <Badge variant="pose">
        {travailEnCours(depot.etat) ? <PointDeTravail /> : null}
        {tEtat(depot.etat)}
      </Badge>
    </>
  );
}
