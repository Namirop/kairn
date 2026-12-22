"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { signalerAction } from "@/app/(app)/reviser/actions";
import { Flag } from "lucide-react";
import { ouSansReponse } from "@/components/formulaires/ou-sans-reponse";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { MotifDeSignalement } from "@/lib/db/types";

/**
 * Dire qu'une question ne va pas. Choisir le motif, puis envoyer : deux gestes,
 * pour laisser le temps de préciser et de se relire.
 */

/** L'ordre des motifs ; leurs mots vivent dans `revision.signalement`. */
const MOTIFS: MotifDeSignalement[] = ["INCOMPREHENSIBLE", "FAUSSE", "HORS_SUJET", "TROP_FACILE"];

export function SignalerLaQuestion({ variantId }: { variantId: string }) {
  const t = useTranslations("revision.signalement");
  const tReseau = useTranslations("reseau");
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState<MotifDeSignalement | null>(null);
  const [commentaire, setCommentaire] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [echec, setEchec] = useState(false);
  const [remercie, setRemercie] = useState(false);

  async function signaler() {
    if (motif === null) return;

    setEnvoi(true);
    setEchec(false);

    const parti = await ouSansReponse(signalerAction({ variantId, motif, commentaire }), false);

    setEnvoi(false);

    if (!parti) {
      setEchec(true);
      return;
    }

    setOuvert(false);
    setRemercie(true);
    setMotif(null);
    setCommentaire("");
  }

  if (remercie) {
    return (
      <p className="text-petit text-stone-500" role="status">
        {t("merci")}
      </p>
    );
  }

  return (
    <Dialog
      open={ouvert}
      onOpenChange={(etat) => {
        setOuvert(etat);
        // Refermer sans envoyer efface le choix.
        if (!etat) {
          setMotif(null);
          setEchec(false);
        }
      }}
    >
      {/* Un drapeau dans le coin de la carte : le nom se lit au survol et
          s'entend au lecteur d'écran. */}
      <DialogTrigger
        aria-label={t("declencheur")}
        title={t("declencheur")}
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "bg-transparent text-stone-500 hover:text-stone-900",
        })}
      >
        <Flag aria-hidden />
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("titre")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {/* Des boutons radio natifs, dessinés : les flèches du clavier
            circulent, et le focus du champ masqué se voit sur son étiquette.

            Arrondi de carte et non pilule : sur un motif de deux lignes, la
            pilule rentrerait là où passe le texte. Pas de marge propre aux
            blocs, la grille du dialogue les espace déjà : la fenêtre doit tenir
            dans le pli d'un téléphone, bouton « Envoyer » compris. */}
        <ul className="gap-pas-2 flex flex-col">
          {MOTIFS.map((choix) => (
            <li key={choix}>
              {/* Le motif retenu prend l'encre pleine, comme la langue choisie
                  dans les réglages ; les autres sont des feuilles posées. */}
              <label
                className={`rounded-champ px-pas-4 py-pas-3 gap-pas-3 has-[:focus-visible]:outline-accent flex cursor-pointer items-center border transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                  motif === choix
                    ? "border-stone-900 bg-stone-900"
                    : "bg-surface-feuille border-stone-900/12 shadow-(--profondeur-carte) hover:border-stone-900/30"
                }`}
              >
                <input
                  type="radio"
                  name="motif-de-signalement"
                  value={choix}
                  checked={motif === choix}
                  onChange={() => setMotif(choix)}
                  disabled={envoi}
                  className="sr-only"
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`text-corps block font-semibold ${motif === choix ? "text-stone-50" : "text-stone-900"}`}
                  >
                    {t(`motifs.${choix}.libelle`)}
                  </span>
                  <span
                    className={`text-petit block ${motif === choix ? "text-stone-300" : "text-stone-500"}`}
                  >
                    {t(`motifs.${choix}.aide`)}
                  </span>
                </span>

                {/* Le repère du choix : un rond vide, plein une fois retenu. */}
                <span
                  aria-hidden
                  className={`rounded-galet grid size-5 shrink-0 place-items-center border-2 ${
                    motif === choix ? "border-stone-50" : "border-stone-900/25"
                  }`}
                >
                  {motif === choix ? <span className="rounded-galet size-2 bg-stone-50" /> : null}
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div>
          <label htmlFor="signalement-precision" className="text-petit block text-stone-500">
            {t("preciser")}
          </label>
          <textarea
            id="signalement-precision"
            value={commentaire}
            onChange={(evenement) => setCommentaire(evenement.target.value)}
            rows={2}
            maxLength={500}
            disabled={envoi}
            // 16 px sur mobile : en deçà, Safari zoome à la mise au point.
            className="rounded-champ mt-pas-2 px-pas-4 py-pas-3 md:text-petit focus-visible:border-accent bg-craie-creux w-full resize-none border border-transparent text-base text-stone-900 shadow-(--profondeur-creux) outline-none hover:border-stone-900/20 disabled:opacity-45"
          />
        </div>

        {echec ? (
          <p role="status" className="text-petit text-alerte">
            {tReseau("sansReponse")}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="ghost" disabled={envoi} onClick={() => setOuvert(false)}>
            {t("annuler")}
          </Button>
          <Button type="button" disabled={motif === null || envoi} onClick={() => void signaler()}>
            {envoi ? t("envoi") : t("envoyer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
