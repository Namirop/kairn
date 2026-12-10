import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/fusion-des-classes";

/**
 * Bouton retokenisé. Le galet plein est un objet : arête claire, ombre portée
 * (`--profondeur-bouton`), et il monte d'un pixel au survol. Le contour est une
 * feuille posée, la même que les cartes de l'application.
 *
 * Le focus vient de l'outline globale de `app/styles/base.css` : pas
 * d'`outline-none` ici, qui l'effacerait sans rien mettre à la place.
 *
 * `lg` (48 px) est l'action principale d'un écran : plus haute que la cible
 * tactile, pour qu'elle se lise avant le reste.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-pas-2 rounded-galet border border-transparent font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,translate] duration-150 select-none active:translate-y-px motion-reduce:hover:translate-y-0 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-stone-900 text-stone-50 shadow-(--profondeur-bouton) hover:-translate-y-px hover:bg-stone-800",
        outline:
          "bg-surface-feuille text-stone-900 shadow-(--profondeur-carte) hover:-translate-y-px hover:shadow-(--profondeur-carte-haute)",
        /* Le geste secondaire se voit au repos : une teinte d'encre diluée, pas
           seulement un survol — un libellé nu ne se lit pas comme un bouton. */
        ghost: "bg-stone-900/6 text-stone-800 hover:bg-stone-900/11 hover:text-stone-900",
        link: "text-stone-900 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-900",
        destructive: "bg-alerte-surface text-alerte hover:bg-alerte-surface/70",
        /*
          Les variantes pour la roche, où un bouton plein `stone-900` disparaît
          dans le fond. `clair` dit la couleur de l'objet, pas celle du fond,
          comme pour les pierres du cairn.
        */
        clair: "bg-stone-50 text-stone-900 hover:bg-stone-100",
        outlineClair: "border-stone-700 text-stone-50 hover:border-stone-500 hover:bg-stone-700",
        linkClair:
          "text-stone-300 underline decoration-stone-700 underline-offset-4 hover:text-stone-50 hover:decoration-stone-300",
        /*
          Le geste principal de la page publique sur une surface sombre (la
          capsule, le lac, la roche) : un galet de lichen à l'encre de nuit.
          Le survol éclaircit plutôt que d'assombrir, la surface l'étant déjà.
        */
        lichen:
          "bg-lichen font-bold text-stone-900 shadow-(--profondeur-bouton) hover:-translate-y-px hover:brightness-110",
      },
      // Au doigt, toute cible fait 44 px : la densité ne se paie qu'à la souris.
      size: {
        default: "h-10 px-pas-6 text-petit pointer-coarse:h-11",
        sm: "h-9 px-pas-4 text-petit pointer-coarse:h-11",
        lg: "h-12 px-pas-8 text-corps",
        icon: "size-10 pointer-coarse:size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
