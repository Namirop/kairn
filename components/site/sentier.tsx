import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { ArêtesDePierre } from "@/components/cairn/aretes-de-pierre";
import { Panneau } from "@/components/coquille/panneau";
import { Apparition, Temps } from "@/components/site/apparition";
import { EcrinDeScene } from "@/components/site/ecrin-de-scene";
import { empiler, LARGEUR_VUE } from "@/lib/domain/cairn-empilement";
import { espacesInsecables } from "@/lib/domain/espaces-insecables";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Le sentier : trois gestes, chacun montré par une scène muette plutôt que
 * décrit. Une séquence réelle, mais pas une rangée de trois cartes égales :
 * la découpe, le geste que personne ne fait à la main, prend la plus large
 * des deux premières places ; le retour prend toute la largeur, parce que
 * c'est un trajet, et y pose son texte à côté de sa scène.
 *
 * Les cartes sont des feuilles claires posées sur le lac, et chaque scène se
 * joue dans un écrin de la couleur de la terre : trois valeurs franches, la
 * carte ne se confond ni avec son fond ni avec ce qu'elle montre. Une scène
 * tient entière dans son écrin, à toutes les largeurs : rien n'y est placé à
 * une hauteur fixe.
 *
 * Les scènes sont des exemples, pas le produit : `aria-hidden`, le texte de
 * chaque carte dit déjà ce qu'elles montrent.
 */

/** Les concepts sortis du paragraphe, et le nombre de questions de chacun. */
const CONCEPTS = [
  { cle: "concept1", questions: 4 },
  { cle: "concept2", questions: 4 },
  { cle: "concept3", questions: 3 },
] as const;

/**
 * Les retours d'un concept, en jours depuis le dépôt : l'écart grandit. Leur
 * place sur la voie vit dans `accueil.css`, avec l'avancée du trait.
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
        <EcrinDeScene className="scene-depot">
          <span className="feuille-dessous" data-rang="2" />
          <span className="feuille-dessous" data-rang="1" />
          <div className="feuille-de-scene">
            <p>
              <span className="texte-colle">{t("deposer.scene.texte")}</span>
            </p>
            <div className="pied-de-scene">
              <span className="touches-de-scene">
                {TOUCHES.map((touche) => (
                  <kbd key={touche}>{touche}</kbd>
                ))}
                {/* Un téléphone n'a pas de Ctrl V : il a ce menu. */}
                <kbd data-tactile>{t("deposer.scene.coller")}</kbd>
              </span>
              <span className="tampon-de-scene">
                <Check strokeWidth={3} />
                {t("deposer.scene.depose")}
              </span>
            </div>
          </div>
        </EcrinDeScene>
      </CarteDeGeste>

      <CarteDeGeste
        titre={t("decouper.titre")}
        texte={t("decouper.texte")}
        className="lg:col-span-7"
      >
        <EcrinDeScene className="scene-decoupe">
          <p className="feuille-de-scene">
            {t.rich("decouper.scene.paragraphe", {
              m: (passage) => <mark>{passage}</mark>,
            })}
          </p>
          <div className="concepts-de-scene">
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
          <p className="feuille-de-scene">
            {t("revenir.scene.avant")}{" "}
            <span className="trou-de-scene">
              <span>{t("revenir.scene.reponse")}</span>
            </span>{" "}
            {t("revenir.scene.apres")}
          </p>
          <div className="rail-de-scene">
            <span className="voie-de-scene" />
            {JALONS.map((jours) => (
              <span key={jours} className="jalon-de-scene">
                <i />
                <small>{t("revenir.scene.jalon", { jours })}</small>
              </span>
            ))}
            <span className="cairn-de-scene">
              <CairnAcquis />
              <small>{t("revenir.scene.acquis")}</small>
            </span>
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
          <h3 className="font-display text-[1.5rem] leading-[1.1] font-bold tracking-[-0.01em]">
            {titre}
          </h3>
          <p className="max-w-[44em] text-[0.9375rem] leading-[1.5] text-stone-500">
            {espacesInsecables(texte)}
          </p>
        </div>
        {children}
      </Temps>
    </Apparition>
  );
}

/** Quatre pierres ; la dernière tombe à la fin du trajet. */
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
              <ArêtesDePierre pierre={pierre} derniere={derniere} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
