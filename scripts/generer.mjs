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
for (const id of ids) {
  const d = P.projets[id].ajoute_le;
  if (d !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(d)) erreurs.push(`${id} : ajoute_le attendu au format AAAA-MM-JJ`);
}
for (const m of P.en_mouvement ?? []) {
  if (!P.projets[m.projet]) erreurs.push(`en_mouvement : projet inconnu ${m.projet}`);
  if (!/^[a-z0-9-]+\.gif$/.test(m.fichier ?? '') || !existsSync(join(ROOT, 'assets', 'mouvement', m.fichier ?? '')))
    erreurs.push(`en_mouvement : fichier assets/mouvement/${m.fichier} absent ou nom invalide`);
  if (!m.legende) erreurs.push(`en_mouvement : légende manquante pour ${m.projet}`);
}
const C = P.composition;
if (C) {
  const lignesC = String(C.formation ?? '').split('-').map(Number);
  if (lignesC.some((n) => !Number.isInteger(n) || n < 1) || lignesC.reduce((a, b) => a + b, 0) !== 10)
    erreurs.push(`composition : formation « ${C.formation} » invalide (dix joueurs de champ attendus, ex. 4-3-3)`);
  if ((C.titulaires ?? []).length !== 11) erreurs.push('composition : onze titulaires attendus');
  const tous = [...(C.titulaires ?? []), ...(C.remplacants ?? [])];
  for (const id of tous) if (!P.projets[id]) erreurs.push(`composition : projet inconnu ${id}`);
  if (new Set(tous).size !== tous.length) erreurs.push('composition : un projet est placé deux fois');
  if ((C.remplacants ?? []).length > 7) erreurs.push('composition : sept remplaçants au plus');
  for (const id of C.action ?? []) if (!(C.titulaires ?? []).includes(id)) erreurs.push(`composition : ${id} est dans l'action sans être titulaire`);
  if ((C.action ?? []).length < 2) erreurs.push('composition : deux joueurs au moins dans « action »');
  for (const id of ids) if (!tous.includes(id)) console.warn(`! ${id} : absent de la composition (titulaires ou remplaçants)`);
}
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

const JOUR = 86_400_000;
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dateFr = (iso) => { const [a, m, j] = iso.split('-').map(Number); return `${j} ${MOIS[m - 1]} ${a}`; };
const joursEntre = (de, a) => Math.round((Date.parse(a) - Date.parse(de)) / JOUR);
// Couleur de texte lisible sur une pastille de la couleur du projet.
const surCouleur = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? '#0B0D10' : '#FFFFFF';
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
const POLICE = 'text{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Inter,Helvetica,Arial,sans-serif}';
const palette = (sombre) => ({
  fond: sombre ? '#0A0C10' : '#F6F6F3',
  carte: sombre ? '#0F1217' : '#FFFFFF',
  encre: sombre ? '#F3F5F7' : '#0B0D10',
  doux: sombre ? '#9AA3AE' : '#5B6470',
  trait: sombre ? 'rgba(255,255,255,.08)' : 'rgba(10,12,16,.08)',
});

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

/* ---------- Composition : les projets placés sur un terrain, une action de jeu animée ---------- */

function placer() {
  const X0 = 48, Y0 = 132, PW = 1184, PH = 520, cy = Y0 + PH / 2;
  const lignes = C.formation.split('-').map(Number);
  const pos = { [C.titulaires[0]]: [X0 + 84, cy] };
  const xDebut = X0 + 310, xFin = X0 + PW - 210;
  let k = 1;
  lignes.forEach((n, i) => {
    const x = lignes.length === 1 ? (xDebut + xFin) / 2 : xDebut + (i * (xFin - xDebut)) / (lignes.length - 1);
    const pas = n === 1 ? 0 : Math.min(160, (PH - 170) / (n - 1));
    for (let j = 0; j < n; j++) {
      // Dernière ligne, nombre impair : l'axe central est un peu plus haut sur le terrain.
      const pointe = i === lignes.length - 1 && n % 2 === 1 && j === (n - 1) / 2 ? 44 : 0;
      pos[C.titulaires[k++]] = [Math.round(x + pointe), Math.round(cy + (j - (n - 1) / 2) * pas)];
    }
  });
  return { X0, Y0, PW, PH, cy, pos };
}

