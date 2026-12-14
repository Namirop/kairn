/**
 * L'heure du processus, tenue par la simulation. Le code applicatif prend son
 * instant par défaut avec `new Date()` à une trentaine d'endroits, et Prisma
 * date ses lignes de la même façon : remplacer `Date` les atteint tous, sans
 * rien changer au produit.
 */

const VraieDate = globalThis.Date;

let instantMs = VraieDate.now();

export function poserLInstant(instant: Date): void {
  instantMs = instant.getTime();
}

/** `new Date(x)` et `Date.UTC` restent ceux du moteur : seul « maintenant » change. */
export function installerLHorloge(depart: Date): void {
  poserLInstant(depart);

  globalThis.Date = new Proxy(VraieDate, {
    construct: (cible, parametres: unknown[], nouveau) =>
      Reflect.construct(cible, parametres.length === 0 ? [instantMs] : parametres, nouveau),
    apply: () => new VraieDate(instantMs).toString(),
    get: (cible, cle) => (cle === "now" ? () => instantMs : Reflect.get(cible, cle)),
  });
}
