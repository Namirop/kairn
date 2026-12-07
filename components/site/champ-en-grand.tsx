"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/**
 * Le champ de dépôt, en grand, pour relire un long texte : le champ de la bande
 * a une hauteur fixe pour que coller un article ne pousse pas le bouton hors de
 * l'écran.
 *
 * Les deux champs partagent la même valeur, donc fermer ne valide ni n'annule
 * rien : « Garder ce texte » ne fait que le dire. Seul le champ de la bande
 * porte le `name` : la fenêtre vit dans un portail, hors du `form`.
 *
 * La fenêtre sort du petit champ et y retourne : on voit où le texte va. Toutes
 * les sorties (bouton, croix, Échap, clic à côté) passent par le repli.
 *
 * Le focus reste au début du texte, où Radix le pose : on vient relire, et un
 * curseur en fin de texte ferait défiler la zone jusqu'au dernier mot. Au
 * retour, il revient dans le petit champ, là où le texte est maintenant, et non
 * sur le bouton qui a ouvert la fenêtre.
 */

const DUREE_OUVERTURE_MS = 380;
const DUREE_REPLI_MS = 340;

export function ChampEnGrand({
  ouvert,
  surFermeture,
  invite,
  texte,
  surTexte,
  origine,
}: {
  ouvert: boolean;
  surFermeture: () => void;
  invite: string;
  texte: string;
  surTexte: (valeur: string) => void;
  /** Le creux du petit champ, d'où la fenêtre sort et où elle retourne. */
  origine: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("site.essai.champ");
  const fenetre = useRef<HTMLDivElement>(null);
  const immobile = useReducedMotion() ?? false;
  const enRepli = useRef(false);

  /** La transformation qui pose la fenêtre exactement sur le petit champ. */
  const surLeChamp = (): string | null => {
    const champ = origine.current?.getBoundingClientRect();
    const grand = fenetre.current?.getBoundingClientRect();

    if (!champ || !grand || grand.width === 0 || grand.height === 0) return null;

    return `translate(${champ.left - grand.left}px, ${champ.top - grand.top}px) scale(${champ.width / grand.width}, ${champ.height / grand.height})`;
  };

  // Avant la première image, sans quoi la fenêtre se montrerait entière avant
  // de partir du champ.
  useLayoutEffect(() => {
    const element = fenetre.current;
    const depart = surLeChamp();

    if (!ouvert || immobile || !element || !depart) return;

    element.animate(
      [
        { transform: depart, opacity: 0.5 },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: DUREE_OUVERTURE_MS,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
    );
    // Seule l'ouverture déclenche le geste ; `surLeChamp` lit des références.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, immobile]);

  const replier = () => {
    const element = fenetre.current;
    const arrivee = surLeChamp();

    if (enRepli.current) return;
    if (immobile || !element || !arrivee) {
      surFermeture();

      return;
    }

    enRepli.current = true;
    // Le voile est le frère qui précède la fenêtre dans le portail.
    element.previousElementSibling?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: DUREE_REPLI_MS,
      fill: "forwards",
    });

    const repli = element.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: arrivee, opacity: 0.4 },
      ],
      { duration: DUREE_REPLI_MS, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" },
    );

    repli.onfinish = () => {
      enRepli.current = false;
      surFermeture();
    };
  };

  return (
    <Dialog
      open={ouvert}
      onOpenChange={(reste) => {
        if (!reste) replier();
      }}
    >
      <DialogContent
        ref={fenetre}
        className="gap-pas-3 max-w-3xl origin-top-left"
        onCloseAutoFocus={(evenement) => {
          evenement.preventDefault();
          origine.current?.querySelector("textarea")?.focus({ preventScroll: true });
        }}
      >
        <DialogTitle className="text-mono pr-pas-8 font-mono tracking-[0.14em] text-stone-500 uppercase">
          {t("intitule")}
        </DialogTitle>

        <DialogDescription className="sr-only">{t("descriptionEnGrand")}</DialogDescription>

        {/* Les mêmes mesures que le creux de la bande : seule la hauteur
            change. */}
        <div className="rounded-t-champ bg-surface-ombre p-pas-4 md:p-pas-6 focus-within:border-accent-profond border-b-2 border-stone-300 transition-colors">
          <textarea
            id="essai-en-grand"
            value={texte}
            onChange={(evenement) => surTexte(evenement.target.value)}
            placeholder={invite}
            className="text-enonce ascenseur-discret h-[clamp(16rem,52svh,34rem)] w-full resize-none overflow-y-auto border-0 bg-transparent leading-[1.35] text-stone-900 outline-none placeholder:text-stone-500 focus-visible:outline-none"
          />
        </div>

        <div className="gap-pas-4 flex items-center justify-between">
          <span className="text-mono font-mono text-stone-500 tabular-nums">
            {t("caracteres", { nombre: texte.length })}
          </span>

          <Button type="button" size="lg" onClick={replier}>
            {t("garder")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