function composition(theme) {
  const sombre = theme === 'sombre';
  const { fond, encre, doux } = palette(sombre);
  const pelouse = sombre ? '#0C1712' : '#E6EFE8';
  const bande = sombre ? 'rgba(255,255,255,.025)' : 'rgba(16,80,40,.045)';
  const marque = sombre ? 'rgba(255,255,255,.17)' : 'rgba(16,80,40,.26)';
  const W = 1280, H = 812;
  const { X0, Y0, PW, PH, cy, pos } = placer();
  const XF = X0 + PW;

  // Terrain : bandes de tonte puis tracés réglementaires simplifiés.
  const bandes = Array.from({ length: 14 }, (_, i) => i % 2 ? `<rect x="${X0 + (i * PW) / 14}" y="${Y0}" width="${PW / 14}" height="${PH}" fill="${bande}"/>` : '').join('');
  const L = X0 + 14, R = XF - 14, T = Y0 + 14, B = Y0 + PH - 14;
  const surface = (xb, s) => {
    const r = (w) => (s === 1 ? xb : xb - w);
    return `<rect x="${r(150)}" y="${cy - 160}" width="150" height="320"/>
    <rect x="${r(54)}" y="${cy - 74}" width="54" height="148"/>
    <circle cx="${xb + s * 108}" cy="${cy}" r="2.5" fill="${marque}" stroke="none"/>
    <path d="M${xb + s * 150} ${cy - 58.5} A 72 72 0 0 ${s === 1 ? 1 : 0} ${xb + s * 150} ${cy + 58.5}"/>
    <rect x="${s === 1 ? xb - 14 : xb}" y="${cy - 40}" width="14" height="80" stroke-dasharray="3 3"/>`;
  };
  const terrain = `<rect x="${X0}" y="${Y0}" width="${PW}" height="${PH}" rx="18" fill="${pelouse}"/>
  ${bandes}
  <g fill="none" stroke="${marque}" stroke-width="2">
    <rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" rx="4"/>
    <line x1="${X0 + PW / 2}" y1="${T}" x2="${X0 + PW / 2}" y2="${B}"/>
    <circle cx="${X0 + PW / 2}" cy="${cy}" r="74"/>
    <circle cx="${X0 + PW / 2}" cy="${cy}" r="3" fill="${marque}" stroke="none"/>
    ${surface(L, 1)}
    ${surface(R, -1)}
  </g>`;

  // Chronologie de l'action : départ, passes (trajet puis contrôle), frappe, but, retour.
  const action = C.action;
  const pied = (id) => [pos[id][0] + 22, pos[id][1] + 24];
  const cage = [R + 6, cy + 6];
  const etapes = [];
  let t = 0;
  etapes.push({ t, xy: pied(action[0]), o: 1 });
  t += 0.9; etapes.push({ t, xy: pied(action[0]), o: 1 });
  const arrivees = { [action[0]]: 0 };
  for (let i = 1; i < action.length; i++) {
    t += 0.85; etapes.push({ t, xy: pied(action[i]), o: 1 }); arrivees[action[i]] = t;
    t += 0.65; etapes.push({ t, xy: pied(action[i]), o: 1 });
  }
  t += 0.5; etapes.push({ t, xy: cage, o: 1 }); const tBut = t;
  t += 1.6; etapes.push({ t, xy: cage, o: 0 });
  t += 0.6; etapes.push({ t, xy: pied(action[0]), o: 0 });
  const D = t + 0.4; etapes.push({ t: D, xy: pied(action[0]), o: 1 });
  const pc = (x) => ((x / D) * 100).toFixed(2);
  const kfBalle = etapes.map((e) => `${pc(e.t)}%{transform:translate(${e.xy[0]}px,${e.xy[1]}px);opacity:${e.o};animation-timing-function:cubic-bezier(.5,0,.2,1)}`).join('');
  const pulsation = (nom, debut) => `@keyframes ${nom}{0%,${pc(debut)}%{opacity:0;transform:scale(1)}${pc(debut + 0.05)}%{opacity:.95;transform:scale(1)}${pc(debut + 0.9)}%{opacity:0;transform:scale(1.75)}100%{opacity:0;transform:scale(1.75)}}`;
  const kfHalos = Object.entries(arrivees).map(([id, a], i) => pulsation(`h${i}`, a)).join('');
  const buteur = P.projets[action[action.length - 1]];

  const trajet = [...action.map(pied), cage].map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

  const joueur = (id, r, etiquette) => {
    const p = P.projets[id], [x, y] = pos[id] ?? [0, 0];
    const i = Object.keys(arrivees).indexOf(id);
    const capitaine = id === P.a_la_une ? `<circle cx="${x + r * 0.78}" cy="${y - r * 0.78}" r="10.5" fill="${encre}"/><text x="${x + r * 0.78}" y="${y - r * 0.78 + 4.5}" text-anchor="middle" class="c" fill="${fond}">C</text>` : '';
    return `<g class="j">
    ${i >= 0 ? `<circle class="h" style="animation-name:h${i}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${p.couleur}" stroke-width="3"/>` : ''}
    <circle cx="${x}" cy="${y}" r="${r}" fill="${p.couleur}"/>
    <circle cx="${x}" cy="${y}" r="${r - 0.5}" fill="none" stroke="${sombre ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.12)'}"/>
    <text x="${x}" y="${y + 6}" text-anchor="middle" class="ini" fill="${surCouleur(p.couleur)}">${xml(p.sigle ?? initiales(p.nom))}</text>
    ${capitaine}
    ${etiquette}
  </g>`;
  };
  const titulaires = C.titulaires.map((id) => {
    const [x, y] = pos[id];
    return joueur(id, 30, `<text x="${x}" y="${y + 52}" text-anchor="middle" class="n">${xml(P.projets[id].nom)}</text>`);
  }).join('\n');

  const yBanc = Y0 + PH + 76;
  const remplacants = (C.remplacants ?? []).map((id, i) => {
    const x = X0 + 150 + i * 272;
    pos[id] = [x, yBanc];
    return joueur(id, 22, `<text x="${x + 34}" y="${yBanc + 6}" class="b">${xml(P.projets[id].nom)}</text>`);
  }).join('\n');

  const n = Object.keys(P.projets).length;
  const sousTitre = (C.sous_titre ?? '').replace('{n}', String(n));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(C.titre)} — ${xml(C.formation)}">
