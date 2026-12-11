"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Une suppression qui demande confirmation sur place, pas dans une modale :
 * l'objet visé doit rester sous les yeux pendant qu'on répond. Le second
 * bouton dit ce qui part — « Supprimer » deux fois ne demande rien, ça fait
 * cliquer deux fois. Partagé par le dépôt et le concept, deux gestes également
 * irréversibles.
 *
 * La question se pose dans la rangée même, comme « Modifier » ouvre son champ
 * à la place du texte : la conséquence prend la place de ce qui se tenait à
 * gauche, les deux réponses celle des gestes. Rien ne s'ajoute sous la carte.
 */
export function SuppressionEnDeuxTemps({
  action,
  champs,
  declencheur,
  confirmation,
  consequence,
  taille = "default",
  gauche,
  avant,
  className,
}: {
  action: (donnees: FormData) => void | Promise<void>;
  /** Ce que le formulaire porte, en champs cachés. */
  champs: Record<string, string>;
  /** Le libellé au repos. Il nomme l'objet : « Supprimer ce dépôt ». */
  declencheur: string;
  /** Le libellé qui engage. Il nomme ce qui part avec. */
  confirmation: string;
  /** La phrase qui détaille l'irréversible, montrée pendant la confirmation. */
  consequence: string;
  taille?: "sm" | "default";
  /**
   * Ce qui se tient au début de la rangée au repos, et que la conséquence
   * remplace. Donné, même nul, il pousse les gestes au bout de la rangée.
   */
  gauche?: ReactNode;
  /** Les autres gestes de la même rangée, posés avant celui-ci et masqués pendant la question. */
  avant?: ReactNode;
  /** La rangée elle-même : sa marge, son filet. */
  className?: string;
}) {
  const t = useTranslations("depots.concept");
  const [confirme, setConfirme] = useState(false);
  const annuler = useRef<HTMLButtonElement>(null);
  const declencher = useRef<HTMLButtonElement>(null);
  const ouverte = useRef(false);

  // Le bouton cliqué disparaît : le focus passe à la réponse prudente, puis
  // revient au déclencheur quand on renonce, au lieu de tomber sur la page.
  useEffect(() => {
    if (confirme) annuler.current?.focus();
    else if (ouverte.current) declencher.current?.focus();
    ouverte.current = confirme;
  }, [confirme]);

  return (
    <div className={cn("gap-x-pas-4 gap-y-pas-3 flex flex-wrap items-center", className)}>
      {confirme ? (
        <>
          {/* Une phrase, pas une alerte : rien n'est encore parti. */}
          <p
            role="status"
            className="text-petit min-w-0 flex-1 basis-48 leading-snug text-pretty text-stone-700"
          >
            {consequence}
          </p>

          <div className="gap-pas-2 ml-auto flex flex-wrap justify-end">
            <Button
              ref={annuler}
              type="button"
              size={taille}
              variant="ghost"
              onClick={() => setConfirme(false)}
            >
              {t("annuler")}
            </Button>
            <form action={action}>
              {Object.entries(champs).map(([nom, valeur]) => (
                <input key={nom} type="hidden" name={nom} value={valeur} />
              ))}
              {/* Sans icône : la rangée doit tenir les deux réponses sur un
                  téléphone. */}
              <Button type="submit" size={taille} variant="destructive">
                {confirmation}
              </Button>
            </form>
          </div>
        </>
      ) : (
        <>
          {gauche}

          <div
            className={cn(
              "gap-pas-2 flex flex-wrap",
              gauche === undefined ? null : "ml-auto justify-end",
            )}
          >
            {avant}
            <Button
              ref={declencher}
              type="button"
              size={taille}
              variant="outline"
              onClick={() => setConfirme(true)}
            >
              <Trash2 aria-hidden />
              {declencheur}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
