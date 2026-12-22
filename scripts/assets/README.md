# Banque d'assets

Génère les captures et enregistrements de Kairn pour les contenus sociaux :
d'abord un compte de démonstration alimenté par le vrai pipeline, puis des
captures fixes aux deux viewports et des vidéos verticales.

## Règle d'honnêteté

Une capture ne montre que des états que le produit **produit réellement**. Les
concepts et les questions sortent du vrai pipeline, jamais écrits à la main.
L'historique de révisions est simulé, mais **sur le seul compte de démo** et
rejoué par ts-fsrs : chaque état d'Atom est dérivé par la vraie fonction du
domaine. On ne fabrique ni compteur, ni série, ni question.

## Chaîne, dans l'ordre

```bash
# 1. Extraire les vrais concepts/questions des sujets → figé versionné (LA dépense).
#    Sans --emettre : le plan et le coût estimé. La dépense s'arrête à ASSETS_PLAFOND_USD (3 $).
BANC_DAILY_CALL_CAP=80 MOCK_AI=false AI_ENABLED=true npm run assets:figer -- --emettre

# 2. Lancer le serveur dev avec la vitrine, puis capturer (aucune dépense).
ASSETS_PREVIEW=1 npm run dev            # un terminal
npm run assets:captures                 # un autre

# 3. Les vidéos, avec le même serveur (aucune dépense).
npm run assets:videos                   # ou : -- --sujets langues-fr
```

`assets:figer` ne réextrait que les sujets absents du figé ou dont le texte a
changé ; `-- --refaire` les reprend tous. `assets:seed` sème le compte de démo
depuis le figé (`-- --sujets langues-fr` pour un seul dépôt) ; les captures le
lancent elles-mêmes.

## Les sujets : un dépôt par cible et par langue

Les comptes sociaux parlent à quatre cibles (`langues`, `lecteurs`,
`enregistreurs`, `etudiants`), en français et en anglais. Chaque cible a son
dépôt dans `sujets/<cible>.<fr|en>.txt` : une liste d'expressions, des notes de
lecture d'un livre, un post enregistré, un extrait de cours. Les textes français
sont écrits en français, pas traduits.

`assets:captures` ressème le compte de démo avec **un seul** dépôt, le passe dans
la langue du sujet, puis tire la série mobile : le dépôt collé, ses concepts,
chaque format de question posé puis répondu (juste et faux pour les formats
fermés, révélé pour les ouverts), la session, le tableau du jour et la
progression. Tout ce qu'on lit sur une série vient du même texte.

Un écran coupé par la barre basse n'entre pas dans la banque. Pour chaque format,
le script essaie les questions du dépôt, de la plus courte à la plus longue, et
garde la première qui tient une fois répondue ; si aucune ne tient, il le dit et
saute l'écran. Pour la session, il retire du compte de démo les questions trop
longues jusqu'à en servir une qui tient.

`question-cadree` est à part : deux ou trois vrais ou faux choisis à la main dans
le figé pour chaque sujet (`questionsCadrees` dans `sujets.ts`), chacun réduit à
l'énoncé et à ses deux réponses. Ils remplissent le téléphone de la slide produit,
où les textes d'un écran entier seraient trop petits pour un fil, et tournent d'un
jour à l'autre. Ils sortent en `question-cadree-1`, `-2`, `-3` ; la première sort
aussi en `question-cadree`, le nom que le studio lisait avant la liste.

La landing est tirée au téléphone et au bureau, dans les deux langues, section par
section, une fois les scènes jouées :

| Écran                                                                      | Appareil | Ce qu'on y voit                    |
| -------------------------------------------------------------------------- | -------- | ---------------------------------- |
| `landing`                                                                  | les deux | L'ouverture                        |
| `landing-essai`                                                            | les deux | Le champ de dépôt sans compte      |
| `landing-exemple`                                                          | mobile   | La carte d'exemple, sous le champ  |
| `landing-gestes`                                                           | bureau   | Les trois scènes du sentier        |
| `landing-geste-deposer`, `landing-geste-decouper`, `landing-geste-revenir` | mobile   | Une scène par écran                |
| `landing-fin`                                                              | les deux | Les négations, barrées, et le pied |

Options :

```bash
npm run assets:captures -- --sujets langues-fr,etudiants-en --ecrans depot,question-qcm-faux --sans-landing
```

## Les vidéos

