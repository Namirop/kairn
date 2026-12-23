import { Image as Capture } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/components/coquille/lien";
import { EtatVide } from "@/components/etats/etat-vide";
import { Avancement } from "@/components/tableau/liste-depots";
import { TexteTechnique } from "@/components/typographie/texte-technique";
import { ROUTES } from "@/lib/auth/routes";
import type { DepotListe } from "@/lib/db/depots";
import { teteDApercu } from "@/lib/domain/apercu-de-prose";
import { anciennete } from "@/lib/domain/echeance";

/**
 * Les dépôts en feuilles posées sur la craie, du plus récent au plus ancien, de
 * gauche à droite : l'ordre se lit comme une ligne de texte.
 *
 * Une feuille se reconnaît à son texte : son premier bloc en titre, la suite en
 * dessous, plus discrète. Ce qu'elle a produit et son âge ferment le bas,
 * alignés d'une feuille à l'autre dans une rangée.
 */
export function GrilleDepots({
  depots,
  maintenant,
  fuseau,
}: {
  depots: DepotListe[];
  maintenant: Date;
  fuseau: string;
}) {
  const tTemps = useTranslations("temps");
  const t = useTranslations("tableau.aujourdhui.depots");

  if (depots.length === 0) {
    return <EtatVide constat={t("videConstat")} contexte={t("videContexte")} />;
  }

  return (
    <ul className="gap-pas-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {depots.map((depot) => (
        <li key={depot.id}>
          <Link
            href={`${ROUTES.depots}/${depot.id}`}
            // Une feuille posée, qui se soulève d'un cran sous le pointeur :
            // c'est le seul signe qu'elle s'ouvre, sans soulignement dans un
            // bloc de texte.
            className="rounded-carte bg-surface-feuille p-pas-6 flex h-full flex-col shadow-(--profondeur-carte) transition-[box-shadow,translate] duration-150 hover:-translate-y-0.5 hover:shadow-(--profondeur-carte-haute) motion-reduce:hover:translate-y-0"
          >
            <ApercuEnFeuille
              apercu={depot.apercu || t("captureEnLecture")}
              capture={depot.sourceType === "IMAGE" ? t("capture") : null}
            />

            <p className="pt-pas-6 gap-x-pas-2 gap-y-pas-2 text-petit mt-auto flex flex-wrap items-center text-stone-500">
              {depot.sourceType === "IMAGE" ? (
                <Capture aria-hidden className="size-4 shrink-0" />
              ) : null}
              <Avancement depot={depot} />
              <span aria-hidden>·</span>
              <span>{tTemps("anciennete", anciennete(depot.createdAt, maintenant, fuseau))}</span>
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * L'aperçu d'une feuille : le premier bloc en titre, la suite dessous. Tronqués
 * tous deux : un accent grave resté seul s'affiche littéralement, c'est voulu.
 */
function ApercuEnFeuille({ apercu, capture }: { apercu: string; capture: string | null }) {
  const { tete, suite } = teteDApercu(apercu);

  return (
    <>
      <p className="font-display line-clamp-2 text-[1.1875rem] leading-snug font-semibold tracking-[-0.01em] text-stone-900">
        {/* L'icône est muette : la provenance se dit ici au lecteur d'écran. */}
        {capture ? <span className="sr-only">{capture} </span> : null}
        <TexteTechnique>{tete}</TexteTechnique>
      </p>
      {suite ? (
        <p className="mt-pas-2 text-petit line-clamp-3 leading-relaxed text-stone-500">
          <TexteTechnique>{suite}</TexteTechnique>
        </p>
      ) : null}
    </>
  );
}
