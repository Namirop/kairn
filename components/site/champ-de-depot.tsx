"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Maximize2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { ChampEnGrand } from "@/components/site/champ-en-grand";
import { VoileDeFin } from "@/components/site/voile-de-fin";

/**
 * Le champ de dépôt : un creux dans le papier, sans contour ni ombre.
 *
 * Le focus passe par le trait du bas, pas par un anneau qui redessinerait une
 * boîte ; ce trait impose des angles du bas vifs, sinon il s'interromprait à la
 * courbe. L'invite reste en `stone-500` : `stone-400` tombe sous AA sur ce creux.
 *
 * L'invite est en `stone-500` : c'est la seule phrase qui dise quoi écrire, et
 * `stone-400` tombe sous le seuil AA sur ce creux.
 *
 * La hauteur est fixe et c'est le champ qui défile, sinon un article collé
 * repousserait le bouton hors de l'écran. Le rembourrage est donc sur le creux,
 * pas sur le champ, pour que la ligne coupée ait de l'air en dessous d'elle.
 * L'ascenseur est masqué ; la suite se dit par `VoileDeFin`, et la relecture
 * d'un long texte passe par `ChampEnGrand`. Au retour de la fenêtre, le creux
 * s'éclaire un instant et dit qu'il a repris le texte.
 */

/** Le temps où le creux dit qu'il a repris le texte de la fenêtre. */
const DUREE_DU_REPRIS_MS = 1600;
export function ChampDeDepot({
  champ,
  invite,
  texte,
  surTexte,
  enErreur,
}: {
  champ: RefObject<HTMLTextAreaElement | null>;
  invite: string;
  texte: string;
  surTexte: (valeur: string) => void;
  enErreur: boolean;
}) {
  const t = useTranslations("site.essai.champ");
  const [enGrand, setEnGrand] = useState(false);
  const [repris, setRepris] = useState(false);
  const creux = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!repris) return;

    const fin = window.setTimeout(() => setRepris(false), DUREE_DU_REPRIS_MS);

    return () => window.clearTimeout(fin);
  }, [repris]);

  return (
    <div>
      {/* Sur la ligne de l'intitulé : sur le creux, la loupe demanderait sa
          place sur chaque ligne du texte. */}
      <div className="gap-pas-3 flex items-center justify-between">
        <label
          htmlFor="essai"
          className="text-mono font-mono tracking-[0.14em] text-stone-500 uppercase"
        >
          {t("intitule")}
        </label>

        <span
          role="status"
          aria-live="polite"
          className={`text-petit text-accent-profond mr-auto transition-opacity ${repris ? "opacity-100" : "opacity-0"}`}
        >
          {repris ? t("repris") : null}
        </span>

        <button
          type="button"
          onClick={() => setEnGrand(true)}
          aria-label={t("enGrand")}
          className="-my-pas-2 px-pas-2 py-pas-2 inline-flex items-center rounded-xs text-stone-500 transition-colors hover:text-stone-900"
        >
          <Maximize2 className="size-4" />
        </button>
      </div>

      <div
        ref={creux}
        data-repris={repris || undefined}
        className="mt-pas-2 rounded-t-champ bg-surface-ombre p-pas-4 md:p-pas-6 focus-within:border-accent-profond data-repris:border-accent-profond data-repris:ring-accent/25 relative border-b-2 border-stone-300 transition-[border-color,box-shadow] duration-300 data-repris:ring-[3px]"
      >
        <textarea
          ref={champ}
          id="essai"
          name="texte"
          rows={4}
          value={texte}
          onChange={(evenement) => surTexte(evenement.target.value)}
          placeholder={invite}
          aria-invalid={enErreur}
          className="text-enonce sans-ascenseur h-[clamp(7rem,22vh,13rem)] w-full resize-none overflow-y-auto border-0 bg-transparent leading-[1.35] text-stone-900 outline-none placeholder:text-stone-500 focus-visible:outline-none"
        />

        <VoileDeFin zone={champ} contenu={texte} />
      </div>

      <ChampEnGrand
        ouvert={enGrand}
        surFermeture={() => {
          setEnGrand(false);
          setRepris(texte.length > 0);
        }}
        invite={invite}
        texte={texte}
        surTexte={surTexte}
        origine={creux}
      />
    </div>
  );
}