<style>
  ${POLICE}
  .k{font-size:15px;font-weight:700;letter-spacing:.22em;fill:${doux}}
  .s{font-size:22px;font-weight:600;fill:${encre}}
  .n{font-size:14px;font-weight:700;fill:${encre}}
  .b{font-size:15px;font-weight:700;fill:${encre}}
  .ini{font-size:17px;font-weight:800}
  .c{font-size:12px;font-weight:800}
  .lg{font-size:13px;font-weight:600;fill:${doux}}
  .h{opacity:0;transform-box:fill-box;transform-origin:center;animation:${D.toFixed(2)}s linear infinite}
  .balle{animation:balle ${D.toFixed(2)}s infinite}
  .but{opacity:0;animation:but ${D.toFixed(2)}s linear infinite}
  .trajet{stroke-dasharray:2 9;animation:defile 1.2s linear infinite}
  @keyframes balle{${kfBalle}}
  @keyframes but{0%,${pc(tBut)}%{opacity:0}${pc(tBut + 0.05)}%{opacity:.55}${pc(tBut + 1.4)}%{opacity:0}100%{opacity:0}}
  @keyframes defile{to{stroke-dashoffset:-11}}
  ${kfHalos}
  @media (prefers-reduced-motion:reduce){.h,.but{animation:none;opacity:0}.balle,.trajet{animation:none}.balle{transform:translate(${pied(action[0]).join('px,')}px)}}
