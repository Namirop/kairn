import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { OPTIONS_DU_COOKIE_D_ARRIVEE } from "@/lib/auth/arrivee";
import { PARAMETRE_DE_SUITE, ROUTES } from "@/lib/auth/routes";
import {
  COOKIE_D_ARRIVEE,
  ecrireLArriveeRetenue,
  LIENS_COURTS,
  premiereArrivee,
  type Arrivee,
  type LienCourt,
} from "@/lib/domain/arrivee";
import { langueDepuisCode, langueDevinee } from "@/lib/domain/langue-devinee";
import { adressePublique, EN_TETE_DU_CHEMIN, estPagePublique } from "@/lib/i18n/adresses";
import { COOKIE_DE_LANGUE, EN_TETE_DE_LANGUE, LOCALE } from "@/lib/i18n/langues";
import type { Langue } from "@/lib/db/types";

/**
 * Deux barrages, l'un après l'autre.
 *
 * La langue des pages publiques. `/en/…` est réécrit vers la page unique, la
 * langue posée en en-tête et retenue en cookie ; `/fr/…` retient le français et
 * renvoie à l'adresse sans préfixe. Sans préfixe ni choix, `langueDevinee`
 * oriente selon le navigateur — sauf pour un compte connecté, dont la langue
 * n'est pas lisible ici : on ne le bascule pas en anglais sur la foi du
 * navigateur.
 *
 * L'entrée du groupe authentifié ne regarde que la présence du cookie de
 * session, pour ne pas afficher une coquille vide. La vérification qui fait
 * foi est côté serveur, dans les pages et les route handlers.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lienCourt = LIENS_COURTS[pathname];

  if (lienCourt) return servirUnLienCourt(request, lienCourt);

  const prefixe = /^\/(en|fr)(\/.*)?$/.exec(pathname);

  if (prefixe) return servirLaLangue(request, prefixe[1] === "en" ? "EN" : "FR", prefixe[2] ?? "/");

  if (estPagePublique(pathname)) return orienter(request);

  if (getSessionCookie(request)) return NextResponse.next();

  const destination = new URL(ROUTES.connexion, request.url);
  destination.searchParams.set(PARAMETRE_DE_SUITE, pathname);

  return NextResponse.redirect(destination);
}

function servirUnLienCourt(request: NextRequest, { langue, arrivee }: LienCourt): NextResponse {
  const reponse = NextResponse.rewrite(
    versLaPage(request, "/"),
    avecLaLangue(request, langue, "/"),
  );

  retenirLArrivee(request, reponse, arrivee);

  // Dans les deux langues : la connexion et la création du compte ne voient pas
  // cette adresse, et un navigateur anglais y rouvrirait tout en anglais.
  return retenir(reponse, langue);
}

/**
 * Le canal de la première arrivée, pour les totaux du jour. Posé sur l'accueil
 * servi, jamais sur une redirection : `/fr/tt` passerait pour une arrivée
 * directe. Un compte connecté n'arrive pas, il revient.
 */
function retenirLArrivee(request: NextRequest, reponse: NextResponse, arrivee: Arrivee): void {
  if (getSessionCookie(request)) return;

  const retenue = premiereArrivee(request.cookies.get(COOKIE_D_ARRIVEE)?.value, arrivee);

  if (!retenue) return;

  reponse.cookies.set(
    COOKIE_D_ARRIVEE,
    ecrireLArriveeRetenue(retenue),
    OPTIONS_DU_COOKIE_D_ARRIVEE,
  );
}

/** Le choix retenu un an, pour les pages qu'on visite sans compte. */
function retenir(reponse: NextResponse, langue: Langue): NextResponse {
  reponse.cookies.set(COOKIE_DE_LANGUE, LOCALE[langue], {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  return reponse;
}

function versLaPage(request: NextRequest, chemin: string): URL {
  const url = request.nextUrl.clone();
  url.pathname = chemin;

  return url;
}

function avecLaLangue(
  request: NextRequest,
  langue: Langue,
  chemin: string,
): { request: { headers: Headers } } {
  const enTetes = new Headers(request.headers);
  enTetes.set(EN_TETE_DE_LANGUE, LOCALE[langue]);
  // La page sans préfixe, pour que ses métadonnées désignent ses deux versions.
  enTetes.set(EN_TETE_DU_CHEMIN, chemin);

  return { request: { headers: enTetes } };
}

function servirLaLangue(request: NextRequest, langue: Langue, reste: string): NextResponse {
  // Le français n'a pas d'adresse préfixée, et une page de l'application n'en a
  // dans aucune langue : on retient le choix, puis on renvoie à la vraie adresse.
  if (langue === "FR" || !estPagePublique(reste)) {
    return retenir(NextResponse.redirect(versLaPage(request, reste)), langue);
  }

  const reponse = NextResponse.rewrite(
    versLaPage(request, reste),
    avecLaLangue(request, langue, reste),
  );

  if (reste === ROUTES.accueil) retenirLArrivee(request, reponse, "direct");

  return retenir(reponse, langue);
}

function orienter(request: NextRequest): NextResponse {
  const choix = request.cookies.get(COOKIE_DE_LANGUE)?.value;
  const connecte = Boolean(getSessionCookie(request));
  const langue =
    connecte && !langueDepuisCode(choix)
      ? "FR"
      : langueDevinee({ choix, acceptLanguage: request.headers.get("accept-language") });

  if (langue === "EN") {
    return NextResponse.redirect(
      versLaPage(request, adressePublique(request.nextUrl.pathname, "EN")),
    );
  }

  const reponse = NextResponse.next(avecLaLangue(request, "FR", request.nextUrl.pathname));

  if (request.nextUrl.pathname === ROUTES.accueil) retenirLArrivee(request, reponse, "direct");

  return reponse;
}

export const config = {
  matcher: [
    "/",
    "/tt",
    "/ig",
    "/en",
    "/en/:path*",
    "/fr",
    "/fr/:path*",
    "/tarifs",
    "/confidentialite",
    "/mentions-legales",
    "/desinscription",
    "/aujourdhui/:path*",
    "/depots/:path*",
    "/reglages/:path*",
    "/comment-ca-marche/:path*",
    "/admin/:path*",
    "/signalements/:path*",
  ],
};
