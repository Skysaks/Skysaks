# Faire évoluer le profil

Le README affiché sur la page du compte est **généré** : on ne le modifie jamais à la main. Tout part de `profil.json` ; à chaque modification poussée sur `main`, et chaque jour à 4 h 17 UTC, le workflow *Profil* relève l'activité des dépôts, valide le fichier, régénère `README.md` et les images, puis valide le résultat.

| Fichier généré | Rôle |
|---|---|
| `assets/banniere-{sombre,claire}.svg` | bannière animée : nom, accroche, une tuile par projet, compteurs |
| `assets/composition-{sombre,claire}.svg` | « Le onze de départ » : les projets placés sur un terrain, une action de jeu animée jusqu'au but |
| `assets/activite-{sombre,claire}.svg` | commits humains sur 30 jours, histogramme sur 12 semaines, dernières mises à jour, données vivantes |
| `README.md` | assemble le tout ; chaque image a sa version claire et sombre |

Données d'entrée : `profil.json` (écrit à la main) et `donnees/activite.json` (écrit par `scripts/activite.mjs`, qui lit l'historique public des dépôts listés : dates et totaux seulement, aucun nom ni e-mail ; fusions et robots exclus).

## Ajouter un projet

1. Image de partage du projet en `assets/cartes/<id>.jpg` (1280 × 640). Dans les dépôts outillés, `npm run captures` la produit dans `docs/captures/carte-sociale.png` ; la convertir en JPEG qualité 85 environ.
2. Dans `profil.json`, ajouter l'entrée sous `projets` :

   ```json
   "mon-projet": {
     "nom": "Mon Projet", "depot": "MON-PROJET", "demo": "https://skysaks.github.io/MON-PROJET/",
     "couleur": "#4C8DFF", "sigle": "MP",
     "ligne": "Une phrase qui dit ce que fait le projet et pour qui.",
     "tech": ["JavaScript", "Playwright"]
   }
   ```

   `demo` peut valoir `null` (le lien « Essayer » disparaît) ; `sigle` est facultatif (sinon les initiales) ; `ajoute_le` (`AAAA-MM-JJ`, facultatif) affiche l'étiquette *nouveau* et une annonce sous l'accroche pendant 45 jours.
3. Placer l'identifiant dans une section (`sections[].projets`) ou en `a_la_une`.
4. Pousser. La bannière se met à jour seule : une tuile par projet, compteurs de projets et de démos.

## Changer l'ordre, la mise en avant, les sections

Modifier `a_la_une`, l'ordre des listes `sections[].projets` ou les sections elles-mêmes (`titre`, `sous_titre`). Un projet listé deux fois, absent de toute section ou sans image fait échouer la génération avec un message précis : le profil publié ne casse jamais.

## Le onze de départ

`composition` : `formation` (ex. `4-3-3`, `4-2-3-1`, `3-5-2` ; dix joueurs de champ), `titulaires` (onze identifiants : le gardien d'abord, puis chaque ligne de la défense à l'attaque, de haut en bas), `remplacants` (sept au plus), `action` (titulaires qui se passent le ballon, dans l'ordre ; le dernier marque). Le projet `a_la_une` porte le brassard. Un projet absent de la composition ne bloque pas la génération : un avertissement le signale, pour penser à lui trouver un poste.

## En mouvement (GIF)

`en_mouvement` : `[{ "projet": "vantage", "fichier": "vantage.gif", "legende": "…" }]`, fichiers dans `assets/mouvement/`. Pour rester léger : 512 à 560 px de large, 8 images/s, 64 à 96 couleurs, 4 Mo au plus par fichier. Exemple à partir d'un enregistrement d'écran :

```bash
ffmpeg -i capture.webm -filter_complex "fps=8,scale=560:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none" assets/mouvement/projet.gif
```

## Ajouter un lien (X, site, e-mail professionnel)

`identite.liens` : `[{ "nom": "X", "url": "https://x.com/…" }]`. Les liens s'affichent sous l'accroche.

## Vérifier en local

```bash
node scripts/activite.mjs         # relève l'activité (réseau requis)
node scripts/generer.mjs          # écrit README.md et les images
node scripts/generer.mjs --check  # échoue si les fichiers générés ne sont pas à jour
```
