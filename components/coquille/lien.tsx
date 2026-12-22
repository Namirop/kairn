import type { ComponentProps } from "react";
import NextLink from "next/link";
import { TemoinDAttente } from "@/components/coquille/temoin-dattente";

/**
 * Le lien de tout le produit : celui de Next, plus le témoin qui dit que l'appui
 * a été reçu quand la page suivante tarde. Le lint refuse `next/link` ailleurs :
 * un lien sans témoin ne se remarque que sur un réseau lent.
 */
export function Link({ children, ...props }: ComponentProps<typeof NextLink>) {
  return (
    <NextLink {...props}>
      {children}
      <TemoinDAttente />
    </NextLink>
  );
}
