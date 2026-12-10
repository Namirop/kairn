"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import {
  confirmerConceptAction,
  desarchiverConceptAction,
  modifierConceptAction,
  supprimerConceptAction,
} from "@/app/(app)/depots/actions";
import { BlocDetache } from "@/components/coquille/bloc-detache";
import { SuppressionEnDeuxTemps } from "@/components/depots/suppression-en-deux-temps";
import { CheminDeThemes } from "@/components/typographie/chemin-de-themes";
import { TexteRiche } from "@/components/typographie/texte-riche";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ConceptLu } from "@/lib/db/depot-detaille";

/**
 * Un concept, son état, et ce qu'on peut en faire.
 *
 * Ses questions ne sont pas affichées, seulement leur nombre : une question lue
 * hors session ne mesure plus rien.
 *
 * Un concept douteux dit pourquoi il est signalé sans donner de version
 * « juste » : elle n'est pas vérifiée, et affirmer serait pire que douter.
 */

/**
 * Les questions écrites, en petites pierres : une par question, sans les
 * montrer. Le nombre reste écrit à côté, la rangée ne fait que le rendre
 * visible d'un coup d'œil d'une carte à l'autre.
 */
const PIERRES_MAXIMUM = 8;

function Questions({ nombre }: { nombre: number }) {
  const t = useTranslations("depots.concept");

  if (nombre === 0) return null;

  return (
    <p className="gap-pas-2 text-petit flex items-center font-medium text-stone-500">
      <span aria-hidden className="flex items-center gap-1">
        {Array.from({ length: Math.min(nombre, PIERRES_MAXIMUM) }, (_, rang) => (
          <span key={rang} className="h-2 w-3 rounded-[45%] bg-stone-700/70" />
        ))}
      </span>
      {t("questions", { nombre })}
    </p>
  );
}

export function ConceptCorrigeable({
  concept,
  inputId,
  ancre,
}: {
  concept: ConceptLu;
  inputId: string;
  /** L'ancre du premier concept douteux, visée depuis le chapeau du dépôt. */
  ancre?: string;
}) {
  const t = useTranslations("depots.concept");
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState(concept.concept);

  return (
    // Le dégagement de l'ancre vaut la barre collante du haut, qui sinon
    // recouvrirait le concept visé.
    <li
      id={ancre}
      className="p-pas-6 md:p-pas-8 rounded-carte bg-surface-feuille scroll-mt-20 shadow-(--profondeur-carte) md:scroll-mt-24"
    >
      {edition ? (
        <form action={modifierConceptAction} className="gap-pas-3 flex flex-col">
          <input type="hidden" name="atomId" value={concept.id} />
          <input type="hidden" name="inputId" value={inputId} />
          <label htmlFor={`concept-${concept.id}`} className="sr-only">
            {t("reecrire")}
          </label>
          <textarea
            id={`concept-${concept.id}`}
            name="concept"
            rows={4}
            value={texte}
            onChange={(evenement) => setTexte(evenement.target.value)}
            // 16 px sur mobile : en deçà, Safari zoome à la mise au point.
            className="p-pas-3 md:text-petit rounded-champ bg-surface-feuille w-full resize-y border border-transparent text-base leading-relaxed shadow-(--profondeur-creux)"
          />
          <p className="text-petit text-stone-500">{t("avertissementReecriture")}</p>
          <div className="gap-pas-2 flex">
            <Button type="submit" size="sm" disabled={texte.trim().length < 20}>
              {t("enregistrer")}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEdition(false)}>
              {t("annuler")}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="gap-pas-3 flex flex-wrap items-start justify-between">
            <CheminDeThemes tags={concept.tags} />
            {concept.uncertain || concept.archivedByUser ? (
              <div className="gap-pas-2 flex">
                {concept.uncertain ? <Badge variant="alerte">{t("aVerifier")}</Badge> : null}
                {concept.archivedByUser ? <Badge variant="pose">{t("sortiDuCycle")}</Badge> : null}
              </div>
            ) : null}
          </div>

          {/* `TexteRiche` pour lire le concept comme le dépôt dont il sort, si
              un extrait de plusieurs lignes y apparaît un jour. */}
          <div className="mt-pas-3 text-corps leading-relaxed font-medium text-stone-900">
            <TexteRiche>{concept.concept}</TexteRiche>
          </div>

          {concept.uncertain ? (
            <BlocDetache ton="alerte" className="mt-pas-4">
              <p className="text-petit text-stone-700">{t("douteux")}</p>
            </BlocDetache>
          ) : null}

          {/* L'archivage se défait ici, sinon « je maîtrise ça » serait un aller
              sans retour. */}
          {concept.archivedByUser ? (
            <div className="mt-pas-4 gap-pas-3 flex flex-wrap items-center">
              <p className="text-petit text-stone-500">{t("declareSu")}</p>
              <form action={desarchiverConceptAction}>
                <input type="hidden" name="atomId" value={concept.id} />
                <input type="hidden" name="inputId" value={inputId} />
                <Button type="submit" size="sm" variant="outline">
                  {t("remettreEnRevision")}
                </Button>
              </form>
            </div>
          ) : null}

          {/* Le pied de la carte : le nombre de questions à gauche, les gestes à
              droite. Confirmation en deux temps, comme pour un dépôt : la
              suppression emporte les questions du concept et tous leurs
              passages. */}
          <div className="mt-pas-6 pt-pas-4 gap-pas-3 flex flex-wrap items-center justify-between border-t border-stone-900/8">
            {concept.uncertain ? <span /> : <Questions nombre={concept.questions} />}
            <SuppressionEnDeuxTemps
              action={supprimerConceptAction}
              champs={{ atomId: concept.id, inputId }}
              declencheur={t("supprimer")}
              confirmation={t("supprimerCeConcept")}
              consequence={t("consequence")}
              taille="sm"
              avant={
                <>
                  {concept.uncertain ? (
                    <form action={confirmerConceptAction}>
                      <input type="hidden" name="atomId" value={concept.id} />
                      <input type="hidden" name="inputId" value={inputId} />
                      <Button type="submit" size="sm" variant="outline">
                        {t("garderTelQuel")}
                      </Button>
                    </form>
                  ) : null}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEdition(true)}
                  >
                    <Pencil aria-hidden />
                    {t("modifier")}
                  </Button>
                </>
              }
            />
          </div>
        </>
      )}
    </li>
  );
}
