// Bannière : un nuage de points qui prend tour à tour la forme de ce que Florian construit.
import { xml, palette, POLICE, lisible, melange, hasard } from './outils.mjs';

const N = 260;            // points
const PAUSE = 2.5, MUE = 1.1; // secondes : forme tenue, puis transformation

/* ---------- Formes : des tracés, échantillonnés à intervalle régulier ---------- */

const ligne = (...p) => p;
const ferme = (...p) => [...p, p[0]];
const arc = (cx, cy, rx, ry = rx, a0 = 0, a1 = 360, n = 90) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const courbe = (p0, p1, p2, p3, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u ** 3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t ** 3 * p3[k]); });
const polaire = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
const cadre = (x, y, w, h, r) => [...arc(x + w - r, y + r, r, r, -90, 0, 8), ...arc(x + w - r, y + h - r, r, r, 0, 90, 8), ...arc(x + r, y + h - r, r, r, 90, 180, 8), ...arc(x + r, y + r, r, r, 180, 270, 8), [x + w - r, y]];

const FORMES = {
  noeuds: () => {
    const t = [arc(0, 0, 46), arc(0, 0, 20)];
    for (const a of [-90, -30, 30, 90, 150, 210]) t.push(arc(...polaire(132, a), 25), arc(...polaire(132, a), 8), ligne(polaire(46, a), polaire(107, a)));
    for (const a of [-60, 0, 60, 120, 180, 240]) t.push(arc(0, 0, 132, 132, a - 17, a + 17, 12));
    return t;
  },
  balance: () => {
    const t = [ligne([0, -132], [0, 128]), arc(0, -142, 12), [...arc(0, 138, 70, 14, 180, 360, 20), [70, 146], [-70, 146], [-70, 138]], ligne([-132, -96], [132, -128])];
    for (const [x, y] of [[-132, -96], [132, -128]]) t.push(ligne([x, y], [x - 48, y + 118]), ligne([x, y], [x + 48, y + 118]), [...arc(x, y + 118, 56, 40, 0, 180, 30), [x + 56, y + 118]]);
    return t;
  },
  radar: () => {
    const t = [arc(0, 0, 158), arc(0, 0, 106), arc(0, 0, 54), ligne([-158, 0], [158, 0]), ligne([0, -158], [0, 158]), ligne([0, 0], polaire(158, -52)), ligne([0, 0], polaire(158, -46)), ligne([0, 0], polaire(158, -40))];
    for (const [r, a] of [[124, -20], [82, 140], [132, 205]]) t.push(arc(...polaire(r, a), 13), arc(...polaire(r, a), 6));
    return t;
  },
  essor: () => {
    const t = [ligne([-158, 140], [158, 140])];
    [46, 84, 132, 190].forEach((h, i) => t.push(cadre(-146 + i * 78, 140 - h, 54, h, 6)));
    t.push(ligne([-150, 44], [-72, 6], [6, -34], [128, -142]), ligne([-150, 34], [-72, -4], [6, -44], [118, -146]), ligne([72, -150], [138, -150], [138, -84]));
    return t;
  },
  ballon: () => {
    const t = [arc(0, 0, 158)], s = [0, 1, 2, 3, 4].map((i) => -90 + i * 72);
    t.push(ferme(...s.map((a) => polaire(56, a))));
    for (const a of s) { t.push(ligne(polaire(56, a), polaire(108, a))); t.push(ligne(polaire(158, a - 21), polaire(108, a), polaire(158, a + 21))); }
    return t;
  },
  stade: () => {
    const t = [arc(0, 6, 172, 112), arc(0, 2, 142, 86), arc(0, -2, 110, 60)];
    for (const a of [20, 55, 90, 125, 160, 200, 235, 270, 305, 340]) { const r = (a * Math.PI) / 180; t.push(ligne([110 * Math.cos(r), -2 + 60 * Math.sin(r)], [172 * Math.cos(r), 6 + 112 * Math.sin(r)])); }
    t.push(ferme([-62, -26], [62, -26], [76, 24], [-76, 24])); t.push(ligne([0, -26], [0, 24])); t.push(arc(0, -2, 18, 9, 0, 360, 24));
    return t;
  },
  globe: () => {
    const t = [arc(0, 0, 158), arc(0, 0, 62, 158), arc(0, 0, 118, 158), ligne([0, -158], [0, 158])];
    for (const y of [-92, -46, 0, 46, 92]) { const x = Math.sqrt(158 ** 2 - y * y); t.push(ligne([-x, y], [x, y])); }
    return t;
  },
  puce: () => {
    const t = [cadre(-104, -104, 208, 208, 16), cadre(-52, -52, 104, 104, 8)];
    for (const k of [-72, -36, 0, 36, 72]) { t.push(ligne([k, -104], [k, -152]), ligne([k, 104], [k, 152]), ligne([-104, k], [-152, k]), ligne([104, k], [152, k])); }
    t.push(ligne([-24, 0], [24, 0]), ligne([0, -24], [0, 24]));
    return t;
  },
  pique: () => [[...courbe([0, -158], [34, -96], [138, -44], [138, 40]), ...courbe([138, 40], [138, 108], [48, 116], [16, 62]), [40, 148], [-40, 148], [-16, 62], ...courbe([-16, 62], [-48, 116], [-138, 108], [-138, 40]), ...courbe([-138, 40], [-138, -44], [-34, -96], [0, -158])],
    [...courbe([0, -104], [20, -66], [88, -30], [88, 34]), ...courbe([88, 34], [80, 66], [40, 62], [0, 12]), ...courbe([0, 12], [-40, 62], [-80, 66], [-88, 34]), ...courbe([-88, 34], [-88, -30], [-20, -66], [0, -104])]],
  bouclier: () => {
    const b = (k) => [[0, -158 * k], [126 * k, -112 * k], [126 * k, 0], ...courbe([126 * k, 0], [126 * k, 86 * k], [62 * k, 134 * k], [0, 160 * k]), ...courbe([0, 160 * k], [-62 * k, 134 * k], [-126 * k, 86 * k], [-126 * k, 0]), [-126 * k, -112 * k], [0, -158 * k]];
    return [b(1), b(0.8), ligne([-50, 2], [-14, 40], [56, -38]), ligne([-50, 14], [-14, 52], [56, -26])];
  },
  bulle: () => [[...arc(134, -84, 26, 26, -90, 0, 8), ...arc(134, 44, 26, 26, 0, 90, 8), [-34, 70], [-92, 140], [-88, 70], ...arc(-134, 44, 26, 26, 90, 180, 8), ...arc(-134, -84, 26, 26, 180, 270, 8), [134, -110]],
    arc(-66, -20, 17), arc(0, -20, 17), arc(66, -20, 17), arc(-66, -20, 8), arc(0, -20, 8), arc(66, -20, 8)],
  cloche: () => {
    const g = (x) => 118 - 250 * Math.exp(-((x / 62) ** 2) / 2);
    const t = [Array.from({ length: 80 }, (_, i) => { const x = -172 + (344 * i) / 79; return [x, g(x) - 12]; }), ligne([-176, 118], [176, 118])];
    for (let i = -4; i <= 4; i++) { const x = i * 36; t.push(ligne([x - 13, 118], [x - 13, g(x) + 10], [x + 13, g(x) + 10], [x + 13, 118])); }
    return t;
  },
};

