import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Panneau } from "@/components/coquille/panneau";
import { PileDePanneaux } from "@/components/coquille/pile-de-panneaux";
import { ConceptCorrigeable } from "@/components/depots/concept-corrigeable";
import { EntreeDansLaSerie } from "@/components/depots/entree-dans-la-serie";
import { ANCRE_A_VERIFIER, ConceptsAVerifier } from "@/components/depots/concepts-a-verifier";
import { GestesDuDepot } from "@/components/depots/gestes-du-depot";
import { SuivreLAvancement } from "@/components/depots/suivre-lavancement";
import { PointDeTravail } from "@/components/depots/point-de-travail";
import { VideDuDepot } from "@/components/depots/vide-du-depot";
import { Badge } from "@/components/ui/badge";
import { TexteRiche } from "@/components/typographie/texte-riche";
import { ROUTES } from "@/lib/auth/routes";
import { lireLUtilisateur } from "@/lib/auth/session";
import { lireDepotDetaille } from "@/lib/db/depot-detaille";
import { lireChargeDuJour } from "@/lib/db/session-du-jour";
import { lireFuseauUtilisateur } from "@/lib/db/reglages-du-compte";
import { anciennete } from "@/lib/domain/echeance";
import { etatDuDepot, redecoupable, travailEnCours } from "@/lib/domain/etat-depot";
import { PLAFOND_CONCEPTS_PAR_DEPOT } from "@/lib/domain/plafond-de-concepts";
import { CARACTERES_MAXIMUM } from "@/lib/depots/bornes-du-depot";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("depots.depot");

  return { title: t("metaTitre") };
}

/**
 * Un dépôt et ce qu'il a donné.
 *
 * Trois fins sans concept sont distinguées — rejeté faute de matière, arrêté
 * par une panne, vidé par son auteur — parce qu'elles n'appellent pas la même
 * conduite.
 */
