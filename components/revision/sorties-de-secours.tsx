import type { ReactNode } from "react";

/**
 * La rangée des sorties de secours, sous la réponse : « Je sèche » et « Je jette
 * la pierre » côte à côte, au même registre discret. Vide, elle ne se pose pas.
 */
export function SortiesDeSecours({ children }: { children: ReactNode }) {
  const presents = Array.isArray(children) ? children.some(Boolean) : Boolean(children);

  if (!presents) return null;

  return <div className="mt-pas-6 gap-pas-2 flex flex-wrap items-center">{children}</div>;
}