function echantillon(traces) {
  const seg = [];
  let total = 0;
  for (const t of traces) for (let i = 1; i < t.length; i++) { const l = Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); if (l) { seg.push([t[i - 1], t[i], l]); total += l; } }
  const pts = [], pas = total / N;
  let k = 0, avant = 0;
  for (let i = 0; i < N; i++) {
    const d = (i + 0.5) * pas;
    while (k < seg.length - 1 && avant + seg[k][2] < d) avant += seg[k++][2];
    const u = Math.min(1, (d - avant) / seg[k][2]);
    pts.push([0, 1].map((j) => seg[k][0][j] + (seg[k][1][j] - seg[k][0][j]) * u));
  }
  return pts;
}

/** Associe chaque point à sa place dans la forme suivante en limitant les distances : le nuage coule au lieu d'exploser. */
function transporter(de, vers, rnd) {
  const angle = (p) => Math.atan2(p[1], p[0]);
  const a = de.map((p, i) => [angle(p), i]).sort((x, y) => x[0] - y[0]), b = vers.map((p, i) => [angle(p), i]).sort((x, y) => x[0] - y[0]);
  const ou = Array(N);
  a.forEach(([, i], k) => { ou[i] = b[k][1]; });
  const c = (i, j) => (de[i][0] - vers[j][0]) ** 2 + (de[i][1] - vers[j][1]) ** 2;
  for (let n = 0; n < N * 260; n++) {
    const i = Math.floor(rnd() * N), j = Math.floor(rnd() * N);
    if (c(i, ou[j]) + c(j, ou[i]) < c(i, ou[i]) + c(j, ou[j])) [ou[i], ou[j]] = [ou[j], ou[i]];
  }
  return ou.map((j) => vers[j]);
}

