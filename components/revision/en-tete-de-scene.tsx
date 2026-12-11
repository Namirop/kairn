import { ArreterLa } from "@/components/revision/arreter-la";

/**
 * Le nom du passage et la porte de sortie. L'écran qui la pose écrit ce qu'elle
 * promet : une session déplace des échéances, un entraînement ne laisse rien.
 */
export function EnTeteDeScene({
  intitule,
  precision,
  sortie,
}: {
  intitule?: string;
  /** Ce qui complète le nom du passage : la date, ou ce que le mode promet. */
  precision?: string;
  /** Ce que la sortie demande avant de s'ouvrir, et ce qu'elle écrit en partant. */
  sortie: {
    titre: string;
    consequence: string;
    avantDeSortir?: () => Promise<void>;
    rafraichirLeTableau?: boolean;
  };
}) {
  return (
    <div className="gap-pas-4 flex items-center justify-between">
      <p className="gap-x-pas-2 text-petit flex flex-wrap items-baseline">
        <span className="font-semibold text-stone-900">{intitule}</span>
        {precision ? <span className="text-stone-500">{precision}</span> : null}
      </p>

      <ArreterLa {...sortie} />
    </div>
  );
}
