import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Les rangées d'un groupe de réglages : une liste encadrée d'un filet, chaque
 * rangée séparée de la suivante. Le cadre dit « ces décisions vont ensemble »
 * sans remettre une boîte teintée dans la carte, qui aplatissait tout.
 *
 * Sur téléphone, le cadre tombe et seuls les filets restent : un cadre dans la
 * carte y mangeait deux gouttières, et le texte tenait en trois mots par ligne.
 */
export const LISTE_DE_REGLAGES =
  "divide-y divide-stone-900/8 sm:rounded-champ sm:border sm:border-stone-900/10";

/** Le rembourrage d'une rangée de la liste. */
export const RANGEE = "py-pas-4 sm:px-pas-4 md:px-pas-6";

/**
 * Le nom d'un groupe de rangées, posé juste au-dessus de sa liste : assez près
 * pour s'y rattacher, assez petit pour ne pas rivaliser avec le titre du thème.
 */
export function GroupeDeReglages({ nom, children }: { nom?: string; children: ReactNode }) {
  if (!nom) return <div className={LISTE_DE_REGLAGES}>{children}</div>;

  // Un groupe nommé est un `fieldset` : son nom est annoncé avec chaque contrôle.
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="text-petit mb-pas-2 font-semibold text-stone-500">{nom}</legend>
      <div className={LISTE_DE_REGLAGES}>{children}</div>
    </fieldset>
  );
}

/**
 * Une décision : son nom, ce qu'elle change, son contrôle à droite, et sa
 * suite dessous. L'explication n'a pas de `max-w` : la liste la borne déjà.
 */
export function Reglage({
  nom,
  intitule,
  explication,
  controle,
  large = false,
  children,
}: {
  nom: string;
  intitule: string;
  explication: string;
  controle: ReactNode;
  /** Un contrôle trop large pour la droite d'une rangée de téléphone : il passe dessous. */
  large?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={RANGEE}>
      <div
        className={cn(
          "gap-pas-4 flex items-center justify-between",
          large && "max-sm:gap-pas-3 max-sm:flex-col max-sm:items-start",
        )}
      >
        <div className="min-w-0">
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
