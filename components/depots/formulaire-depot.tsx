"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { deposerAction, type EtatDepot } from "@/app/(app)/depots/actions";
import { BoutonDeConsigne, ChampDeConsigne } from "@/components/depots/consigne-du-depot";
import { ExemplesDeDepot } from "@/components/depots/exemples-de-depot";
import { PieceJointe } from "@/components/depots/piece-jointe";
import { useCaptureDuDepot } from "@/components/depots/use-capture-du-depot";
import { envoyerSansVider, useEnvoi } from "@/components/formulaires/use-envoi";
import { Button } from "@/components/ui/button";
import {
  CARACTERES_MAXIMUM,
  CONSIGNE_MAXIMUM,
  TAILLE_MAXIMALE_OCTETS,
  type TraduireLesRefus,
} from "@/lib/depots/bornes-du-depot";

/**
 * La clé d'envoi est tirée par le serveur à l'affichage : deux clics n'écrivent
 * qu'un dépôt. `useId()` rendrait la même valeur à chaque chargement.
 */

/** Avant, le compteur n'apprend rien à personne. */
const SEUIL_COMPTEUR = Math.floor(CARACTERES_MAXIMUM * 0.75);

/** Ce qui se refuse avant l'envoi, avec les phrases du serveur. */
function refusDuFormulaire(
  t: TraduireLesRefus,
  capture: File | null,
  texte: string,
  consigne: string,
) {
  if (capture && capture.size > TAILLE_MAXIMALE_OCTETS) return t("imageTropLourde");
  if (texte.length > CARACTERES_MAXIMUM) {
    return t("texteTropLong", { caracteres: texte.length, maximum: CARACTERES_MAXIMUM });
  }
  if (consigne.length > CONSIGNE_MAXIMUM) {
    return t("consigneTropLongue", { caracteres: consigne.length, maximum: CONSIGNE_MAXIMUM });
  }

  return null;
}

export function FormulaireDepot({
  restants,
  cleEnvoi,
  invite,
  premierDepot = false,
  partageManque = false,
}: {
  restants: number;
  cleEnvoi: string;
  /** Tirée côté serveur : un tirage ici ferait diverger le rendu de l'hydratation. */
  invite: string;
  /** Le compte n'a encore rien déposé : les exemples remplacent l'explication. */
  premierDepot?: boolean;
  /** Un partage est arrivé sans que le service worker puisse le retenir. */
  partageManque?: boolean;
}) {
  const t = useTranslations("depots.formulaire");
  const tRefus = useTranslations("depots.refus");
  const [etat, action, enCours] = useEnvoi<EtatDepot>(deposerAction, {});
  const [texte, setTexte] = useState("");
  const [consigne, setConsigne] = useState("");
  const [consigneOuverte, setConsigneOuverte] = useState(false);
  const [lienSeul, setLienSeul] = useState(false);
  const { capture, preparation, choisirLaCapture } = useCaptureDuDepot({ setTexte, setLienSeul });

  const refus = refusDuFormulaire(tRefus, capture, texte, consigne);
  // Seul le refus local bloque l'envoi : celui du serveur doit pouvoir se retenter.
  const affiche = refus ?? etat.erreur;

  return (
    <form
      action={action}
      onSubmit={envoyerSansVider(action)}
      noValidate
      className="gap-pas-4 flex max-w-3xl flex-col"
    >
      <input type="hidden" name="cleEnvoi" value={cleEnvoi} />

      {premierDepot ? <ExemplesDeDepot onChoisir={setTexte} /> : null}

      <div>
        <label htmlFor="texte" className="sr-only">
          {t("etiquetteTexte")}
        </label>
        <textarea
          id="texte"
          name="texte"
          rows={12}
          autoFocus
          value={texte}
          onChange={(evenement) => {
            setTexte(evenement.target.value);
            setLienSeul(false);
          }}
          placeholder={invite}
          className="p-pas-6 text-corps rounded-carte bg-surface-feuille field-sizing-content min-h-64 w-full resize-y border border-transparent leading-relaxed text-stone-900 shadow-(--profondeur-carte) placeholder:text-stone-500 hover:border-stone-900/15"
        />
      </div>

      {/* Fermer la consigne l'efface : cachée, elle partirait quand même. */}
      {consigneOuverte ? (
        <ChampDeConsigne
          valeur={consigne}
          onChange={setConsigne}
          onFermer={() => {
            setConsigne("");
            setConsigneOuverte(false);
          }}
        />
      ) : null}

      {/* Sur téléphone, les facultatifs tiennent leur ligne en raccourcissant
          leur libellé (`libelle-qui-se-raccourcit.tsx`). */}
      <div className="gap-pas-4 flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="gap-pas-3 flex flex-wrap items-center">
          <PieceJointe fichier={capture} onChoisir={choisirLaCapture} />
          {consigneOuverte ? null : <BoutonDeConsigne onOuvrir={() => setConsigneOuverte(true)} />}
        </div>

        <div className="gap-pas-4 flex items-center">
          {texte.length > SEUIL_COMPTEUR ? (
            <span
              className={`text-mono font-mono tabular-nums ${
                texte.length > CARACTERES_MAXIMUM ? "text-alerte" : "text-stone-500"
              }`}
            >
              {t("compteur", { longueur: texte.length, maximum: CARACTERES_MAXIMUM })}
            </span>
          ) : null}
          <Button
            type="submit"
            className="flex-1 md:flex-none"
            disabled={enCours || preparation || refus !== null}
          >
            {enCours ? t("depotEnCours") : preparation ? t("lectureDeLaCapture") : t("deposer")}
          </Button>
        </div>
      </div>

      {/* Place réservée : une erreur qui apparaît ne décale rien. */}
      <p className="text-petit min-h-5 text-stone-500" role="status" aria-live="polite">
        {affiche ? (
          <span className="text-alerte">{affiche}</span>
        ) : (
          <Conseil {...{ lienSeul, partageManque, restants }} />
        )}
      </p>
    </form>
  );
}

/** Quand rien ne bloque : ce qui vient d'arriver, sinon ce qui reste ce mois-ci. */
function Conseil({
  lienSeul,
  partageManque,
  restants,
}: {
  lienSeul: boolean;
  partageManque: boolean;
  restants: number;
}) {
  const t = useTranslations("depots.formulaire");

  if (partageManque) return t("partageManque");
  if (lienSeul) return t("lienSansMatiere");

  // En concepts, sur le plafond mensuel : « ce mois-ci », pas « aujourd'hui ».
  return t("restants", { restants });
}