</style>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/>
<text x="${X0}" y="64" class="k">COMPOSITION · ${xml(C.formation)}</text>
<text x="${X0}" y="102" class="s">${xml(sousTitre)}</text>
<text x="${XF}" y="102" text-anchor="end" class="lg">C : projet à la une</text>
${terrain}
<rect class="but" x="${R}" y="${cy - 40}" width="14" height="80" rx="2" fill="${buteur.couleur}"/>
<path class="trajet" d="${trajet}" fill="none" stroke="${encre}" stroke-opacity=".38" stroke-width="2" stroke-linecap="round"/>
${titulaires}
<text x="${X0}" y="${yBanc + 5}" class="k">BANC</text>
${remplacants}
<g class="balle"><circle r="8.5" fill="#FFFFFF" stroke="#0B0D10" stroke-width="1.6"/><circle r="3" fill="#0B0D10"/></g>
</svg>
`;
}

/* ---------- Activité : relevé quotidien des dépôts ---------- */

function activite(theme) {
  const sombre = theme === 'sombre';
  const { fond, carte, encre, doux, trait } = palette(sombre);
  const W = 1280, H = 330;
  const accent = P.projets[P.a_la_une].couleur;
  const total = Object.keys(P.projets).length;

  // Histogramme des semaines.
  const gx = 486, gw = 330, gb = 236, gh = 128;
  const max = Math.max(1, ...A.semaines);
  const pas = gw / A.semaines.length, lb = pas - 8;
  const barres = A.semaines.map((v, i) => {
    const h = Math.max(3, (v / max) * gh);
    const derniere = i === A.semaines.length - 1;
    return `<rect x="${(gx + i * pas).toFixed(1)}" y="${(gb - h).toFixed(1)}" width="${lb.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${derniere ? accent : encre}" fill-opacity="${derniere ? 1 : v ? 0.26 : 0.08}"/>`;
  }).join('\n');
  const debutSem = new Date(Date.parse(A.genere_le) - (A.semaines.length * 7 - 1) * JOUR).toISOString().slice(0, 10);
  const [, mD, jD] = debutSem.split('-').map(Number);

  // Dernières mises à jour.
  const lignes = A.derniers.filter((d) => P.projets[d.id]).slice(0, 4).map((d, i) => {
    const p = P.projets[d.id], y = 122 + i * 46;
    // Largeur du nom estimée (18 px, gras) pour accoler l'étiquette.
    const xt = Math.round(898 + [...p.nom].reduce((l, c) => l + (/[A-ZÉÈ0-9]/.test(c) ? 12.6 : c === ' ' ? 5 : 10), 0) + 12);
    const nouveau = estNouveau(p) ? `<rect x="${xt}" y="${y - 16}" width="70" height="22" rx="11" fill="${p.couleur}" fill-opacity="${sombre ? 0.2 : 0.28}"/><text x="${xt + 35}" y="${y - 1}" text-anchor="middle" class="tag" fill="${sombre ? p.couleur : encre}">NOUVEAU</text>` : '';
    return `<circle cx="${880}" cy="${y - 5}" r="6" fill="${p.couleur}"/>
  <text x="${898}" y="${y}" class="nm">${xml(p.nom)}</text>${nouveau}
  <text x="${W - 56}" y="${y}" text-anchor="end" class="dt">${xml(ilYa(d.date))}</text>`;
  }).join('\n');

  const vivant = (A.vivants ?? []).find((v) => P.projets[v.id]);
  const ligneVivante = vivant ? (() => {
    const p = P.projets[vivant.id];
    return `<circle class="pouls" cx="62" cy="285" r="9" fill="${p.couleur}"/><circle cx="62" cy="285" r="5" fill="${p.couleur}"/>
  <text x="80" y="290" class="vv"><tspan font-weight="700" fill="${encre}">${xml(p.nom)}</tspan> · données recalculées automatiquement chaque jour — dernière mise à jour ${xml(ilYa(vivant.date))}</text>`;
  })() : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${A.commits_30j} commits sur 30 jours, ${A.depots_actifs_30j} dépôts actifs">
<style>
  ${POLICE}
  .k{font-size:14px;font-weight:700;letter-spacing:.2em;fill:${doux}}
  .gros{font-size:92px;font-weight:800;letter-spacing:-3px;fill:${encre}}
  .lb{font-size:19px;font-weight:600;fill:${encre}}
  .pt{font-size:15px;font-weight:500;fill:${doux}}
  .nm{font-size:18px;font-weight:700;fill:${encre}}
  .dt{font-size:16px;font-weight:500;fill:${doux}}
  .tag{font-size:10.5px;font-weight:800;letter-spacing:.08em}
  .vv{font-size:15px;font-weight:500;fill:${doux}}
  .pouls{transform-box:fill-box;transform-origin:center;animation:pouls 1.8s ease-out infinite}
  @keyframes pouls{0%{opacity:.6;transform:scale(.6)}100%{opacity:0;transform:scale(2.2)}}
  @media (prefers-reduced-motion:reduce){.pouls{animation:none}}
</style>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="23" fill="${carte}" stroke="${trait}"/>
<text x="56" y="72" class="k">ACTIVITÉ · 30 JOURS</text>
<text x="50" y="172" class="gros">${A.commits_30j}</text>
<text x="56" y="208" class="lb">commits sur les 30 derniers jours</text>
<text x="56" y="236" class="pt">${A.depots_actifs_30j} dépôts actifs sur ${total} · relevé du ${xml(dateFr(A.genere_le))}</text>
<text x="${gx}" y="72" class="k">${A.semaines.length} DERNIÈRES SEMAINES</text>
${barres}
<text x="${gx}" y="${gb + 26}" class="pt">${jD} ${MOIS[mD - 1]}</text>
<text x="${gx + gw - 8}" y="${gb + 26}" text-anchor="end" class="pt">cette semaine</text>
<text x="880" y="72" class="k">DERNIÈRES MISES À JOUR</text>
${lignes}
${ligneVivante}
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
<p><b>${html(p.nom)}</b>${estNouveau(p) ? ' <kbd>nouveau</kbd>' : ''} — ${html(p.ligne)}</p>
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

const nouveaux = ids.filter((id) => estNouveau(P.projets[id]))
  .sort((a, b) => P.projets[b].ajoute_le.localeCompare(P.projets[a].ajoute_le));
const blocNouveau = nouveaux.map((id) => {
  const p = P.projets[id];
  return `<p><kbd>nouveau</kbd> <b>${html(p.nom)}</b> — ${html(p.ligne)}${p.demo ? ` <a href="${p.demo}"><b>Essayer</b></a> ·` : ''} <a href="${RAW}/${p.depot}">Code</a></p>`;
}).join('\n');

const enMouvement = (P.en_mouvement ?? []).length ? `## En mouvement