export default async function PageDepot({ params }: { params: Promise<{ id: string }> }) {
  const tEtat = await getTranslations("etatDepot");
  const tTemps = await getTranslations("temps");
  const t = await getTranslations("depots.depot");
  const utilisateur = await lireLUtilisateur();

  if (!utilisateur) redirect(ROUTES.connexion);

  const { id } = await params;
  const depot = await lireDepotDetaille(id, utilisateur.id);

  if (!depot) notFound();

  const fuseau = await lireFuseauUtilisateur(utilisateur.id);
  const etat = etatDuDepot({
    status: depot.status,
    travaux: depot.travauxEnCours,
    concepts: depot.concepts.length,
  });
  // Lu seulement une fois la chaîne finie : c'est le seul état où le compte de
  // la journée tient compte de ce dépôt.
  const duJour = etat === "pret" ? await lireChargeDuJour(utilisateur.id) : null;
  const depose = depot.rawContent.trim() || depot.extractedText || "";
  /*
    On montre ce sur quoi on sera questionné : quand la consigne écarte une
    partie du dépôt, seule la partie retenue s'affiche, avec une mention dessous.
    `rawContent` reste intact et c'est lui qui repartirait au modèle. Voir
    `lib/domain/texte-retenu.ts`.
  */
  const texte = depot.texteRetenu ?? depose;
  // Les concepts que le modèle a marqués douteux, dans l'ordre de la liste :
  // c'est le premier qui porte l'ancre, et c'est vers lui que le chapeau mène.
  const aVerifier = depot.concepts.filter((concept) => concept.uncertain);

  return (
    <PileDePanneaux sol="craie">
      <Panneau surface="craie" remplit className="md:pt-pas-12 md:pb-pas-16">
        {/* Le chapeau : ce que le dépôt a donné, en titre, et à sa droite ce
            que ça change à la journée. Centré sur téléphone, où il est seul
            dans la largeur, comme le compteur de l'accueil. */}
        <div className="gap-pas-6 lg:gap-pas-8 grid lg:grid-cols-12 lg:items-end">
          <div className="max-md:flex max-md:flex-col max-md:items-center max-md:text-center lg:col-span-7">
            <Link
              href={ROUTES.depots}
              className="text-petit rounded-galet gap-pas-1 inline-flex items-center font-semibold text-stone-500 transition-colors hover:text-stone-900"
            >
              <ArrowLeft aria-hidden className="size-4" />
              {t("retour")}
            </Link>

            <h1 className="mt-pas-6 font-display text-titre-page leading-[0.95] font-extrabold tracking-[-0.035em]">
              {t("titre", { nombre: depot.concepts.length })}
            </h1>

            <p className="mt-pas-3 gap-pas-3 text-petit flex flex-wrap items-center text-stone-500 max-md:justify-center">
              {etat === "pret" ? null : (
                // Seule une panne prend la couleur d'alerte : un dépôt sans
                // matière n'a rien cassé.
                <Badge variant={etat === "echec" ? "alerte" : "pose"}>
                  {/* Le point dit que ça tourne là où le libellé, seul, ne dit
                      que l'étape — voir `PointDeTravail`. */}
                  {travailEnCours(etat) ? <PointDeTravail /> : null}
                  {tEtat(etat)}
                </Badge>
              )}
              <span>
                {t("depose", {
                  quand: tTemps("anciennete", anciennete(depot.createdAt, new Date(), fuseau)),
                })}
              </span>
            </p>

            <ConceptsAVerifier nombre={aVerifier.length} />

            {/* Monté seulement quand un travail tourne : ailleurs,
                l'interrogation bouclerait sur une page qui ne bougera plus. Une
                demande qui attend sa date n'en est pas un — voir
                `travailEnCours`. */}
            {travailEnCours(etat) ? (
              <SuivreLAvancement inputId={depot.id} etat={etat} concepts={depot.concepts.length} />
            ) : null}
          </div>

          {/* Seulement quand la chaîne a fini : avant, on compterait des
              concepts qui n'ont pas encore leurs questions. */}
          {duJour ? <EntreeDansLaSerie charge={duJour.charge} className="lg:col-span-5" /> : null}
        </div>

        {/* Deux colonnes sur grand écran : le texte déposé, qui reste sous les
            yeux pendant qu'on parcourt ce qu'on en a tiré. L'ordre du document
            est celui du téléphone : le texte d'abord, puis les concepts. */}
        <div className="mt-pas-12 gap-pas-8 grid lg:grid-cols-12 lg:items-start">
          {texte ? (
            <section
              aria-labelledby="titre-texte"
              className="rounded-carte bg-surface-feuille p-pas-6 md:p-pas-8 lg:top-pas-6 lg:ascenseur-discret shadow-(--profondeur-carte) lg:sticky lg:col-span-5 lg:max-h-[calc(100dvh-4.5rem)] lg:overflow-y-auto"
            >
              <h2 id="titre-texte" className="font-display text-titre-bloc leading-tight font-bold">
                {t("ceQueTuAsDepose")}
              </h2>
              {/* `TexteRiche` et non `whitespace-pre-wrap` : celui-ci garderait
                  les retours à la ligne d'un éditeur qui enroule, et ignorerait
                  les barrières de code. Les termes entre accents graves sont
                  relevés comme dans les concepts ; on ne devine pas le code. */}
              <div className="mt-pas-4 text-petit leading-relaxed text-stone-700">
                <TexteRiche>{texte}</TexteRiche>
              </div>
              {depot.texteRetenu ? (
                <p className="mt-pas-4 text-petit text-stone-500">{t("consigneEcartait")}</p>
              ) : null}

              {depot.texteTronque ? (
                <p className="mt-pas-4 text-petit text-stone-500">
                  {t("captureTronquee", { maximum: CARACTERES_MAXIMUM })}
                </p>
              ) : null}

              {/* La consigne se lit sous le dépôt et sans titre : un titre en
                  ferait une troisième section de même poids que les deux
                  vraies. */}
              {depot.instruction ? (
                <p className="mt-pas-4 text-petit text-stone-500">
                  {t("taConsigne", { consigne: depot.instruction })}
                </p>
              ) : null}
            </section>
          ) : null}

          <section
            aria-labelledby="titre-concepts"
            className={texte ? "lg:col-span-7" : "lg:col-span-8"}
          >
            <h2
              id="titre-concepts"
              className="font-display text-titre-bloc leading-tight font-bold"
            >
              {t("ceQuOnEnATire")}
            </h2>

            {depot.conceptsTronques ? (
              /*
                Les concepts sortent dans l'ordre du texte, pas par importance :
                la coupe emporte la fin. Le message ne prétend donc pas garder
                « les plus importants » ; il dit où la lecture s'est arrêtée, ce
                que montre le dernier concept de la liste. La borne est la
                nôtre : pas de reproche sur la longueur.
              */
              <p className="mt-pas-2 text-petit text-stone-500">
                {t("conceptsTronques", { plafond: PLAFOND_CONCEPTS_PAR_DEPOT })}
              </p>
            ) : null}

            {depot.concepts.length === 0 ? (
              <div className="mt-pas-2">
                <VideDuDepot etat={etat} motif={depot.failureReason} graine={depot.id} />
              </div>
            ) : (
              <ol className="mt-pas-4 gap-pas-4 flex flex-col">
                {depot.concepts.map((concept) => (
                  <ConceptCorrigeable
                    key={concept.id}
                    concept={concept}
                    inputId={depot.id}
                    ancre={concept.id === aVerifier[0]?.id ? ANCRE_A_VERIFIER : undefined}
                  />
                ))}
              </ol>
            )}

            <GestesDuDepot
              inputId={depot.id}
              redecoupable={redecoupable(etat)}
              concepts={depot.concepts.length}
            />
          </section>
        </div>
      </Panneau>
    </PileDePanneaux>
  );
}
