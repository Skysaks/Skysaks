# Faire évoluer le profil

Le README affiché sur la page du compte est **généré** : on ne le modifie jamais à la main. Tout part de `profil.json` ; à chaque modification poussée sur `main`, le workflow *Profil* valide le fichier, régénère `README.md` et les deux bannières, puis valide le résultat.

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

   `demo` peut valoir `null` (le lien « Essayer » disparaît) ; `sigle` est facultatif (sinon les initiales).
3. Placer l'identifiant dans une section (`sections[].projets`) ou en `a_la_une`.
4. Pousser. La bannière se met à jour seule : une tuile par projet, compteurs de projets et de démos.

## Changer l'ordre, la mise en avant, les sections

Modifier `a_la_une`, l'ordre des listes `sections[].projets` ou les sections elles-mêmes (`titre`, `sous_titre`). Un projet listé deux fois, absent de toute section ou sans image fait échouer la génération avec un message précis : le profil publié ne casse jamais.

## Ajouter un lien (X, site, e-mail professionnel)

`identite.liens` : `[{ "nom": "X", "url": "https://x.com/…" }]`. Les liens s'affichent sous l'accroche.

## Vérifier en local

```bash
node scripts/generer.mjs          # écrit README.md et les bannières
node scripts/generer.mjs --check  # échoue si les fichiers générés ne sont pas à jour
```
