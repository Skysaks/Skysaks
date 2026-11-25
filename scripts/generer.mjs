// Génère README.md et les bannières à partir de profil.json.
//   node scripts/generer.mjs           écrit les fichiers
//   node scripts/generer.mjs --check   échoue si les fichiers générés ne sont pas à jour
// Aucune dépendance : Node 20 ou plus.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = JSON.parse(readFileSync(join(ROOT, 'profil.json'), 'utf8'));
const check = process.argv.includes('--check');
const RAW = `https://github.com/${P.identite.compte}`;

/* ---------- Validation : une erreur claire plutôt qu'un profil cassé ---------- */

const erreurs = [];
const ids = Object.keys(P.projets);
const places = [P.a_la_une, ...P.sections.flatMap((s) => s.projets)];
for (const id of places) if (!P.projets[id]) erreurs.push(`projet inconnu dans les sections : ${id}`);
for (const id of ids) {
  const p = P.projets[id];
  for (const k of ['nom', 'depot', 'ligne', 'couleur']) if (!p[k]) erreurs.push(`${id} : champ « ${k} » manquant`);
  if (!/^#[0-9a-f]{6}$/i.test(p.couleur ?? '')) erreurs.push(`${id} : couleur attendue au format #RRGGBB`);
  if (!existsSync(join(ROOT, 'assets', 'cartes', `${id}.jpg`))) erreurs.push(`${id} : image assets/cartes/${id}.jpg absente`);
  if (!places.includes(id)) erreurs.push(`${id} : défini mais placé dans aucune section`);
}
if (new Set(places).size !== places.length) erreurs.push('un projet apparaît deux fois');
if (erreurs.length) {
  console.error(`profil.json invalide :\n  ${erreurs.join('\n  ')}`);
  process.exit(1);
}

/* ---------- Outils ---------- */

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const html = xml;
const initiales = (nom) => {
  const mots = nom.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
  if (mots.length > 1 && /^\d+$/.test(mots[1])) return (mots[0][0] + mots[1]).slice(0, 3).toUpperCase();
  if (mots.length > 1) return (mots[0][0] + mots[1][0]).toUpperCase();
  return mots[0].slice(0, 2).toUpperCase();
};
function couper(texte, max) {
  const lignes = [''];
  for (const mot of texte.split(' ')) {
    const l = lignes[lignes.length - 1];
    if ((l + ' ' + mot).trim().length > max) lignes.push(mot);
    else lignes[lignes.length - 1] = (l + ' ' + mot).trim();
  }
  return lignes;
}

/* ---------- Bannière (sombre et claire) ---------- */

const ordre = places.map((id) => ({ id, ...P.projets[id] }));
const nbDemos = ordre.filter((p) => p.demo).length;

function banniere(theme) {
  const sombre = theme === 'sombre';
  const fond = sombre ? '#0A0C10' : '#F6F6F3';
  const encre = sombre ? '#F3F5F7' : '#0B0D10';
  const doux = sombre ? '#9AA3AE' : '#5B6470';
  const trait = sombre ? 'rgba(255,255,255,.06)' : 'rgba(10,12,16,.06)';
  const W = 1280, H = 420;

  // Mosaïque : une tuile par projet, couleur du projet, apparition décalée.
  const cols = Math.ceil(Math.sqrt(ordre.length * 1.6));
  const taille = 64, pas = 76;
  const x0 = W - 64 - cols * pas + (pas - taille);
  const rows = Math.ceil(ordre.length / cols);
  const y0 = (H - (rows * pas - (pas - taille))) / 2;
  const tuiles = ordre.map((p, i) => {
    const x = x0 + (i % cols) * pas, y = y0 + Math.floor(i / cols) * pas;
    const d = (0.08 * i).toFixed(2);
    const une = p.id === P.a_la_une;
    return `<g class="t" style="animation-delay:${d}s">
      <rect x="${x}" y="${y}" width="${taille}" height="${taille}" rx="16" fill="${p.couleur}" fill-opacity="${sombre ? (une ? 0.42 : 0.16) : (une ? 0.32 : 0.12)}" stroke="${p.couleur}" stroke-opacity="${une ? 0.95 : 0.45}"/>
      <text x="${x + taille / 2}" y="${y + taille / 2 + 7}" text-anchor="middle" class="ini" fill="${sombre ? '#FFFFFF' : p.couleur}">${xml(p.sigle ?? initiales(p.nom))}</text>
    </g>`;
  }).join('\n');

  const lignes = couper(P.identite.accroche, 52);
  const accroche = lignes.map((l, i) => `<text x="72" y="${232 + i * 34}" class="acc">${xml(l)}</text>`).join('\n');
  const yStats = 232 + lignes.length * 34 + 30;
  const stats = `${ordre.length} projets publics · ${nbDemos} démos jouables · 0 requête réseau`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(P.identite.nom)} — ${xml(P.identite.accroche)}">
<style>
  text{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Inter,Helvetica,Arial,sans-serif}
  .k{font-size:15px;font-weight:700;letter-spacing:.22em;fill:${doux}}
  .nom{font-size:76px;font-weight:800;letter-spacing:-2.5px;fill:${encre}}
  .acc{font-size:25px;font-weight:500;fill:${encre};fill-opacity:.86}
  .st{font-size:16px;font-weight:600;letter-spacing:.02em;fill:${doux}}
  .ini{font-size:19px;font-weight:800;letter-spacing:.02em}
  .t{opacity:0;animation:in .7s cubic-bezier(.2,.8,.2,1) forwards;transform-box:fill-box;transform-origin:center}
  .g1{animation:d1 14s ease-in-out infinite alternate}
  .g2{animation:d2 18s ease-in-out infinite alternate}
  @keyframes in{from{opacity:0;transform:translateY(10px) scale(.92)}to{opacity:1;transform:none}}
  @keyframes d1{to{transform:translate(-120px,40px)}}
  @keyframes d2{to{transform:translate(140px,-30px)}}
  @media (prefers-reduced-motion:reduce){.t{animation:none;opacity:1}.g1,.g2{animation:none}}
</style>
<defs>
  <radialGradient id="a" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${P.projets[P.a_la_une].couleur}" stop-opacity="${sombre ? 0.30 : 0.20}"/><stop offset="1" stop-color="${fond}" stop-opacity="0"/></radialGradient>
  <radialGradient id="b" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#4C8DFF" stop-opacity="${sombre ? 0.22 : 0.14}"/><stop offset="1" stop-color="${fond}" stop-opacity="0"/></radialGradient>
  <pattern id="grille" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${trait}"/></pattern>
  <clipPath id="c"><rect width="${W}" height="${H}" rx="24"/></clipPath>
</defs>
<g clip-path="url(#c)">
  <rect width="${W}" height="${H}" fill="${fond}"/>
  <rect width="${W}" height="${H}" fill="url(#grille)"/>
  <ellipse class="g1" cx="1020" cy="120" rx="420" ry="300" fill="url(#a)"/>
  <ellipse class="g2" cx="420" cy="380" rx="460" ry="260" fill="url(#b)"/>
  <text x="72" y="98" class="k">${xml(P.identite.compte.toUpperCase())} · PORTFOLIO</text>
  <text x="72" y="182" class="nom">${xml(P.identite.nom)}</text>
  ${accroche}
  <text x="72" y="${yStats}" class="st">${xml(stats)}</text>
  ${tuiles}
</g>
</svg>
`;
}

/* ---------- README ---------- */

const lien = (p) => p.demo ?? `${RAW}/${p.depot}`;
function cellule(id) {
  const p = P.projets[id];
  const liens = [p.demo && `<a href="${p.demo}"><b>Essayer</b></a>`, `<a href="${RAW}/${p.depot}">Code</a>`].filter(Boolean).join(' · ');
  return `<td width="50%" valign="top">
<a href="${lien(p)}"><img src="assets/cartes/${id}.jpg" alt="${html(p.nom)}" width="100%"></a>
<p><b>${html(p.nom)}</b> — ${html(p.ligne)}</p>
<p><sub>${p.tech.map(html).join(' · ')}</sub><br>${liens}</p>
</td>`;
}
function grille(liste) {
  const rangs = [];
  for (let i = 0; i < liste.length; i += 2) {
    const a = liste.slice(i, i + 2);
    // Nombre impair : le dernier projet occupe toute la largeur plutôt que de laisser une case vide.
    rangs.push(a.length === 1
      ? `<tr>\n${cellule(a[0]).replace('<td width="50%"', '<td colspan="2"')}\n</tr>`
      : `<tr>\n${a.map(cellule).join('\n')}\n</tr>`);
  }
  return `<table>\n${rangs.join('\n')}\n</table>`;
}

const une = P.projets[P.a_la_une];
const methode = [];
for (let i = 0; i < P.methode.length; i += 2) {
  methode.push(`<tr>\n${P.methode.slice(i, i + 2).map((m) => `<td width="50%" valign="top"><b>${html(m.titre)}</b><br>${html(m.texte)}</td>`).join('\n')}\n</tr>`);
}

const readme = `<!-- Fichier généré par scripts/generer.mjs à partir de profil.json : modifier profil.json, pas ce fichier. -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banniere-sombre.svg">
  <img alt="${html(P.identite.nom)} — ${html(P.identite.accroche)}" src="assets/banniere-claire.svg" width="100%">
</picture>

> **EN** — ${html(P.identite.accroche_en)}

<p>${P.identite.langues.map(html).join(' · ')}${P.identite.liens.map((l) => ` · <a href="${l.url}">${html(l.nom)}</a>`).join('')}</p>

## À la une

<a href="${lien(une)}"><img src="assets/cartes/${P.a_la_une}.jpg" alt="${html(une.nom)}" width="100%"></a>

**${html(une.nom)}** — ${html(une.ligne)}
<br><sub>${une.tech.map(html).join(' · ')}</sub>
<br>${une.demo ? `<a href="${une.demo}"><b>Jouer maintenant</b></a> · ` : ''}<a href="${RAW}/${une.depot}">Code</a>

${P.sections.map((s) => `## ${html(s.titre)}\n\n${s.sous_titre ? `<sub>${html(s.sous_titre)}</sub>\n\n` : ''}${grille(s.projets)}`).join('\n\n')}

## Ma façon de construire

<table>
${methode.join('\n')}
</table>

---

<sub>Chaque dépôt est public à titre de portfolio — © ${new Date().getUTCFullYear() > 2026 ? `2026-${new Date().getUTCFullYear()}` : '2026'} ${html(P.identite.nom)}, tous droits réservés. Profil généré depuis <a href="profil.json">profil.json</a>.</sub>
`;

/* ---------- Écriture ou vérification ---------- */

const sorties = {
  'README.md': readme,
  'assets/banniere-sombre.svg': banniere('sombre'),
  'assets/banniere-claire.svg': banniere('claire'),
};
let ecart = false;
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
