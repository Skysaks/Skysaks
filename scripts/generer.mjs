// Génère README.md et les bannières à partir de profil.json.
//   node scripts/generer.mjs           écrit les fichiers
//   node scripts/generer.mjs --check   échoue si les fichiers générés ne sont pas à jour
// Aucune dépendance : Node 20 ou plus.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { xml, joursEntre, numeroJour, jourFr } from './outils.mjs';
import { heros, formesConnues } from './heros.mjs';
import { arbre, casDuJour, chemin, CLIENTS, etat, euros, GESTES, lecon, libelle, meilleur, regles, scene } from './partie.mjs';
import { quai, horizon } from './voyage.mjs';
import { reseau } from './reseau.mjs';
import { ville } from './ville.mjs';
import { carteDessinee } from './carte.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = JSON.parse(readFileSync(join(ROOT, 'profil.json'), 'utf8'));
// Un dépôt archivé ou retiré du public (relevé par scripts/decouvrir.mjs) quitte la page ; sa fiche reste dans profil.json.
const fDepots = join(ROOT, 'donnees', 'depots.json');
const masques = new Set(existsSync(fDepots) ? JSON.parse(readFileSync(fDepots, 'utf8')).masques : []);
if (masques.size) {
  for (const id of masques) delete P.projets[id];
  P.sections = P.sections.map((s) => ({ ...s, projets: s.projets.filter((id) => !masques.has(id)) })).filter((s) => s.projets.length);
  P.banniere.scenes = P.banniere.scenes.filter((s) => !masques.has(s.projet));
  if (masques.has(P.a_la_une)) P.a_la_une = P.sections[0].projets[0];
}
const check = process.argv.includes('--check');
const RAW = `https://github.com/${P.identite.compte}`;

/* ---------- Validation : une erreur claire plutôt qu'un profil cassé ---------- */

