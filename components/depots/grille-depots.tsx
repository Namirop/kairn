import Link from "next/link";
import { Image as Capture } from "lucide-react";
import { useTranslations } from "next-intl";
import { AvancementDuDepot } from "@/components/depots/avancement-du-depot";
import { EtatVide } from "@/components/etats/etat-vide";
import { TexteTechnique } from "@/components/typographie/texte-technique";
import { ROUTES } from "@/lib/auth/routes";
import type { DepotListe } from "@/lib/db/depots";
import { anciennete } from "@/lib/domain/echeance";

/**
 * Les dépôts en feuilles posées sur l'ombre, du plus récent au plus ancien, de
 * gauche à droite : l'ordre se lit comme une ligne de texte.
 *
 * Une feuille se reconnaît à son texte, qui vient en tête et prend la place ;
 * ce qu'elle a produit et son âge ferment le bas, alignés d'une feuille à
 * l'autre dans une rangée.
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
    <ul className="gap-pas-4 grid sm:grid-cols-2 lg:grid-cols-3">
      {depots.map((depot) => (
        <li key={depot.id}>
          <Link
            href={`${ROUTES.depots}/${depot.id}`}
            // Une feuille posée, qui se soulève d'un cran sous le pointeur :
            // c'est le seul signe qu'elle s'ouvre, sans soulignement dans un
            // bloc de texte.
            className="rounded-carte bg-surface-papier p-pas-6 flex h-full flex-col shadow-(--profondeur-1) transition-[box-shadow,translate] duration-150 hover:-translate-y-px hover:shadow-(--profondeur-2)"
          >
            <p className="text-corps line-clamp-5 text-stone-900">
              {/* L'icône est muette : la provenance se dit ici au lecteur
                  d'écran. */}
              {depot.sourceType === "IMAGE" ? (
                <span className="sr-only">{t("capture")} </span>
              ) : null}
              {/* L'aperçu est tronqué : un accent grave resté seul s'affiche
                  littéralement, c'est voulu. */}
              <TexteTechnique>{depot.apercu || t("captureEnLecture")}</TexteTechnique>
            </p>

            <p className="pt-pas-6 gap-x-pas-3 gap-y-pas-2 text-mono mt-auto flex flex-wrap items-center text-stone-500">
              {depot.sourceType === "IMAGE" ? (
                <Capture aria-hidden className="size-4 shrink-0" />
              ) : null}
              <AvancementDuDepot depot={depot} />
              <span aria-hidden>·</span>
              <span>{tTemps("anciennete", anciennete(depot.createdAt, maintenant, fuseau))}</span>
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
