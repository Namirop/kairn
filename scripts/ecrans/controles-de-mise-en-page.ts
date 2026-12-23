import type { Constat } from "./constat";
import {
  estVu,
  fondSous,
  largeurDeLEcran,
  lignee,
  ligneeSansDefiler,
  lireLaCouleur,
  nommer,
  resteColle,
  textesAffiches,
  zoneQuiDefile,
} from "./lecture-du-dom";

/** Ce qui se mesure dans la mise en page. Injectées par leur texte : voir `lecture-du-dom.ts`. */

export function chercherLesDebordements(): Constat[] {
  const racine = document.documentElement;
  const constats: Constat[] = [];

  if (racine.scrollWidth > largeurDeLEcran() + 1) {
    constats.push({
      regle: "La page ne défile jamais de côté",
      gravite: "grave",
      ou: "page",
      detail: `${racine.scrollWidth - largeurDeLEcran()} px de trop en largeur`,
    });
  }

  for (const { element, cadres } of textesAffiches()) {
    const dehors = Math.max(
      ...cadres.map((cadre) => Math.max(cadre.right - largeurDeLEcran(), -cadre.left)),
    );

    if (dehors <= 1) continue;
    // Un tableau ou un bloc de code large se parcourt dans son propre cadre.
    if (
      lignee(element).some((ancetre) => /auto|scroll/.test(getComputedStyle(ancetre).overflowX))
    ) {
      continue;
    }

    constats.push({
      regle: "Aucun texte ne sort de l'écran",
      gravite: "grave",
      ou: nommer(element),
      detail: `dépasse de ${Math.round(dehors)} px`,
    });
  }

  return constats;
}

export function chercherLesTextesCoupes(): Constat[] {
  return textesAffiches().flatMap(({ element, cadres }) => {
    // Les lignes au-delà des points de suspension gardent un cadre, mais ne se
    // voient pas : un ancêtre qui les rogne ne coupe rien.
    if (lignee(element).some((ancetre) => getComputedStyle(ancetre).webkitLineClamp !== "none")) {
      return [];
    }

    const rogneur = ligneeSansDefiler(element).find((ancetre) => {
      const style = getComputedStyle(ancetre);

      if (!/hidden|clip/.test(`${style.overflowX} ${style.overflowY}`)) return false;
      // Une coupe annoncée par des points de suspension est voulue.
      if (style.textOverflow === "ellipsis") return false;

      const bord = ancetre.getBoundingClientRect();

      return cadres.some(
        (cadre) =>
          (style.overflowX !== "visible" &&
            (cadre.right > bord.right + 2 || cadre.left < bord.left - 2)) ||
          (style.overflowY !== "visible" &&
            (cadre.bottom > bord.bottom + 3 || cadre.top < bord.top - 3)),
      );
    });

    if (!rogneur) return [];

    return [
      {
        regle: "Aucun texte n'est coupé par son cadre",
        gravite: "moyenne" as const,
        ou: nommer(element),
        detail: `rogné par ${nommer(rogneur).slice(0, 60)}`,
      },
    ];
  });
}

/** La carte qui porte l'élément : le premier ancêtre peint, hors de la page elle-même. */
export function carteDe(element: Element): DOMRect | null {
  const carte = ligneeSansDefiler(element)
    .slice(1)
    .find((ancetre) => lireLaCouleur(getComputedStyle(ancetre).backgroundColor).a > 0.02);

  return !carte || carte === document.body ? null : carte.getBoundingClientRect();
}

