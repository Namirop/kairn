"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ouSansReponse } from "@/components/formulaires/ou-sans-reponse";

/** `useActionState`, où un envoi resté sans réponse devient un refus affiché. */
export function useEnvoi<E extends { erreur?: string }>(
  action: (precedent: E, donnees: FormData) => Promise<E>,
  depart: Awaited<E>,
): [etat: Awaited<E>, envoyer: (donnees: FormData) => void, enCours: boolean] {
  const t = useTranslations("reseau");

  return useActionState<E, FormData>(
    async (precedent, donnees) =>
      ouSansReponse(action(precedent, donnees), { ...precedent, erreur: t("sansReponse") }),
    depart,
  );
}

/**
 * À poser en `onSubmit`, à côté de `action`. React remet les champs à zéro une
 * fois l'action finie, refus compris : la capture jointe disparaîtrait du champ
 * et le second essai partirait sans elle. `action` reste pour l'envoi fait avant
 * l'hydratation, que React rejoue.
 */
export function envoyerSansVider(envoyer: (donnees: FormData) => void) {
  return (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();

    const donnees = new FormData(evenement.currentTarget);

    startTransition(() => envoyer(donnees));
  };
}
