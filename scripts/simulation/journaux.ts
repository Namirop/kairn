/**
 * Ce que l'application écrit dans ses journaux pendant la simulation : gardé
 * pour le rapport, hors de la console, où 60 jours noieraient l'essentiel.
 */

/**
 * `after()` n'existe que derrière une requête : hors d'elle, le travail reste en
 * file et l'application le dit. La simulation l'exécute elle-même.
 */
const ATTENDUES = [/^Job \S+ créé mais non déclenché/];

const EMAIL = /^Email non envoyé/;

export class Journaux {
  /** Les e-mails qui seraient partis : sans clé, le client les journalise. */
  emails = 0;
  #inattendues: string[] = [];

  /** Remplace les trois niveaux que le produit emploie. `console.log` reste à la simulation. */
  installer(): void {
    console.info = (message: unknown) => {
      if (EMAIL.test(String(message))) this.emails += 1;
    };
    console.warn = (message: unknown) => this.#garder(message);
    console.error = (message: unknown) => this.#garder(message);
  }

  /** Les erreurs et avertissements depuis le dernier relevé. */
  relever(): string[] {
    const relevees = this.#inattendues;

    this.#inattendues = [];

    return relevees;
  }

  #garder(message: unknown): void {
    const texte = String(message);

    if (!ATTENDUES.some((motif) => motif.test(texte))) this.#inattendues.push(texte);
  }
}