/** Un bouton ou un mot plus large que la carte qui le porte. */
export function chercherCeQuiDepasseDeSaCarte(): Constat[] {
  const boutons = [...document.querySelectorAll("button, a, input, select, textarea")]
    .filter((element) => estVu(element))
    .map((element) => ({ element, cadres: [element.getBoundingClientRect()] }));

  // Un texte que son propre bloc rogne finit par des points de suspension.
  const textes = textesAffiches().filter(
    ({ element }) => getComputedStyle(element).overflowX === "visible",
  );

  return [...boutons, ...textes].flatMap(({ element, cadres }) => {
    const carte = resteColle(element) ? null : carteDe(element);

    if (!carte) return [];

    const dehors = Math.max(
      ...cadres.map(({ left, right }) => Math.max(right - carte.right, carte.left - left)),
    );

    // Quelques pixels : la marge négative qui aligne un bouton fantôme sur son texte.
    if (dehors <= 2) return [];

    return [
      {
        regle: "Rien ne dépasse de sa carte",
        gravite: "moyenne" as const,
        ou: nommer(element),
        detail: `dépasse de ${Math.round(dehors)} px`,
      },
    ];
  });
}

/** Ce que l'iPhone découvre en tirant la page : le fond de `body`, sous le sol de l'écran. */
export function comparerLesFonds(): Constat[] {
  const page = fondSous(document.body) ?? { r: 255, v: 255, b: 255, a: 1 };
  // L'accueil prolonge son ciel par un bloc posé au-dessus de la page. Un dégradé
  // ne se compare pas à une couleur : on vérifie seulement que ce bloc est peint.
  const site = document.querySelector('[data-sol="site"]');
  const ciel = site ? lireLaCouleur(getComputedStyle(site, "::before").backgroundColor) : null;
  const defile = zoneQuiDefile();
  const constats: Constat[] = [];

  for (const [bord, hauteur, y] of [
    ["haut", 0, 2],
    ["bas", defile.scrollHeight, innerHeight - 2],
  ] as const) {
    defile.scrollTo({ top: hauteur, behavior: "instant" });

    const sol = document
      .elementsFromPoint(3, y)
      .filter((element) => !resteColle(element))
      .filter((element) => !element.closest("nav, header"))
      .map((element) => fondSous(element))
      .find((couleur) => couleur !== null);

    if (!sol || (bord === "haut" && ciel && ciel.a > 0)) continue;

    const ecart = Math.abs(sol.r - page.r) + Math.abs(sol.v - page.v) + Math.abs(sol.b - page.b);

    if (ecart > 12) {
      constats.push({
        regle: "Tirer la page ne découvre pas une autre couleur",
        gravite: "moyenne",
        ou: `bord ${bord} de la page`,
        detail: `sol rgb(${sol.r} ${sol.v} ${sol.b}), fond de page rgb(${page.r} ${page.v} ${page.b})`,
      });
    }
  }

  defile.scrollTo({ top: 0, behavior: "instant" });

  return constats;
}

/** Un texte caché sous un autre élément, sans qu'un défilement puisse l'en sortir. */
export function chercherLesRecouvrements(): Constat[] {
  const defile = zoneQuiDefile();

  defile.scrollTo({ top: defile.scrollHeight, behavior: "instant" });

  const constats = textesAffiches().flatMap(({ element, cadres }) => {
    const cadre = cadres[0];

    // Un panneau épinglé que le suivant recouvre au défilement le fait exprès.
    if (!cadre || resteColle(element)) return [];

    const x = cadre.left + Math.min(cadre.width / 2, 20);
    // Le bas du texte : une barre qui n'en mange que la moitié le gâche autant.
    const y = cadre.bottom - cadre.height / 4;

    // En haut, un texte qui passe sous l'en-tête collé en ressort en remontant.
    if (x < 0 || x > largeurDeLEcran() || y < innerHeight / 2 || y > innerHeight) return [];

    const dessus = document.elementFromPoint(x, y);

    if (!dessus || dessus.contains(element) || element.contains(dessus)) return [];
    if (!estVu(dessus) || getComputedStyle(dessus).pointerEvents === "none") return [];

    return [
      {
        regle: "Aucun texte n'est caché sous un autre élément en bas de page",
        gravite: "moyenne" as const,
        ou: nommer(element),
        detail: `sous ${nommer(dessus).slice(0, 70)}`,
      },
    ];
  });

  defile.scrollTo({ top: 0, behavior: "instant" });

  return constats;
}
