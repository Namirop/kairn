// i18n-ignore-fichier — outil de l'administrateur, qui reste en français par décision du 08/10/2026.
import { nombre, pourcentage } from "@/components/administration/formats";
import { NOMS_DES_CANAUX } from "@/components/administration/noms-des-canaux";
import { Section } from "@/components/administration/section";
import { taux, totalDesPassages, type CumulDArrivee, type Passages } from "@/lib/domain/entonnoir";
import { cn } from "@/lib/fusion-des-classes";

/**
 * Les deux taux partent de la visite, seul départ commun : on peut s'inscrire
 * sans avoir essayé.
 */
export function BlocCumulDArrivees({
  intitule,
  contexte,
  cumuls,
}: {
  intitule: string;
  contexte: string;
  cumuls: CumulDArrivee[];
}) {
  return (
    <Section intitule={intitule} contexte={contexte}>
      <div className="overflow-x-auto">
        <table className="text-petit w-full min-w-[40rem] border-collapse">
          <thead>
            <tr className="border-b border-stone-300 text-left text-stone-500">
              <th scope="col" className="py-pas-2 pr-pas-4 font-normal">
                Canal
              </th>
              <Entete>Visites</Entete>
              <Entete>Essais</Entete>
              <Entete>Inscriptions</Entete>
              <Entete>Essais par visite</Entete>
              <Entete>Inscriptions par visite</Entete>
            </tr>
          </thead>
          <tbody>
            {cumuls.map((cumul) => (
              <Ligne
                key={cumul.arrivee}
                intitule={NOMS_DES_CANAUX[cumul.arrivee]}
                passages={cumul}
              />
            ))}
          </tbody>
          <tfoot>
            <Ligne intitule="Tous" passages={totalDesPassages(cumuls)} total />
          </tfoot>
        </table>
      </div>
    </Section>
  );
}

function Entete({ children }: { children: string }) {
  return (
    <th scope="col" className="py-pas-2 pl-pas-4 text-right font-normal">
      {children}
    </th>
  );
}

function Ligne({
  intitule,
  passages: { visites, essais, inscriptions },
  total = false,
}: {
  intitule: string;
  passages: Passages;
  total?: boolean;
}) {
  const valeurs = {
    visites: nombre(visites),
    essais: nombre(essais),
    inscriptions: nombre(inscriptions),
    tauxDEssai: pourcentage(taux(essais, visites)),
    tauxDInscription: pourcentage(taux(inscriptions, visites)),
  };

  return (
    <tr className={cn("border-b border-stone-300 last:border-b-0", total && "font-semibold")}>
      <th scope="row" className={cn("py-pas-2 pr-pas-4 text-left", !total && "font-normal")}>
        {intitule}
      </th>
      {Object.entries(valeurs).map(([cle, valeur]) => (
        <td key={cle} className="py-pas-2 pl-pas-4 text-right font-mono tabular-nums">
          {valeur}
        </td>
      ))}
    </tr>
  );
}