const erreurs = [];
const ids = Object.keys(P.projets);
const places = P.sections.flatMap((s) => s.projets);
if (!places.includes(P.a_la_une)) erreurs.push('a_la_une : projet absent des sections');
for (const id of places) if (!P.projets[id]) erreurs.push(`projet inconnu dans les sections : ${id}`);
for (const id of ids) {
  const p = P.projets[id];
  for (const k of ['nom', 'depot', 'ligne', 'couleur']) if (!p[k]) erreurs.push(`${id} : champ « ${k} » manquant`);
  if (!/^#[0-9a-f]{6}$/i.test(p.couleur ?? '')) erreurs.push(`${id} : couleur attendue au format #RRGGBB`);
  if (!places.includes(id)) erreurs.push(`${id} : défini mais placé dans aucune section`);
}
if (new Set(places).size !== places.length) erreurs.push('un projet apparaît deux fois');
for (const id of ids) {
  const d = P.projets[id].ajoute_le;
  if (d !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(d)) erreurs.push(`${id} : ajoute_le attendu au format AAAA-MM-JJ`);
}
for (const s of P.banniere?.scenes ?? []) {
  if (!P.projets[s.projet]) erreurs.push(`banniere : projet inconnu ${s.projet}`);
  if (!formesConnues.includes(s.forme)) erreurs.push(`banniere : forme inconnue « ${s.forme} » (${formesConnues.join(', ')})`);
  if (!s.texte || s.texte.length > 28) erreurs.push(`banniere : texte de 1 à 28 caractères attendu pour ${s.projet}`);
}
if ((P.banniere?.scenes ?? []).length < 2) erreurs.push('banniere : deux scènes au moins');
for (const id of ids) if ((P.projets[id].ligne ?? '').length > 110) erreurs.push(`${id} : « ligne » trop longue (${P.projets[id].ligne.length} caractères, 110 au plus)`);
for (const id of ids) if ((P.projets[id].ligne_en ?? '').length > 110) erreurs.push(`${id} : « ligne_en » trop longue (110 caractères au plus)`);
for (const x of P.sections) {
  if (!/^#[0-9a-f]{6}$/i.test(x.couleur ?? '')) erreurs.push(`section « ${x.titre} » : couleur attendue au format #RRGGBB`);
  if (!x.projets?.length) erreurs.push(`section « ${x.titre} » : aucun projet`);
}
if (P.sections.every((x) => x.repliee)) erreurs.push('sections : une section au moins doit rester ouverte');
if (erreurs.length) {
  console.error(`profil.json invalide :\n  ${erreurs.join('\n  ')}`);
  process.exit(1);
}

/* ---------- Outils ---------- */

const initiales = (nom) => {
  const mots = nom.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
  if (mots.length > 1 && /^\d+$/.test(mots[1])) return (mots[0][0] + mots[1]).slice(0, 3).toUpperCase();
  if (mots.length > 1) return (mots[0][0] + mots[1][0]).toUpperCase();
  return mots[0].slice(0, 2).toUpperCase();
};

// Activité mesurée par scripts/activite.mjs. Toutes les dates relatives partent du jour du relevé,
// pas de l'horloge : deux générations à partir des mêmes données donnent les mêmes fichiers.
const fichierActivite = join(ROOT, 'donnees', 'activite.json');
const A = existsSync(fichierActivite) ? JSON.parse(readFileSync(fichierActivite, 'utf8')) : null;
const ilYa = (iso) => {
  const n = joursEntre(iso, A.genere_le);
  if (n <= 0) return 'aujourd’hui';
  if (n === 1) return 'hier';
  if (n < 14) return `il y a ${n} jours`;
  if (n < 60) return `il y a ${Math.round(n / 7)} semaines`;
  return `il y a ${Math.round(n / 30)} mois`;
};
const NOUVEAU_JOURS = 45;
const estNouveau = (p) => Boolean(A && p.ajoute_le && joursEntre(p.ajoute_le, A.genere_le) <= NOUVEAU_JOURS);

/* ---------- Ce qui change chaque jour ---------- */

const ordre = places.map((id) => ({ id, ...P.projets[id] }));
const sigle = (p) => p.sigle ?? initiales(p.nom);
// Une démonstration qui ne répond plus n'est pas proposée ; elle revient dès que le relevé la retrouve.
const demoDe = (id) => (P.projets[id].demo && A?.demos?.[id] !== false ? P.projets[id].demo : null);
const jouables = ordre.filter((p) => demoDe(p.id));
// Le projet mis en avant chaque jour vient des sections ouvertes.
const enVue = P.sections.filter((s) => !s.repliee).flatMap((s) => s.projets).map((id) => ordre.find((p) => p.id === id)).filter((p) => demoDe(p.id));
const jour = A?.genere_le ?? '2026-01-01';
// Un projet tout juste ajouté passe devant pendant trois jours.
const recents = enVue.filter((p) => p.ajoute_le && joursEntre(p.ajoute_le, jour) <= 2);
const choix = [recents, enVue, ordre].find((l) => l.length);
const affiche = choix[numeroJour(jour) % choix.length];
const cas = casDuJour(jour);
const chiffres = [`${ordre.length} projets`, `${jouables.length} démos jouables`, 'aucune installation'];

/* ---------- README ---------- */

const html = xml;
const lien = (id) => demoDe(id) ?? `${RAW}/${P.projets[id].depot}`;
const liens = (id, verbe = 'Essayer') => [demoDe(id) && `<a href="${demoDe(id)}"><b>${verbe}</b></a>`, demoDe(id) && P.projets[id].anglais && `<a href="${demoDe(id)}?lang=en">English</a>`, `<a href="${RAW}/${P.projets[id].depot}">Code</a>`].filter(Boolean).join(' · ');

/** Image fixe du projet. Sans image fournie, une carte est dessinée avec son nom, sa phrase et sa couleur. */
const cartes = {};
function fixe(id) {
  const ext = ['jpg', 'png'].find((e) => existsSync(join(ROOT, 'assets', 'cartes', `${id}.${e}`)));
  if (ext) return `assets/cartes/${id}.${ext}`;
  cartes[`assets/cartes/${id}.svg`] = carteDessinee(P.projets[id], sigle(P.projets[id]));
  return `assets/cartes/${id}.svg`;
}

/** Carte d'un projet : animée si assets/cartes/<id>.webp existe, fixe pour qui préfère moins de mouvement. */
function carte(id) {
  const p = P.projets[id], alt = `alt="${html(p.nom)}" width="100%"`;
  const anime = existsSync(join(ROOT, 'assets', 'cartes', `${id}.webp`));
  return `<a href="${lien(id)}">${anime
    ? `<picture><source media="(prefers-reduced-motion: reduce)" srcset="${fixe(id)}"><img src="assets/cartes/${id}.webp" ${alt}></picture>`
    : `<img src="${fixe(id)}" ${alt}>`}</a>`;
}
function cellule(id) {
  const p = P.projets[id];
  return `<td width="50%" valign="top">
${carte(id)}
<p><b>${html(p.nom)}</b>${estNouveau(p) ? ' <kbd>nouveau</kbd>' : ''}<br>${html(p.ligne)}</p>
<p>${liens(id)}<br><sub>${p.tech.map(html).join(' · ')}</sub></p>
</td>`;
}
/** Deux projets par rangée. Nombre impair : le premier occupe toute la largeur. */
function grille(liste) {
  const rangs = [], large = liste.length % 2;
  if (large) rangs.push(`<tr>\n${cellule(liste[0]).replace('<td width="50%"', '<td colspan="2"')}\n</tr>`);
  for (let i = large; i < liste.length; i += 2) rangs.push(`<tr>\n${liste.slice(i, i + 2).map(cellule).join('\n')}\n</tr>`);
  return `<table>\n${rangs.join('\n')}\n</table>`;
}

const methode = [];
for (let i = 0; i < P.methode.length; i += 2) {
  methode.push(`<tr>\n${P.methode.slice(i, i + 2).map((m) => `<td width="50%" valign="top"><b>${html(m.titre)}</b><br>${html(m.texte)}</td>`).join('\n')}\n</tr>`);
}

/** Image en quatre versions : ordinateur et téléphone, sombre et claire. */
const image = (base, alt) => `<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/${base}-mobile-sombre.svg">
  <source media="(max-width: 640px)" srcset="assets/${base}-mobile-claire.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/${base}-sombre.svg">
  <img alt="${html(alt)}" src="assets/${base}-claire.svg" width="100%">
</picture>`;

/** Image en deux versions, ordinateur et téléphone, au même thème. */
const duo = (base, alt) => `<picture><source media="(max-width: 640px)" srcset="assets/${base}-mobile.svg"><img alt="${html(alt)}" src="assets/${base}.svg" width="100%"></picture>`;

/** À la fin d'une partie : l'outil qui traite ce qui vient de se jouer, s'il figure sur le profil. */
const SUITES = {
  rupture: ['pareto', (n) => `Pour rouvrir sans perdre un euro, ${n} construit trois offres de même valeur pour toi.`],
  cede: ['mandat', (n) => `Un agent ne devrait jamais pouvoir céder ainsi : ${n} borne ce qu'il a le droit d'accorder.`],
  echange: ['debrief', (n) => `Après la réunion, ${n} retrouve ce qui a été cédé, et contre quoi.`],
};
const suitePartie = (e) => { const [p, phrase] = SUITES[e.statut === 'rupture' ? 'rupture' : e.e ? 'echange' : 'cede']; return P.projets[p] ? `<br>${phrase(`<a href="${lien(p)}">${html(P.projets[p].nom)}</a>`)}` : ''; };
/** Une manche : l'image, puis les trois gestes possibles, chacun dans son bloc à déplier. */
const manche = (coups) => {
  const e = etat(cas, coups), img = duo(`partie/${coups || 'depart'}`, coups ? `Après ${chemin(coups)}` : `${cas.objet} à ${euros(cas.prix)}. Le client dit : « ${cas.dit} »`);
  if (e.statut !== 'suite') return `${img}\n<p>${lecon(cas, e)}${suitePartie(e)}</p>`;
  return `${img}\n${GESTES.map((g) => `<details>\n<summary><b>${html(libelle(cas, coups, g))}</b></summary>\n<blockquote>\n${manche(coups + g)}\n</blockquote>\n</details>`).join('\n')}`;
};

const nomsDe = (liste) => liste.map((id) => P.projets[id].nom).join(', ');
const blocs = [];

blocs.push(`<!-- Fichier généré par scripts/generer.mjs à partir de profil.json : modifier profil.json, pas ce fichier. -->
${image('banniere', `${P.identite.nom} — ${P.identite.accroche}`)}

> **EN** — ${html(P.identite.accroche_en)}

<p>${P.identite.langues.map(html).join(' · ')}${P.identite.liens.map((l) => ` · <a href="${l.url}">${html(l.nom)}</a>`).join('')}</p>`);

/** Le profil en anglais, d'un bloc : une ligne par projet, pour qui ne lit pas le français. */
const enAnglais = (id) => { const p = P.projets[id], demo = demoDe(id); return `- **${html(p.nom)}** — ${html(p.ligne_en)} ${[demo && `[Try it](${demo}${p.anglais ? '?lang=en' : ''})${p.anglais ? ' in English' : ''}`, `[code](${RAW}/${p.depot}${p.anglais ? '/blob/main/README.en.md' : ''})`].filter(Boolean).join(' · ')}`; };
const traduits = P.sections.filter((s) => s.projets.some((id) => P.projets[id].ligne_en));
if (traduits.length) blocs.push(`<details>
<summary><b>In English: ${ordre.filter((p) => p.ligne_en).length} projects, one line each</b></summary>
<br>

${traduits.map((s) => `**${html(s.titre_en ?? s.titre)}**\n\n${s.projets.filter((id) => P.projets[id].ligne_en).map(enAnglais).join('\n')}`).join('\n\n')}

</details>`);

const partie = arbre(cas), accords = partie.filter((e) => e.statut === 'accord').length, best = meilleur(cas);
const adversaire = demoDe('mandat') ? ` Pour une vraie revanche, <a href="${demoDe('mandat')}entrainement.html">l'entraînement de ${html(P.projets.mandat.nom)}</a> propose un interlocuteur simulé, avec des priorités cachées.` : '';
blocs.push(`## Négocie avec moi

Un client te demande une remise. Tu as trois manches : déplie ta réponse, il réagit. **Aujourd'hui, un client ${html(CLIENTS[cas.client].nom.toLowerCase())}** : ${html(CLIENTS[cas.client].indice)}.

${manche('')}

<details>
<summary>Après ta partie : comment il décide, et le meilleur accord du jour</summary>
<br>

${html(regles(cas))}

Meilleur accord : ${chemin(best.coups)}, soit ${euros(best.total)} de marge. ${partie.length - 1} situations possibles, dont ${accords} accords, toutes calculées par <a href="scripts/partie.mjs">le script</a>.${adversaire}

</details>

<sub>Cas fictif, client fictif, calcul exact. Nouveau client demain.</sub>`);

blocs.push(`## Le réseau

${image('reseau', P.sections.map((s) => `${s.titre} : ${nomsDe(s.projets)}`).join('. '))}`);

/** Chiffres vérifiables d'une section, chacun relié au dépôt qui le démontre. */
const preuves = (s) => { const l = (s.preuves ?? []).filter((x) => P.projets[x.projet]); return l.length ? `\n\n**Ce qui est vérifié**\n\n${l.map((x) => `- **${html(x.chiffre)}** ${html(x.texte)} [${html(P.projets[x.projet].nom)}](${RAW}/${P.projets[x.projet].depot}#readme)`).join('\n')}` : ''; };
const rubrique = (s) => `## ${html(s.titre)}\n\n${s.sous_titre ? `${html(s.sous_titre)}\n\n` : ''}${image(`quai-${P.sections.indexOf(s) + 1}`, `Ligne ${P.sections.indexOf(s) + 1} : ${nomsDe(s.projets)}`)}\n\n`;
for (const s of P.sections.filter((x) => !x.repliee)) blocs.push(`${rubrique(s)}${grille(s.projets)}${preuves(s)}`);

for (const s of P.sections.filter((x) => x.repliee)) blocs.push(`${rubrique(s)}<details>
<summary><b>Voir les ${s.projets.length} projets</b> : ${html(nomsDe(s.projets))}</summary>
<br>

${grille(s.projets)}

</details>`);

blocs.push(`## À découvrir ce ${jourFr(jour)}

${carte(affiche.id)}

**${html(affiche.nom)}** — ${html(affiche.ligne)}
<br>${liens(affiche.id, 'Ouvrir la démo')} · <sub>un projet différent chaque jour</sub>`);

if (A?.jours) blocs.push(`## En ce moment

${image('activite', `${A.commits_30j} commits sur les 30 derniers jours, ${A.depots_actifs_30j} dépôts actifs. Dernières mises à jour : ${A.derniers.filter((d) => P.projets[d.id]).slice(0, 4).map((d) => `${P.projets[d.id].nom} (${ilYa(d.date)})`).join(', ')}.`)}

<sub>Relevé automatique quotidien de l'historique public des dépôts : commits humains uniquement, fusions et robots exclus.</sub>`);

blocs.push(`## Ce qui guide la suite

<table>
${methode.join('\n')}
</table>

${duo('horizon', 'La voie continue vers l’horizon. Prochaine station : à construire.')}

<sub>Chaque dépôt est public à titre de portfolio — © ${Number(jour.slice(0, 4)) > 2026 ? `2026-${jour.slice(0, 4)}` : '2026'} ${html(P.identite.nom)}, tous droits réservés. Cette page se régénère seule chaque matin depuis <a href="profil.json">profil.json</a>.</sub>
`);
const readme = blocs.join('\n\n');

/* ---------- Écriture ou vérification ---------- */

const quatre = (base, rendu) => Object.fromEntries([false, true].flatMap((mobile) => ['sombre', 'claire'].map((theme) => [`assets/${base}${mobile ? '-mobile' : ''}-${theme}.svg`, rendu(theme, mobile)])));
const teintes = [P.projets[P.a_la_une].couleur, '#35C98B'];   // ce qui coûte, ce qui rapporte
const sorties = {
  'README.md': readme,
  ...cartes,
  ...quatre('banniere', (theme, mobile) => heros({ theme, mobile, P, projets: ordre, chiffres, sigle })),
  ...quatre('reseau', (theme, mobile) => reseau({ theme, mobile, P, nouveau: estNouveau })),
  ...(A?.jours ? quatre('activite', (theme, mobile) => ville({ theme, mobile, P, A, ilYa })) : {}),
  ...Object.fromEntries(partie.flatMap((e) => [false, true].map((mobile) => [`assets/partie/${e.coups || 'depart'}${mobile ? '-mobile' : ''}.svg`, scene({ cas, s: e, mobile, couleurs: teintes })]))),
  ...Object.assign({}, ...P.sections.map((section, i) => quatre(`quai-${i + 1}`, (theme, mobile) => quai({ section, rang: i + 1, P, theme, mobile, nouveau: estNouveau })))),
  ...Object.fromEntries([false, true].map((mobile) => [`assets/horizon${mobile ? '-mobile' : ''}.svg`, horizon({ P, projets: ordre, mobile })])),
};
// Les suites possibles changent avec le client : les images d'un autre jour s'en vont.
const dPartie = join(ROOT, 'assets', 'partie');
const enTrop = existsSync(dPartie) ? readdirSync(dPartie).filter((x) => !(`assets/partie/${x}` in sorties)) : [];
if (!check) for (const x of enTrop) rmSync(join(dPartie, x));
else for (const x of enTrop) console.log(`✗ assets/partie/${x} (en trop)`);
mkdirSync(dPartie, { recursive: true });
let ecart = check && enTrop.length > 0;
for (const [rel, contenu] of Object.entries(sorties)) {
  const f = join(ROOT, rel);
  if (check) {
    const ok = existsSync(f) && readFileSync(f, 'utf8') === contenu;
    console.log(`${ok ? '✓' : '✗'} ${rel}`);
    if (!ok) ecart = true;
  } else {
    writeFileSync(f, contenu);
    console.log(`✓ ${rel}`);
  }
}
if (ecart) { console.error('Fichiers générés à jour ? Non : lancer node scripts/generer.mjs'); process.exit(1); }
