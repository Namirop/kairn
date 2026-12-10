import { Label } from "@/components/ui/label";

/**
 * Une décision : son nom, ce qu'elle change, son contrôle, et sa suite.
 *
 * Une rangée de la carte du thème, séparée des autres par un filet (posé par
 * le conteneur) : pas de boîte dans la boîte, qui reprenait la teinte du sol et
 * aplatissait la carte. L'explication n'a pas de `max-w` : la carte la borne
 * déjà, et une seconde borne laissait un vide à droite de chaque phrase.
 */
export function Reglage({
  nom,
  intitule,
  explication,
  controle,
  children,
}: {
  nom: string;
  intitule: string;
  explication: string;
  controle: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="py-pas-6 first:pt-0 last:pb-0">
      <div className="gap-pas-4 flex items-start justify-between">
        <div>
          <Label htmlFor={nom} className="text-corps font-semibold text-stone-900">
            {intitule}
          </Label>
          <p className="mt-pas-1 text-petit text-stone-500">{explication}</p>
        </div>

        <div className="shrink-0">{controle}</div>
      </div>

      {children}
    </div>
  );
}
