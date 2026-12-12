import type { Page } from "@playwright/test";

/**
 * Une page dont le temps n'avance qu'à la demande, d'une image vidéo à la fois.
 *
 * Photographier une page qui vit au rythme de l'horloge donne une dizaine
 * d'images par seconde, et une vidéo qui saccade. Ici, entre deux photos, la
 * page est arrêtée : ses minuteurs (horloge de Playwright), ses animations CSS
 * et Web Animations (avancées à la main) et ses défilements doux (repris en
 * JavaScript, donc soumis à la même horloge). Chaque photo prend le temps
 * qu'elle veut, la vidéo reste à 30 images par seconde exactes.
 */

export const IMAGES_PAR_SECONDE = 30;
const PAS_MS = 1000 / IMAGES_PAR_SECONDE;

/** Durée d'un défilement doux, proche de celle de Chromium sur une courte distance. */
const DEFILEMENT_MS = 420;

/**
 * Installé avant tout script de la page. Le défilement doux natif est tenu par
 * le compositeur, hors de portée : on lit sa destination, puis on l'y mène.
 */
const SCRIPT_DE_PAGE = `
(() => {
  const rampe = (t) => 1 - Math.pow(1 - t, 3);
  const mener = (arrivee, duree) => new Promise((fini) => {
    const depart = window.scrollY;
    const ecart = arrivee - depart;
    const debut = performance.now();
    const pas = () => {
      const t = Math.min(1, (performance.now() - debut) / duree);
      window.scrollTo({ top: depart + ecart * rampe(t), behavior: "instant" });
      if (t < 1) requestAnimationFrame(pas); else fini();
    };
    requestAnimationFrame(pas);
  });
  window.__menerLeDefilement = mener;
  const natif = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (options) {
    if (typeof options !== "object" || options.behavior !== "smooth") return natif.call(this, options);
    const depart = window.scrollY;
    natif.call(this, { ...options, behavior: "instant" });
    const arrivee = window.scrollY;
    window.scrollTo({ top: depart, behavior: "instant" });
    if (Math.abs(arrivee - depart) > 1) mener(arrivee, ${DEFILEMENT_MS});
  };
  const suivies = new Map();
  window.__avancerLesAnimations = (pas) => {
    for (const animation of document.getAnimations()) {
      if (animation.playState === "finished") continue;
      const ecoule = suivies.has(animation) ? suivies.get(animation) + pas : 0;
      const fin = animation.effect?.getComputedTiming().endTime ?? 0;
      suivies.set(animation, ecoule);
      if (Number.isFinite(fin) && ecoule >= fin) { animation.finish(); suivies.delete(animation); }
      else { animation.pause(); animation.currentTime = ecoule; }
    }
  };
})();
`;

export async function preparerLaPage(page: Page): Promise<void> {
  await page.addInitScript({ content: SCRIPT_DE_PAGE });
  await page.clock.install({ time: new Date() });
}

/** Photographie une suite d'images régulières ; `photo` reçoit chacune, dans l'ordre. */
export class TempsPilote {
  #arrete = false;

  constructor(
    private readonly page: Page,
    private readonly photo: () => Promise<void>,
  ) {}

  /** Fige l'horloge de la page ouverte : elle n'avancera plus que par `filmer`. */
  async figer(): Promise<void> {
    const maintenant = await this.page.evaluate(() => Date.now());

    await this.page.clock.pauseAt(maintenant + 50);
    this.#arrete = true;
  }

  /** Laisse l'horloge courir, le temps de charger une autre page hors champ. */
  async relacher(): Promise<void> {
    if (this.#arrete) await this.page.clock.resume();
    this.#arrete = false;
  }

  /** Fait avancer la page sans la photographier : de quoi finir une entrée. */
  async passer(ms: number): Promise<void> {
    for (let t = 0; t < ms; t += PAS_MS) await this.#avancer();
  }

  async filmer(ms: number): Promise<void> {
    for (let image = 0; image < Math.round(ms / PAS_MS); image += 1) {
      await this.#avancer();
      await this.photo();
    }
  }

  /** Défile jusqu'à une position, en douceur, sous l'objectif. */
  async defilerJusqua(top: number, ms: number): Promise<void> {
    await this.page.evaluate(
      `void window.__menerLeDefilement(Math.min(${top}, document.documentElement.scrollHeight - innerHeight), ${ms})`,
    );
    await this.filmer(ms + 2 * PAS_MS);
  }

  async #avancer(): Promise<void> {
    await this.page.clock.runFor(Math.round(PAS_MS));
    await this.page.evaluate(`window.__avancerLesAnimations(${PAS_MS})`);
  }
}
