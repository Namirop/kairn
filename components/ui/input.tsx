import * as React from "react";

import { cn } from "@/lib/fusion-des-classes";

/**
 * Champ retokenisé : un creux dans la feuille (`--profondeur-creux`), l'ombre
 * tombant du bord haut. On lit une place à remplir, là où les boutons et les
 * cartes sont en relief. 44 px de haut, taille 16 px sur mobile pour que Safari
 * ne zoome pas à la mise au point.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "px-pas-4 rounded-champ bg-surface-feuille h-11 w-full min-w-0 border border-transparent text-base shadow-(--profondeur-creux) transition-colors",
        "placeholder:text-stone-500 hover:border-stone-900/20",
        "aria-invalid:border-alerte",
        "disabled:cursor-not-allowed disabled:opacity-45",
        "md:text-corps",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
