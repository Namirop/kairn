"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  confirmerConceptAction,
  desarchiverConceptAction,
  modifierConceptAction,
  supprimerConceptAction,
} from "@/app/(app)/depots/actions";
import { BlocDetache } from "@/components/coquille/bloc-detache";
import { SuppressionEnDeuxTemps } from "@/components/depots/suppression-en-deux-temps";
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

function Questions({ nombre }: { nombre: number }) {
  const t = useTranslations("depots.concept");

  if (nombre === 0) return null;

  return <p className="text-petit text-stone-500">{t("questionsEcrites", { nombre })}</p>;
}

/** Un thème lu comme des mots : les traits d'union du découpage n'y disent rien. */
function Theme({ tag }: { tag: string }) {
  return (
    <span className="rounded-galet bg-craie-creux px-pas-3 text-petit py-0.5 font-medium text-stone-700">
      {tag.replaceAll("-", " ")}
    </span>
  );
}

export function ConceptCorrigeable({
  concept,
  rang,
  inputId,
  ancre,
}: {
  concept: ConceptLu;
  /** Sa place dans le dépôt, dans l'ordre du texte : un repère, pas un rang. */
  rang: number;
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
          <div className="gap-pas-2 flex flex-wrap items-center">
            <span
              aria-hidden
              className="text-petit mr-pas-1 font-mono font-medium text-stone-500 tabular-nums"
            >
              {String(rang).padStart(2, "0")}
            </span>
            {concept.tags.map((tag) => (
              <Theme key={tag} tag={tag} />
            ))}
            {concept.uncertain ? <Badge variant="alerte">{t("aVerifier")}</Badge> : null}
            {concept.archivedByUser ? <Badge variant="pose">{t("sortiDuCycle")}</Badge> : null}
          </div>

          {/* `TexteRiche` pour lire le concept comme le dépôt dont il sort, si
              un extrait de plusieurs lignes y apparaît un jour. */}
          <div className="mt-pas-4 text-corps leading-relaxed font-medium text-stone-900">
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

                  <Button type="button" size="sm" variant="ghost" onClick={() => setEdition(true)}>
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
