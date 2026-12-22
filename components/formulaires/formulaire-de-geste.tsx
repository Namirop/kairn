"use client";

import type { ReactNode } from "react";
import { useEnvoi } from "@/components/formulaires/use-envoi";

/** Un geste sans résultat à montrer (garder, supprimer) : seul son échec s'affiche. */
export function FormulaireDeGeste({
  action,
  champs,
  className,
  children,
}: {
  action: (donnees: FormData) => void | Promise<void>;
  /** En champs cachés. */
  champs: Record<string, string>;
  className?: string;
  children: ReactNode;
}) {
  const [etat, envoyer] = useEnvoi<{ erreur?: string }>(async (_precedent, donnees) => {
    await action(donnees);

    return {};
  }, {});

  return (
    <form action={envoyer} className={className}>
      {Object.entries(champs).map(([nom, valeur]) => (
        <input key={nom} type="hidden" name={nom} value={valeur} />
      ))}
      {children}
      {etat.erreur ? (
        <p role="status" className="text-petit text-alerte mt-pas-2">
          {etat.erreur}
        </p>
      ) : null}
    </form>
  );
}
