import { cn } from "@/lib/fusion-des-classes";

/**
 * Un bloc qui se détache du flux : un encart teinté, à peine plus sombre que ce
 * qui le porte. Pas de filet court au-dessus, ni de filet vertical : le premier
 * se lisait comme un ornement, le second comme une citation de documentation.
 *
 * L'encre est diluée plutôt qu'une surface fixe, pour se poser aussi bien sur la
 * craie de l'application que sur le papier de la page publique. C'est la teinte
 * qui dit le registre (pierre ou alerte).
 */
export function BlocDetache({
  ton = "pierre",
  className,
  children,
}: {
  /** `alerte` pour ce qui prévient d'un défaut. `pierre` partout ailleurs. */
  ton?: "pierre" | "alerte";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-carte px-pas-4 py-pas-4 md:px-pas-6",
        ton === "alerte" ? "bg-alerte-surface" : "bg-stone-900/5",
        className,
      )}
    >
      {children}
    </div>
  );
}
