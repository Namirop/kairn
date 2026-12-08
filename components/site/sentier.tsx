import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArêtesDePierre } from "@/components/cairn/aretes-de-pierre";
import { Panneau } from "@/components/coquille/panneau";
import { Apparition, Temps } from "@/components/site/apparition";
import { EcrinDeScene } from "@/components/site/ecrin-de-scene";
import { empiler, LARGEUR_VUE } from "@/lib/domain/cairn-empilement";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Le sentier : trois gestes, chacun montré par une scène muette plutôt que
 * décrit. Une séquence réelle, mais pas une rangée de trois cartes égales :
 * la découpe, le geste que personne ne fait à la main, prend la plus large
 * des deux premières places ; le retour prend toute la largeur, parce que
 * c'est un trajet, et y pose son texte à côté de sa scène.
 *
 * Sur bureau, la feuille tient dans la hauteur d'un portable : les scènes
 * sont plates et rognées en bas, des fenêtres sur une interface plus grande,
 * et le rythme est serré, la coupe de roche au-dessus donnant l'air du haut.
 *
 * Les scènes sont des exemples, pas le produit : `aria-hidden`, le texte de
 * chaque carte dit déjà ce qu'elles montrent.
 */

/** Les lignes de la page collée, dans l'ordre où elles se tapent. */
const LIGNES = ["ligne1", "ligne2", "ligne3", "ligne4"] as const;

/** Les concepts sortis du paragraphe, et le nombre de questions de chacun. */
const CONCEPTS = [
  { cle: "concept1", questions: 4 },
  { cle: "concept2", questions: 4 },
  { cle: "concept3", questions: 3 },
] as const;

/**
 * Les retours d'un concept, en jours depuis le dépôt : l'écart grandit. Leur
 * place sur la voie vit dans `accueil.css`, avec le trajet de la question.
 */
const JALONS = [0, 2, 6, 15, 40] as const;

// i18n-ignore — des touches du clavier, qui ne se traduisent pas.
const TOUCHES = ["Ctrl", "V"] as const;

export function Sentier() {
  const t = useTranslations("site.accueil.sentier");

  return (
    <Panneau
      surface="lac"
      mesure="vitrine"
      aere
      className="gap-pas-4 py-pas-8 grid lg:grid-cols-12 lg:gap-[1.125rem]"
    >
      {/* Sur une ligne sur bureau : sur deux, il prendrait la hauteur d'une
          carte. */}
      <Apparition ecart={0.26} className="lg:pb-pas-2 lg:col-span-12">
        <h2 className="font-display text-h2-site leading-[1] font-bold tracking-[-0.02em]">
          <Temps balise="span" pierre className="block lg:inline-block">
            {t("titreHaut")}
          </Temps>{" "}
          <Temps balise="span" pierre className="block lg:inline-block">
            {t("titreBas")}
          </Temps>
        </h2>
      </Apparition>

      <CarteDeGeste titre={t("deposer.titre")} texte={t("deposer.texte")} className="lg:col-span-5">
        <EcrinDeScene>
          <div className="touches-de-scene">
            {TOUCHES.map((touche) => (
              <kbd key={touche}>{touche}</kbd>
            ))}
          </div>
          <span className="tampon-de-scene">{t("deposer.scene.depose")}</span>
          <div className="page-collee" data-dessous="2" />
          <div className="page-collee" data-dessous="1" />
          <div className="page-collee">
            {LIGNES.map((ligne) => (
              <span key={ligne} className="ligne-collee">
                {t(`deposer.scene.${ligne}`)}
              </span>
            ))}
          </div>
        </EcrinDeScene>
      </CarteDeGeste>

      <CarteDeGeste
        titre={t("decouper.titre")}
        texte={t("decouper.texte")}
        className="lg:col-span-7"
      >
        <EcrinDeScene className="scene-decoupe">
          <p className="paragraphe-de-scene">
            {t.rich("decouper.scene.paragraphe", {
              m: (passage) => <mark>{passage}</mark>,
            })}
          </p>
          <div className="avancee-de-scene text-mono font-mono">
            <i>
              <i />
            </i>
            <span>{t("decouper.scene.bilan")}</span>
          </div>
          <div className="gap-pas-2 flex flex-col">
            {CONCEPTS.map(({ cle, questions }) => (
              <div key={cle} className="concept-de-scene">
                {t(`decouper.scene.${cle}`)}
                <small>{t("decouper.scene.questions", { nombre: questions })}</small>
              </div>
            ))}
          </div>
        </EcrinDeScene>
      </CarteDeGeste>

      <CarteDeGeste
        titre={t("revenir.titre")}
        texte={t("revenir.texte")}
        enLigne
        className="lg:col-span-12"
      >
        <EcrinDeScene className="scene-retour">
          <div className="voie-de-scene">
            {JALONS.map((jours) => (
              <i key={jours} className="jalon-de-scene">
                <span>{t("revenir.scene.jalon", { jours })}</span>
              </i>
            ))}
          </div>
          <div className="question-en-voyage">
            {t("revenir.scene.avant")} <span className="trou-de-lapercu" />{" "}
            {t("revenir.scene.apres")}
          </div>
          <div className="cairn-de-scene">
            <CairnAcquis />
            <span>{t("revenir.scene.acquis")}</span>
          </div>
        </EcrinDeScene>
      </CarteDeGeste>
    </Panneau>
  );
}

function CarteDeGeste({
  titre,
  texte,
  enLigne = false,
  className,
  children,
}: {
  titre: string;
  texte: string;
  /** Le texte à côté de la scène sur bureau, pour une carte toute en largeur. */
  enLigne?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Apparition className={cn("flex", className)}>
      <Temps className={cn("carte-de-geste flex-1", enLigne && "carte-en-ligne")}>
        <div className="gap-pas-2 flex flex-col">
          <h3 className="font-display text-[1.375rem] leading-[1.1] font-bold">{titre}</h3>
          <p className="max-w-[40em] text-[0.9375rem] leading-[1.5] text-stone-100">{texte}</p>
        </div>
        {children}
      </Temps>
    </Apparition>
  );
}

/** Quatre pierres claires sur le lac ; la dernière tombe à la fin du trajet. */
const PIERRES_DU_CAIRN = 4;

function CairnAcquis() {
  const { pierres, hauteur, ySol } = empiler(
    PIERRES_DU_CAIRN,
    Array.from({ length: PIERRES_DU_CAIRN }, (_, rang) => `sentier-acquis-${rang}`),
  );

  return (
    <svg viewBox={`0 ${-hauteur + ySol} ${LARGEUR_VUE} ${hauteur}`}>
      {pierres.map((pierre, rang) => {
        const derniere = rang === pierres.length - 1;

        return (
          <g
            key={pierre.cle}
            transform={`translate(${pierre.x} ${pierre.y}) rotate(${pierre.rotation})`}
          >
            {/* L'animation vit sur ce groupe intérieur : sur celui qui porte la
                position, elle remplacerait l'attribut `transform`. */}
            <g className={derniere ? "pierre-qui-arrive" : undefined}>
              <ArêtesDePierre pierre={pierre} derniere={derniere} clair />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