<table>
<tr>
${P.en_mouvement.map((m) => {
  const p = P.projets[m.projet];
  return `<td width="${Math.floor(100 / P.en_mouvement.length)}%" valign="top">
<a href="${lien(p)}"><img src="assets/mouvement/${m.fichier}" alt="${html(p.nom)} — ${html(m.legende)}" width="100%"></a>
<br><sub><b>${html(p.nom)}</b> · ${html(m.legende)}</sub>
</td>`;
}).join('\n')}
</tr>
</table>
` : '';

const image = (base, alt) => `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/${base}-sombre.svg">
  <img alt="${html(alt)}" src="assets/${base}-claire.svg" width="100%">
</picture>`;

const nomsDe = (liste) => liste.map((id) => P.projets[id].nom).join(', ');
const blocComposition = C ? `## ${html(C.titre)}

${image('composition', `Composition en ${C.formation}. Gardien : ${P.projets[C.titulaires[0]].nom}. Titulaires : ${nomsDe(C.titulaires.slice(1))}.${C.remplacants?.length ? ` Banc : ${nomsDe(C.remplacants)}.` : ''}`)}
` : '';

const blocActivite = A ? `## En ce moment

${image('activite', `${A.commits_30j} commits sur les 30 derniers jours, ${A.depots_actifs_30j} dépôts actifs. Dernières mises à jour : ${A.derniers.filter((d) => P.projets[d.id]).slice(0, 4).map((d) => `${P.projets[d.id].nom} (${ilYa(d.date)})`).join(', ')}.`)}

<sub>Relevé automatique quotidien de l'historique public des dépôts : commits humains uniquement, fusions et robots exclus.</sub>
` : '';

const readme = `<!-- Fichier généré par scripts/generer.mjs à partir de profil.json : modifier profil.json, pas ce fichier. -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banniere-sombre.svg">
  <img alt="${html(P.identite.nom)} — ${html(P.identite.accroche)}" src="assets/banniere-claire.svg" width="100%">
</picture>

> **EN** — ${html(P.identite.accroche_en)}

<p>${P.identite.langues.map(html).join(' · ')}${P.identite.liens.map((l) => ` · <a href="${l.url}">${html(l.nom)}</a>`).join('')}</p>
${blocNouveau ? `\n${blocNouveau}\n` : ''}
${enMouvement}
## À la une

<a href="${lien(une)}"><img src="assets/cartes/${P.a_la_une}.jpg" alt="${html(une.nom)}" width="100%"></a>

**${html(une.nom)}** — ${html(une.ligne)}
<br><sub>${une.tech.map(html).join(' · ')}</sub>
<br>${une.demo ? `<a href="${une.demo}"><b>Jouer maintenant</b></a> · ` : ''}<a href="${RAW}/${une.depot}">Code</a>

${blocComposition}
${P.sections.map((s) => `## ${html(s.titre)}\n\n${s.sous_titre ? `<sub>${html(s.sous_titre)}</sub>\n\n` : ''}${grille(s.projets)}`).join('\n\n')}

${blocActivite}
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
  ...(C ? { 'assets/composition-sombre.svg': composition('sombre'), 'assets/composition-claire.svg': composition('claire') } : {}),
  ...(A ? { 'assets/activite-sombre.svg': activite('sombre'), 'assets/activite-claire.svg': activite('claire') } : {}),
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
