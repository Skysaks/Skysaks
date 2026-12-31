# Faire évoluer le profil

Le README affiché sur la page du compte est **généré** : on ne le modifie jamais à la main. Tout part de `profil.json` ; à chaque modification poussée sur `main`, et chaque jour, le workflow *Profil* relève l'activité des dépôts, valide le fichier, régénère `README.md` et les images, puis valide le résultat.

| Fichier généré | Rôle |
|---|---|
| `assets/banniere-*.svg` | un nuage de points prend tour à tour la forme de ce que tu construis (`scripts/heros.mjs`) |
| `assets/partie/*.svg` | la négociation jouable : une image par situation possible, nommée par les gestes joués, `c`éder, `t`enir, `e`changer (`scripts/partie.mjs`) |
| `assets/quai-N-*.svg` | le quai de chaque section : ses arrêts et la rame qui les dessert (`scripts/voyage.mjs`) |
| `assets/horizon*.svg` | la dernière image : la voie vers l'horizon, les projets qui défilent (`scripts/voyage.mjs`) |
| `assets/reseau-*.svg` | le réseau : une ligne par section, une station par projet (`scripts/reseau.mjs`) |
| `assets/activite-*.svg` | l'activité en ville : une tour par jour, à la couleur du projet le plus travaillé (`scripts/ville.mjs`) |
| `README.md` | assemble le tout |

Chaque image existe en quatre versions : ordinateur ou téléphone (`-mobile`), sombre ou claire. La négociation et l'horizon n'ont que les deux tailles, sur fond sombre.

Données d'entrée : `profil.json` (écrit à la main) et `donnees/activite.json` (écrit par `scripts/activite.mjs`, qui lit l'historique public des dépôts : dates et totaux seulement, aucun nom ni e-mail ; fusions et robots exclus).

## Ce qui change tout seul chaque matin

- **Négocie avec moi** : un des neuf cas, choisi par la date (le même pour tous les visiteurs).
- **À découvrir** : un projet différent chaque jour, pris dans les sections ouvertes, si sa démonstration répond.
- **Démonstrations** : une démo qui renvoie une erreur 404 perd son lien « Essayer » et le retrouve dès qu'elle répond.

## La bannière

`banniere.scenes` : `[{ "projet": "mandat", "forme": "noeuds", "texte": "des agents IA sous mandat" }]`. Formes disponibles : noeuds, balance, radar, essor, ballon, stade, globe, puce, pique, bouclier, bulle, cloche. Texte de 28 caractères au plus.

## Un nouveau dépôt s'ajoute tout seul

Chaque heure, `scripts/decouvrir.mjs` lit la liste des dépôts publics du compte. Un dépôt inconnu qui contient au moins un commit est ajouté à `profil.json`, puis la page entière suit : bannière, réseau, section, compteurs, projet mis en avant pendant trois jours. GitHub peut retarder les passages planifiés ; pour ne pas attendre, *Actions → Profil → Run workflow*.

| Champ | Source, dans l'ordre |
|---|---|
| Nom | `build.config.json` (`name`), titre du README, nom du dépôt |
| Phrase | description GitHub (*About*), `card.tagline`, première phrase du README |
| Section | mots-clés `sections[].mots` ; sinon la section `par_defaut` |
| Couleur | `card.accent`, sinon une couleur libre |
| Image | `docs/captures/carte-sociale.png` (1280 × 640) ; sinon une carte dessinée |
| Image animée | `docs/captures/carte-animee.webp` (880 × 440, moins de 1,5 Mo), facultative |
| Lien « Essayer » | GitHub Pages, dès que la page répond |

**Corriger.** Une fiche ajoutée ainsi porte `"auto": true` et reste synchronisée avec le dépôt une fois par jour. Pour la réécrire à la main, modifier `profil.json` et retirer `auto` : elle ne sera plus touchée. Pour changer seulement de section, déplacer l'identifiant.

**Imposer depuis le dépôt.** Un fichier `.github/profil.json` dans le projet fixe les champs voulus : `{ "nom", "ligne", "section", "couleur", "sigle", "tech" }`.

**Ne pas afficher un dépôt public.** `{ "profil": false }` dans ce même fichier, ou son nom dans `decouverte.ignorer` (`profil.json`).

**Dépôt renommé, archivé ou repassé en privé.** Le lien suit le nouveau nom ; un dépôt archivé ou privé quitte la page, sa fiche est conservée et revient avec lui. Si la liste est incomplète ou l'API en panne, rien ne change.

## Ajouter un projet à la main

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
   Deux champs facultatifs : `ligne_en`, la même phrase en anglais (110 caractères au plus), place le projet dans le bloc « In English » ; `"anglais": true` ajoute un lien *English* vers la démonstration avec `?lang=en`, pour un outil qui existe dans les deux langues.
3. Placer l'identifiant dans une section (`sections[].projets`).
4. Pousser. La bannière se met à jour seule : une pastille par projet, compteurs de projets et de démos.

## Changer l'ordre, la mise en avant, les sections

Modifier `a_la_une`, l'ordre des listes `sections[].projets` ou les sections elles-mêmes (`titre`, `sous_titre`, `couleur`). `"repliee": true` range une section dans un bloc à déplier, en bas de page ; c'est le cas de *Sport*. Dans une section au nombre impair de projets, le premier occupe toute la largeur. Un projet listé deux fois, absent de toute section ou sans image fait échouer la génération avec un message précis : le profil publié ne casse jamais.

## La négociation jouable

Une partie en trois manches, sans script dans la page : chaque réponse est un bloc à déplier qui contient la suite. `scripts/partie.mjs` calcule toutes les situations, leurs images, la note et le meilleur accord.

Les cas sont dans `CAS` : `objet`, `prix`, `cout`, `remise` demandée (en %), `dit` (la phrase du client, 45 caractères environ), `client` et `contre`, ce que l'échange apporte :

- `{ type: 'duree' }` : deux ans d'engagement, la marge compte double ;
- `{ type: 'volume' }` : une commande doublée, la marge compte double ;
- `{ type: 'perimetre', retrait: 1500, quoi: 'le rapport imprimé' }` : une partie retirée, dont le coût est `retrait`.

Trois caractères de client, dans `CLIENTS` : `methodique`, `presse`, `vif`. La phrase `dit` doit laisser deviner lequel. La règle du client est affichée à la fin de la page, dans « Après ta partie ».

## Les chiffres vérifiables

`preuves`, dans une section de `profil.json` : `projet`, `chiffre`, `texte`. N'y mettre que ce que le dépôt cité démontre, avec sa réserve.

## Le réseau

Il se dessine seul à partir des sections : une ligne par section, dans sa `couleur`, une station par projet, dans l'ordre. Une station pleine signale un projet *nouveau*.

## Ajouter un lien (X, site, e-mail professionnel)

`identite.liens` : `[{ "nom": "X", "url": "https://x.com/…" }]`. Les liens s'affichent sous l'accroche.

## Vérifier en local

```bash
node scripts/decouvrir.mjs        # cherche les nouveaux dépôts (réseau requis)
node scripts/activite.mjs         # relève l'activité (réseau requis)
node scripts/generer.mjs          # écrit README.md et les images
node scripts/generer.mjs --check  # échoue si les fichiers générés ne sont pas à jour
```
