import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  ARRIVEES,
  arriveeReconnue,
  ecrireLArriveeRetenue,
  LIENS_COURTS,
  lireLArriveeRetenue,
  premiereArrivee,
} from "./arrivee";

const uneArrivee = fc.constantFrom(...ARRIVEES);
const uneRetenue = fc.record({ arrivee: uneArrivee, comptee: fc.boolean() });

describe("LIENS_COURTS", () => {
  it("donne un canal et une langue à chaque lien de bio", () => {
    expect(LIENS_COURTS).toEqual({
      "/tt": { langue: "FR", arrivee: "tt-fr" },
      "/en/tt": { langue: "EN", arrivee: "tt-en" },
      "/ig": { langue: "FR", arrivee: "ig-fr" },
      "/en/ig": { langue: "EN", arrivee: "ig-en" },
    });
  });

  it("couvre chaque canal une fois, sauf l'arrivée directe", () => {
    const canaux = Object.values(LIENS_COURTS).map((lien) => lien.arrivee);

    expect([...canaux, "direct"].sort()).toEqual([...ARRIVEES].sort());
  });
});

describe("arriveeReconnue", () => {
  it("refuse tout ce qui n'est pas un canal", () => {
    expect(arriveeReconnue("ig-en")).toBe("ig-en");
    expect(arriveeReconnue("IG-EN")).toBeNull();
    expect(arriveeReconnue("fb-fr")).toBeNull();
    expect(arriveeReconnue("")).toBeNull();
  });
});

describe("lireLArriveeRetenue", () => {
  it("relit ce qui a été écrit", () => {
    fc.assert(
      fc.property(uneRetenue, (retenue) => {
        expect(lireLArriveeRetenue(ecrireLArriveeRetenue(retenue))).toEqual(retenue);
      }),
    );
  });

  it("rend nul pour un cookie absent ou trafiqué", () => {
    for (const valeur of [undefined, null, "", ".vu", "ig-en.vu.vu", "ig-en ", "compte-42"]) {
      expect(lireLArriveeRetenue(valeur)).toBeNull();
    }
  });

  it("ne rend jamais un canal hors de la liste, quel que soit le cookie", () => {
    fc.assert(
      fc.property(fc.string(), (valeur) => {
        const retenue = lireLArriveeRetenue(valeur);

        expect(retenue === null || ARRIVEES.includes(retenue.arrivee)).toBe(true);
      }),
    );
  });
});

describe("premiereArrivee", () => {
  it("retient le canal quand rien ne l'est encore, sans le dire compté", () => {
    expect(premiereArrivee(undefined, "ig-en")).toEqual({ arrivee: "ig-en", comptee: false });
    expect(premiereArrivee("trafiqué", "tt-fr")).toEqual({ arrivee: "tt-fr", comptee: false });
  });

  it("ne remplace jamais une première arrivée, comptée ou non", () => {
    fc.assert(
      fc.property(uneRetenue, uneArrivee, (retenue, suivante) => {
        expect(premiereArrivee(ecrireLArriveeRetenue(retenue), suivante)).toBeNull();
      }),
    );
  });
});
