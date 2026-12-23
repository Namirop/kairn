import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Le bouton qui écrit les réglages, et l'état de ce qui ne l'est pas encore.
 *
 * Dès qu'une valeur change, il devient une barre de roche qui colle au bas de
 * l'écran tant que le formulaire est en vue : sur un téléphone, le bouton est
 * deux écrans sous le premier réglage, et une modification partirait sans être
 * écrite. `sticky` et non `fixed` : la barre garde la largeur du formulaire
 * qu'elle enregistre, et le quitte avec lui au lieu de couvrir les sections
 * suivantes. Elle se range au-dessus de la navigation basse.
 *
 * Un refus la fait paraître aussi, même sans rien de modifié : on peut
 * enregistrer sans avoir touché à rien, et l'échec doit se voir.
 *
 * Elle doit rester l'enfant direct du formulaire : c'est lui qui borne la
 * course d'un élément collant.
 */
export function BarreDEnregistrement({
  modifie,
  enCours,
  message,
  erreur,
}: {
  modifie: boolean;
  enCours: boolean;
  message?: string;
  erreur?: string;
}) {
  const t = useTranslations("compte.reglages.formulaire");
  const enBarre = modifie || Boolean(erreur);

  return (
    <div
      className={cn(
        enBarre && "md:bottom-pas-6 sticky bottom-[calc(var(--barre-basse)+var(--pas-2))] z-20",
      )}
    >
      {/* Le rembourrage est là au repos aussi, rattrapé par la marge négative :
          le bouton reste au bord des réglages, et rien ne saute quand la barre
          prend sa roche. */}
      <div
        className={cn(
          "px-pas-4 py-pas-3 rounded-carte -mx-pas-4 relative flex items-center overflow-hidden transition-colors duration-150",
          enBarre &&
            "gap-pas-4 bg-surface-roche grain grain-clair justify-between text-stone-50 shadow-(--profondeur-carte-haute)",
        )}
      >
        {/* Le refus se dit dans la barre, à côté du bouton, et remplace
            « modifié » : sous le formulaire, il serait hors de vue sur un
            téléphone. Teinte de la surface d'alerte et non de l'encre : sur
            la roche, un rouge sombre ne se lit pas. */}
        <p
          className={cn(
            "text-petit relative z-10 min-w-0",
            enBarre ? (erreur ? "text-alerte-surface" : "text-stone-300") : "sr-only",
          )}
        >
          {erreur ?? t("modifie")}
        </p>

        <Button
          type="submit"
          disabled={enCours}
          className={cn(
            "relative z-10",
            enBarre && "bg-stone-50 text-stone-900 hover:bg-stone-300",
          )}
        >
          {enCours ? t("unInstant") : t("enregistrer")}
        </Button>
      </div>

      {/* L'espace de la réussite est réservé : elle ne fait pas sauter la page.
          Le refus, lui, se lit dans la barre. */}
      <p
        className={cn("text-petit min-h-5", enBarre && "sr-only")}
        role="status"
        aria-live="polite"
      >
        {/* Le refus est en vue dans la barre, mais c'est cette région-ci qui est
            vivante : il y est répété pour les lecteurs d'écran, hors de la vue. */}
        {erreur ? <span className="sr-only">{erreur}</span> : null}
        {!erreur && !modifie && message ? <span className="text-stone-500">{message}</span> : null}
      </p>
    </div>
  );
}
