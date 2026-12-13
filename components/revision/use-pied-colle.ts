"use client";

import { useCallback } from "react";

/**
 * Tient à jour `--pied-colle`, la hauteur du pied qui colle au bas de la session
 * sur téléphone. Mesurée plutôt qu'écrite : sa phrase passe de deux à quatre
 * lignes selon la largeur, la langue et la taille de texte choisie. Posée sur la
 * racine, parce que c'est la page qui défile (`app/styles/coquille.css`).
 */
export function usePiedColle() {
  return useCallback((pied: HTMLElement | null) => {
    if (!pied) return;

    const racine = document.documentElement;
    const observateur = new ResizeObserver(() => {
      racine.style.setProperty("--pied-colle", `${pied.offsetHeight}px`);
    });

    observateur.observe(pied);

    return () => {
      observateur.disconnect();
      racine.style.removeProperty("--pied-colle");
    };
  }, []);
}