let nuage;
function calculer(scenes) {
  if (nuage) return nuage;
  const rnd = hasard(52);
  const suite = [echantillon(FORMES[scenes[0].forme]())];
  for (const s of scenes.slice(1)) suite.push(transporter(suite[suite.length - 1], echantillon(FORMES[s.forme]()), rnd));
  nuage = { suite, retards: Array.from({ length: N }, () => rnd() * 0.32), rayons: Array.from({ length: N }, () => 2.1 + rnd() * 1.1) };
  return nuage;
}

export const formesConnues = Object.keys(FORMES);

/** @param {{theme:string, mobile:boolean, P:object, projets:object[], chiffres:string[]}} o */
export function heros({ theme, mobile, P, projets, chiffres, sigle }) {
  const sombre = theme === 'sombre';
  const { fond, encre, doux } = palette(sombre);
  const scenes = P.banniere.scenes, K = scenes.length, T = (PAUSE + MUE) * K;
  const { suite, retards, rayons } = calculer(scenes);
  const couleur = (id) => (sombre ? P.projets[id].couleur : lisible(P.projets[id].couleur, fond));
  const W = mobile ? 720 : 1280, H = mobile ? 900 : 520;
  const [cx, cy, ech] = mobile ? [360, 478, 1.06] : [1008, 222, 1.02];
  const pc = (s) => +((s / T) * 100).toFixed(2);
  const f = (v) => +v.toFixed(1);

  const kfPoints = scenes.map((_, k) => `${pc(k * (PAUSE + MUE))}%,${pc(k * (PAUSE + MUE) + PAUSE)}%{transform:var(--${'abcdefghijkl'[k]})}`).join('') + '100%{transform:var(--a)}';
  const kfCouleur = scenes.map((s, k) => `${pc(k * (PAUSE + MUE))}%,${pc(k * (PAUSE + MUE) + PAUSE)}%{fill:${couleur(s.projet)}}`).join('') + `100%{fill:${couleur(scenes[0].projet)}}`;
  const kfLueur = scenes.map((s, k) => `${pc(k * (PAUSE + MUE))}%,${pc(k * (PAUSE + MUE) + PAUSE)}%{stop-color:${melange(fond, P.projets[s.projet].couleur, 0.5)}}`).join('') + `100%{stop-color:${melange(fond, P.projets[scenes[0].projet].couleur, 0.5)}}`;
  const duree = pc(PAUSE + MUE * 0.35), entree = pc(0.45), sortie = pc(PAUSE + MUE * 0.7);

  const points = suite[0].map((_, i) => `<circle r="${f(rayons[i])}" style="${suite.map((forme, k) => `--${'abcdefghijkl'[k]}:translate(${f(forme[i][0] * ech)}px,${f(forme[i][1] * ech)}px)`).join(';')};animation-delay:${f(retards[i] * 10) / 10}s"/>`).join('');

  const xt = mobile ? 48 : 72, yn = mobile ? 128 : 178;
  const phrases = scenes.map((s, k) => `<text class="ph" x="${xt}" y="${mobile ? 232 : 290}" fill="${couleur(s.projet)}" style="animation-delay:${f(k * (PAUSE + MUE))}s">${xml(s.texte)}</text>`).join('\n');

  // Une pastille par projet ; celle du projet montré s'allume en même temps que sa forme.
  const parLigne = mobile ? Math.ceil(projets.length / 2) : projets.length;
  const pas = (W - 2 * xt) / parLigne, cote = Math.min(mobile ? 60 : 54, Math.floor(pas - 3)), yt = mobile ? 706 : 410;
  const pastilles = projets.map((p, i) => {
    const x = xt + (i % parLigne) * pas + (pas - cote) / 2 - (mobile ? 0 : (pas - cote) / 2) * (1 - (2 * (i % parLigne)) / (parLigne - 1)), y = yt + Math.floor(i / parLigne) * 72;
    const k = scenes.findIndex((s) => s.projet === p.id), c = couleur(p.id);
    const t = xml(sigle(p));
    return `<g class="t" style="animation-delay:${(0.03 * i).toFixed(2)}s"><rect x="${f(x)}" y="${y}" width="${cote}" height="${cote}" rx="15" fill="${p.couleur}" fill-opacity="${sombre ? 0.15 : 0.13}" stroke="${p.couleur}" stroke-opacity=".42"/><text x="${f(x + cote / 2)}" y="${y + cote / 2 + 6.5}" text-anchor="middle" class="ini" fill="${sombre ? '#fff' : c}">${t}</text>${k >= 0 ? `<g class="on" style="animation-delay:${f(k * (PAUSE + MUE))}s"><rect x="${f(x)}" y="${y}" width="${cote}" height="${cote}" rx="15" fill="${c}"/><text x="${f(x + cote / 2)}" y="${y + cote / 2 + 6.5}" text-anchor="middle" class="ini" fill="${sombre ? '#0B0D10' : '#fff'}">${t}</text></g>` : ''}</g>`;
  }).join('\n');

  const lueur = melange(fond, P.projets[scenes[0].projet].couleur, 0.5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(P.identite.nom)} — ${xml(P.identite.accroche)}">
<style>
  ${POLICE}
  .nom{font-size:${mobile ? 74 : 82}px;font-weight:800;letter-spacing:-.035em;fill:${encre}}
  .je{font-size:${mobile ? 34 : 34}px;font-weight:600;letter-spacing:-.01em;fill:${doux}}
  .ph{font-size:${mobile ? 46 : 46}px;font-weight:800;letter-spacing:-.025em;opacity:0;animation:ph ${T}s cubic-bezier(.23,1,.32,1) infinite backwards}
  .st{font-size:${mobile ? 23 : 17}px;font-weight:600;fill:${doux}}
  .ini{font-size:${(mobile ? 21 : 18) * Math.min(1, cote / 50)}px;font-weight:800}
  .t{animation:in .6s cubic-bezier(.23,1,.32,1) backwards}
  .on{opacity:0;animation:on ${T}s ease infinite}
  .pts{animation:teinte ${T}s ease-in-out infinite}
  .pts circle{transform:var(--a);animation:mue ${T}s cubic-bezier(.77,0,.175,1) infinite backwards}
  .flotte{animation:flotte 7s ease-in-out infinite alternate}
  @keyframes mue{${kfPoints}}
  .lu{animation:lu ${T}s ease-in-out infinite}
  @keyframes teinte{${kfCouleur}}
  @keyframes lu{${kfLueur}}
  @keyframes ph{0%{opacity:0;transform:translateY(16px)}${entree}%,${duree}%{opacity:1;transform:none}${sortie}%,100%{opacity:0;transform:translateY(-12px)}}
  @keyframes on{0%{opacity:0}${entree}%,${duree}%{opacity:1}${sortie}%,100%{opacity:0}}
  @keyframes in{from{opacity:0;transform:translateY(10px)}}
  @keyframes flotte{from{transform:translateY(-5px)}to{transform:translateY(6px)}}
  @media (prefers-reduced-motion:reduce){.t,.pts,.pts circle,.flotte,.ph,.on,.lu{animation:none}.ph:first-of-type{opacity:1}}
</style>
<defs>
  <radialGradient id="l"><stop class="lu" offset="0" stop-color="${lueur}" stop-opacity="${sombre ? 0.42 : 0.3}"/><stop offset="1" stop-color="${fond}" stop-opacity="0"/></radialGradient>
  <clipPath id="c"><rect width="${W}" height="${H}" rx="24"/></clipPath>
</defs>
<g clip-path="url(#c)">
<rect width="${W}" height="${H}" fill="${fond}"/>
<circle cx="${cx}" cy="${cy}" r="${mobile ? 330 : 340}" fill="url(#l)"/>
<text x="${xt - 4}" y="${yn}" class="nom">${xml(P.identite.nom)}</text>
<text x="${xt}" y="${mobile ? 182 : 238}" class="je">${xml(P.banniere.debut)}</text>
<g>${phrases}</g>
<g transform="translate(${cx} ${cy})"><g class="flotte"><g class="pts" fill="${couleur(scenes[0].projet)}">${points}</g></g></g>
${pastilles}
${mobile ? `<text x="${W / 2}" y="${H - 28}" text-anchor="middle" class="st">${xml(chiffres.join(' · '))}</text>` : `<text x="${xt}" y="346" class="st">${xml(chiffres.join('  ·  '))}</text>`}
</g>
</svg>
`;
}
