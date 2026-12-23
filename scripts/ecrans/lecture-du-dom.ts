/**
 * De quoi lire une page, depuis la page. Ces fonctions sont injectées par leur
 * texte (`injection.ts`) : aucune ne peut citer un import ou une constante du
 * module, seulement une autre fonction injectée.
 */

export function nommer(element: Element): string {
  const role = element.getAttribute("role");
  const classe = element.getAttribute("class")?.split(/\s+/).slice(0, 3).join(".") ?? "";
  const texte = (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 50);

  return `${element.tagName.toLowerCase()}${role ? `[${role}]` : ""}${classe ? `.${classe}` : ""} « ${texte} »`;
}

/**
 * La largeur de l'appareil. Sur téléphone et tablette, `innerWidth` grandit avec une page trop
 * large : s'y fier, c'est ne jamais la voir déborder.
 */
export function largeurDeLEcran(): number {
  return Math.min(innerWidth, screen.width);
}

/** Les ancêtres, de l'élément lui-même à `body`. */
export function lignee(element: Element): Element[] {
  const chaine: Element[] = [];

  for (let courant: Element | null = element; courant; courant = courant.parentElement) {
    chaine.push(courant);
  }

  return chaine;
}

/** Vu par quelqu'un : ni caché, ni réservé au lecteur d'écran, ni décoratif. */
export function estVu(element: Element): boolean {
  const cadre = element.getBoundingClientRect();

  if (cadre.width <= 2 || cadre.height <= 2) return false;
  if (element.closest("[aria-hidden='true'], [inert], nextjs-portal")) return false;
  if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;

  return !lignee(element).some((ancetre) => {
    const { width, height } = ancetre.getBoundingClientRect();

    return width <= 2 && height <= 2;
  });
}

/** Les ancêtres jusqu'au premier qui défile : au-delà, ce qui manque s'atteint du doigt. */
export function ligneeSansDefiler(element: Element): Element[] {
  const chaine = lignee(element);
  const defilant = chaine.findIndex((ancetre) => {
    const { overflowX, overflowY } = getComputedStyle(ancetre);

    return /auto|scroll/.test(`${overflowX} ${overflowY}`);
  });

  return defilant < 0 ? chaine : chaine.slice(0, defilant);
}

export function resteColle(element: Element): boolean {
  return lignee(element).some((ancetre) => /fixed|sticky/.test(getComputedStyle(ancetre).position));
}

export type TexteAffiche = { element: Element; texte: string; cadres: DOMRect[] };

/** Chaque nœud de texte affiché, avec la place qu'il occupe vraiment. */
export function textesAffiches(): TexteAffiche[] {
  const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const trouves: TexteAffiche[] = [];

  while (parcours.nextNode()) {
    const noeud = parcours.currentNode;
    const element = noeud.parentElement;
    const texte = noeud.textContent?.trim() ?? "";

    if (!element || !texte || element.closest("script, style, noscript, textarea, title")) continue;
    if (!estVu(element)) continue;

    const portee = document.createRange();

    portee.selectNodeContents(noeud);
    const cadres = [...portee.getClientRects()].filter((cadre) => cadre.width > 1);

    if (cadres.length > 0) trouves.push({ element, texte, cadres });
  }

  return trouves;
}

export type Couleur = { r: number; v: number; b: number; a: number };

/** Toute écriture CSS d'une couleur (`oklch`, `color-mix`…), lue par le moteur lui-même. */
export function lireLaCouleur(valeur: string): Couleur {
  const toile = document.createElement("canvas");

  toile.width = 1;
  toile.height = 1;
  const trait = toile.getContext("2d", { willReadFrequently: true });

  if (!trait) return { r: 0, v: 0, b: 0, a: 0 };

  trait.fillStyle = valeur;
  trait.fillRect(0, 0, 1, 1);
  const [r = 0, v = 0, b = 0, a = 0] = trait.getImageData(0, 0, 1, 1).data;

  return { r, v, b, a: a / 255 };
}

/** Le premier fond opaque sous l'élément ; `null` si une image ou un dégradé s'interpose. */
export function fondSous(element: Element): Couleur | null {
  for (const ancetre of lignee(element)) {
    const style = getComputedStyle(ancetre);

    if (style.backgroundImage !== "none") return null;

    const couleur = lireLaCouleur(style.backgroundColor);

    if (couleur.a > 0.98) return couleur;
    if (couleur.a > 0.02) return null;
  }

  return null;
}

/** Ce qui défile : la fenêtre au téléphone, la feuille de l'application au bureau. */
export function zoneQuiDefile(): Element {
  const racine = document.scrollingElement ?? document.documentElement;

  if (racine.scrollHeight > racine.clientHeight + 4) return racine;

  const internes = [...document.querySelectorAll("*")].filter((element) => {
    const { overflowY } = getComputedStyle(element);

    return (
      (overflowY === "auto" || overflowY === "scroll") &&
      element.clientHeight > innerHeight / 2 &&
      element.scrollHeight > element.clientHeight + 4
    );
  });

  return internes[0] ?? racine;
}
