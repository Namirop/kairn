// i18n-ignore-fichier — outil de l'administrateur, qui reste en français par décision du 08/10/2026.
import { nombre } from "@/components/administration/formats";
import { NOMS_DES_CANAUX } from "@/components/administration/noms-des-canaux";
import { Section } from "@/components/administration/section";
import { ARRIVEES } from "@/lib/domain/arrivee";
import type { LigneDEntonnoir } from "@/lib/domain/entonnoir";
import { cn } from "@/lib/fusion-des-classes";

const ETAPES = [
  { cle: "visites", abrege: "Vis.", entier: "Visites" },
  { cle: "essais", abrege: "Ess.", entier: "Essais" },
  { cle: "inscriptions", abrege: "Insc.", entier: "Inscriptions" },
] as const;

/** Un jour par ligne, un canal par groupe de trois colonnes : deux publications se comparent d'un coup d'œil. */
export function BlocEntonnoir({ lignes }: { lignes: LigneDEntonnoir[] }) {
  const jours = [...new Set(lignes.map((ligne) => ligne.jour))].reverse();

  return (
    <Section
      intitule="Jour par jour"
      contexte="Du plus récent au plus ancien, sur trente jours. Rien n'est affiché avant le premier jour compté."
    >
      <div className="overflow-x-auto">
        <table className="text-petit w-full min-w-[56rem] border-collapse">
          <thead className="text-stone-500">
            <tr>
              <th
                scope="col"
                rowSpan={2}
                className="py-pas-2 pr-pas-4 text-left align-bottom font-normal"
              >
                Jour
              </th>
              {ARRIVEES.map((arrivee) => (
                <th
                  key={arrivee}
                  scope="colgroup"
                  colSpan={ETAPES.length}
                  className="pt-pas-2 pl-pas-6 text-right font-normal text-stone-900"
                >
                  {NOMS_DES_CANAUX[arrivee]}
                </th>
              ))}
            </tr>
            <tr>
              {ARRIVEES.flatMap((arrivee) =>
                ETAPES.map(({ cle, abrege, entier }, rang) => (
                  <th
                    key={`${arrivee} ${cle}`}
                    scope="col"
                    className={cn("pb-pas-2 text-right font-normal", retrait(rang))}
                  >
                    <abbr title={entier} className="no-underline">
                      {abrege}
                    </abbr>
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {jours.map((jour) => (
              <tr key={jour} className="border-t border-stone-300">
                <th
                  scope="row"
                  className="py-pas-2 pr-pas-4 text-left font-mono font-normal whitespace-nowrap tabular-nums"
                >
                  {jour}
                </th>
                {lignes
                  .filter((ligne) => ligne.jour === jour)
                  .flatMap((ligne) =>
                    ETAPES.map(({ cle }, rang) => (
                      <Chiffre key={`${ligne.arrivee} ${cle}`} valeur={ligne[cle]} rang={rang} />
                    )),
                  )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

/** L'espace sépare les canaux, pas un filet : le premier chiffre d'un groupe s'écarte. */
function retrait(rang: number): string {
  return rang === 0 ? "pl-pas-6" : "pl-pas-2";
}

/** Les zéros s'effacent sans disparaître : la plupart des cases en sont, au début. */
function Chiffre({ valeur, rang }: { valeur: number; rang: number }) {
  return (
    <td
      className={cn(
        "py-pas-2 text-right font-mono tabular-nums",
        retrait(rang),
        valeur === 0 ? "text-stone-500" : "text-stone-900",
      )}
    >
      {nombre(valeur)}
    </td>
  );
}
