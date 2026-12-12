"use client";

import { useEffect, useRef } from "react";

/** Ne rend rien : signale la visite, une fois. Le canal est dans le cookie, pas ici. */
export function CompteurDeVisite() {
  const dejaEnvoye = useRef(false);

  useEffect(() => {
    if (dejaEnvoye.current) return;

    dejaEnvoye.current = true;
    // `keepalive` : qui repart aussitôt est une visite aussi.
    void fetch("/api/arrivee", { method: "POST", keepalive: true }).catch((erreur: unknown) => {
      console.error("La visite n'a pas pu être comptée.", erreur);
    });
  }, []);

  return null;
}
