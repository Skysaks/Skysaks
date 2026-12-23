# Faire évoluer le profil

Le README affiché sur la page du compte est **généré** : on ne le modifie jamais à la main. Tout part de `profil.json` ; à chaque modification poussée sur `main`, et chaque jour à 4 h 17 UTC, le workflow *Profil* relève l'activité des dépôts, valide le fichier, régénère `README.md` et les images, puis valide le résultat.

| Fichier généré | Rôle |
|---|---|
| `assets/banniere-*.svg` | un nuage de points prend tour à tour la forme de ce que tu construis (`scripts/heros.mjs`) |
| `assets/penalty/*.svg` | le penalty du jour : la scène, et le résultat de chaque côté (`scripts/penalty.mjs`) |
| `assets/composition-*.svg` | « Le onze de départ » : les projets sur un terrain, une action animée jusqu'au but |
| `assets/matchs-*.svg` | les prochains matchs les plus indécis selon Lambda 90 (`scripts/direct.mjs`) |
| `assets/activite-*.svg` | l'activité en ville : une tour par jour, à la couleur du projet le plus travaillé (`scripts/direct.mjs`) |
| `README.md` | assemble le tout |

Chaque image existe en quatre versions : ordinateur ou téléphone (`-mobile`), sombre ou claire. Le penalty n'en a qu'une.

Données d'entrée : `profil.json` (écrit à la main) et `donnees/activite.json` (écrit par `scripts/activite.mjs`, qui lit l'historique public des dépôts : dates et totaux seulement, aucun nom ni e-mail ; fusions et robots exclus).

## Ce qui change tout seul chaque matin

- **À l'affiche** : un projet différent chaque jour, parmi ceux dont la démonstration répond.
- **Penalty du jour** : le gardien choisit un nouveau côté, tiré de la date (même résultat pour tous les visiteurs).
- **Matchs** : le plus indécis par championnat, lu dans le dépôt de Lambda 90. Sans données récentes, la section disparaît.
- **Démonstrations** : une démo qui renvoie une erreur 404 perd son lien « Essayer » et le retrouve dès qu'elle répond.

## La bannière

`banniere.scenes` : `[{ "projet": "vantage", "forme": "stade", "texte": "des stades en 3D" }]`. Formes disponibles : ballon, stade, globe, puce, pique, bouclier, bulle, cloche. Texte de 28 caractères au plus.

## Ajouter un projet

1. Image de partage du projet en `assets/cartes/<id>.jpg` (1280 × 640), et si possible sa version animée `assets/cartes/<id>.webp` (880 × 440, moins de 1 Mo, première image nette) : elle s'affiche à la place, sauf pour les visiteurs qui préfèrent moins de mouvement. Dans les dépôts outillés, `npm run captures` la produit dans `docs/captures/carte-sociale.png` ; la convertir en JPEG qualité 85 environ.
2. Dans `profil.json`, ajouter l'entrée sous `projets` :

   ```json
   "mon-projet": {
     "nom": "Mon Projet", "depot": "MON-PROJET", "demo": "https://skysaks.github.io/MON-PROJET/",
     "couleur": "#4C8DFF", "sigle": "MP",
     "ligne": "Une phrase qui dit ce que fait le projet et pour qui.",
     "tech": ["JavaScript", "Playwright"]
   }
   ```

   `demo` peut valoir `null` (le lien « Essayer » disparaît) ; `sigle` est facultatif (sinon les initiales) ; `ajoute_le` (`AAAA-MM-JJ`, facultatif) affiche l'étiquette *nouveau* pendant 45 jours. `ligne` : 110 caractères au plus.
3. Placer l'identifiant dans une section (`sections[].projets`).
4. Pousser. La bannière se met à jour seule : une pastille par projet, compteurs de projets et de démos.

## Changer l'ordre, la mise en avant, les sections

Modifier `a_la_une`, l'ordre des listes `sections[].projets` ou les sections elles-mêmes (`titre`, `sous_titre`). Un projet listé deux fois, absent de toute section ou sans image fait échouer la génération avec un message précis : le profil publié ne casse jamais.

## Le onze de départ

`composition` : `formation` (ex. `4-3-3`, `4-2-3-1`, `3-5-2` ; dix joueurs de champ), `titulaires` (onze identifiants : le gardien d'abord, puis chaque ligne de la défense à l'attaque, de haut en bas), `remplacants` (sept au plus), `action` (titulaires qui se passent le ballon, dans l'ordre ; le dernier marque). Le projet `a_la_une` porte le brassard. Un projet absent de la composition ne bloque pas la génération : un avertissement le signale, pour penser à lui trouver un poste.

## Ajouter un lien (X, site, e-mail professionnel)

`identite.liens` : `[{ "nom": "X", "url": "https://x.com/…" }]`. Les liens s'affichent sous l'accroche.

## Vérifier en local

```bash
node scripts/activite.mjs         # relève l'activité (réseau requis)
node scripts/generer.mjs          # écrit README.md et les images
node scripts/generer.mjs --check  # échoue si les fichiers générés ne sont pas à jour
```