`assets:videos` filme le parcours clé de chaque sujet, en moins de vingt secondes et à
30 images par seconde : le texte collé puis déposé, les concepts qui en sortent, un vrai
ou faux raté et sa correction, un texte à trou réussi. Pas de curseur : un appui se lit à
l'enfoncement du bouton. L'attente du découpage est coupée, et le dépôt filmé ne part pas
au serveur : les concepts et les questions sont ceux du figé, tirés du même texte.

Chaque parcours donne deux fichiers, montés depuis les mêmes images :

- `<cible>-<langue>-parcours-mobile.mp4`, la référence : l'écran d'un iPhone 16
  (393 × 852 à l'échelle 3), en 1178 × 2556. Le H.264 refuse une largeur impaire, la
  1179ᵉ colonne est retirée ;
- `<cible>-<langue>-parcours-vertical-mobile.mp4`, à publier : 1080 × 1920, l'écran
  entier réduit et centré sur la roche de l'application (`decor-vertical.ts`).

Le temps de la page est piloté (`temps-pilote.ts`) : minuteurs, animations et
défilements avancent d'une image à la fois, entre deux photos. La vidéo est fluide
quelle que soit la vitesse de la machine ou de la base.

## Sortie

Les fichiers sont écrits **hors du dépôt**, dans
`../studio-contenu/donnees/assets/kairn/` (réglable par `ASSETS_OUT_DIR`), à plat :
`<cible>-<langue>-<ecran>-<appareil>.png`, par exemple
`langues-fr-question-qcm-faux-mobile.png` (`commun` pour la landing). Captures mobiles :
390 × 844 à l'échelle 3 (1170 × 2532) ; bureau : 1440 × 900 à l'échelle 2. Une
capture attend l'interface au repos : polices chargées, animations finies, sans
curseur de saisie ni pastille de l'outillage de Next. Un `manifest.json` à la
racine décrit chaque fichier (cible, langue, écran, appareil, dimensions, format
de question, dépôt source, date) : c'est lui que le studio interroge.

Le figé, lui, est versionné ici (`fige/demo.json`) : il rend le compte de démo
reproductible sans repayer.

## La vitrine

Pour capturer chaque format de question dans un état choisi, `/apercu/question`
monte une vraie question dans la scène de la session et la coquille de
l'application ; `/apercu/cairn` dessine un cairn à la hauteur choisie. Elles sont
inertes hors développement : `notFound()` si `NODE_ENV=production` ou sans
`ASSETS_PREVIEW=1`. `next.config.ts` éteint aussi l'indicateur de dev de Next
sous ce même drapeau.

## Fichiers

| Fichier                                                                                                                               | Rôle                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `config.ts`                                                                                                                           | Racine de sortie, viewports, chemins.                                                    |
| `manifeste.ts`                                                                                                                        | Schéma et écriture du manifeste.                                                         |
| `session.ts`                                                                                                                          | Cookie de session (better-auth `testUtils`) pour Playwright.                             |
| `sujets.ts` / `sujets/`                                                                                                               | Les textes déposés, un par cible et par langue.                                          |
| `fige.ts` / `figer-les-sujets.ts`                                                                                                     | Figé d'assets sans perte, et son extraction réelle.                                      |
| `fige-vers-seed.ts` / `stats-de-demo.ts` / `seed-demo.ts`                                                                             | Compte de démo depuis le figé + historique simulé.                                       |
| `navigateur.ts` / `cibles-de-capture.ts` / `scenarios.ts` / `captures.ts` / `capturer.ts`                                             | Captures fixes.                                                                          |
| `temps-pilote.ts` / `session-de-video.ts` / `parcours.ts` / `decor-vertical.ts` / `montage.ts` / `enregistreur.ts` / `enregistrer.ts` | Vidéos : le temps image par image, les questions, les plans, le fond, le montage ffmpeg. |

## Prérequis

`ffmpeg` sur le `PATH` (montage vidéo), et le navigateur Playwright
(`npx playwright install chromium`) — ou, à défaut, `ASSETS_NAVIGATEUR=chrome`
pour piloter le Chrome installé. Le serveur dev et le seed doivent viser la
même base.

Sous Windows, si `next dev` refuse de charger SWC (`ERR_SWC_NATIVE_CACHE` : le
cache par défaut sous `AppData\Local` a des droits qu'il juge trop larges),
pointer `SWC_NATIVE_BINDING_CACHE` vers un dossier hors de `AppData\Local`, par
exemple `node_modules/.cache/swc-native`.
