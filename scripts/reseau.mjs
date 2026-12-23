// Le réseau : une ligne par section, une station par projet, des rames qui circulent et des voies qui continuent.
import { xml, palette, POLICE, lisible, surCouleur } from './outils.mjs';

const f = (v) => +v.toFixed(1);

/** Longueur d'une ligne brisée, et distance parcourue à chacun de ses points. */
function distances(pts) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return d;
}

export function reseau({ theme, mobile, P, nouveau }) {
  const sombre = theme === 'sombre';
  const { fond, encre, doux } = palette(sombre);
  const S = P.sections, W = mobile ? 720 : 1280, m = mobile ? 48 : 56;
  const teinte = (s) => (sombre ? s.couleur : lisible(s.couleur, fond));
  let H, origine;
  const lignes = [];

  if (mobile) {
    // Téléphone : les voies descendent côte à côte ; chacune dessert son bloc puis continue en pointillé.
    const x1 = 168, pas = 36, rang = 54;
    let y = 262;
    origine = [x1 - (pas * (S.length - 1)) / 2, 178];
    S.forEach((s, k) => {
      const x = x1 - k * pas, titre = y + 6;
      const stations = s.projets.map((id, i) => ({ id, x, y: y + 52 + i * rang, tx: x1 + 40, ty: y + 59 + i * rang, a: 'start' }));
      const fin = stations[stations.length - 1].y;
      lignes.push({ s, stations, titre: [x1 + 40, titre], pts: [origine, [x, origine[1] + 42], [x, fin]], suite: [[x, fin + 14], [x, fin + 52]] });
      y = fin + 84;
    });
    H = y + 8;
  } else {
    const y0 = 206, pas = 128, x0 = 292, x1 = 1108;
    H = y0 + pas * (S.length - 1) + 118 + (S[S.length - 1].projets.length > 9 ? 21 : 0);
    origine = [m + 34, y0 + (pas * (S.length - 1)) / 2];
    S.forEach((s, k) => {
      const y = y0 + k * pas, n = s.projets.length, dy = Math.abs(y - origine[1]);
      const dx = (x1 - x0 - 40) / Math.max(n - 1, 1), rangs = dx < 95 ? 3 : dx < 150 ? 2 : 1;
      const stations = s.projets.map((id, i) => ({ id, x: f(x0 + 40 + i * dx), y, tx: f(x0 + 40 + i * dx), ty: y + 36 + (i % rangs) * 21, a: 'middle' }));
      // Virages à 45° : la voie quitte l'origine, monte ou descend, puis file à l'horizontale.
      const coude = 248 - dy;
      lignes.push({ s, stations, titre: [x0 - 34, y - 24], pts: [origine, [Math.max(coude, origine[0]), origine[1]], [248, y], [x1, y]], suite: [[x1 + 16, y], [1206, y]] });
    });
  }

  const css = [];
  const dessin = lignes.map(({ s, stations, titre, pts, suite }, k) => {
    const c = teinte(s), d = distances(pts), L = d[d.length - 1];
    const chemin = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');
    const ou = stations.map((g) => (mobile ? d[1] + (g.y - pts[1][1]) : d[d.length - 2] + (g.x - pts[pts.length - 2][0])));
    // La rame s'arrête à chaque station, puis poursuit au-delà du dernier arrêt.
    const bout = L + Math.hypot(suite[1][0] - pts[pts.length - 1][0], suite[1][1] - pts[pts.length - 1][1]);
    const etapes = [[0, 0, 0], [0.4, 0, 1]];
    let t = 0.4, pos = 0;
    for (const o of ou) { t += 0.35 + (o - pos) / 330; etapes.push([t, o, 1]); t += 0.55; etapes.push([t, o, 1]); pos = o; }
    t += 0.35 + (bout - pos) / 330; etapes.push([t, bout, 0]);
    const T = t + 0.6;
    css.push(`.r${k}{offset-path:path("${chemin}L${suite[1].join(' ')}");animation:r${k} ${f(T)}s infinite;animation-delay:-${f(k * 2.3 + 1.2)}s}@keyframes r${k}{${etapes.map(([a, o, v]) => `${f((a / T) * 100)}%{offset-distance:${f((o / bout) * 100)}%;opacity:${v};animation-timing-function:cubic-bezier(.6,0,.25,1)}`).join('')}100%{offset-distance:100%;opacity:0}}`);
    const arrets = stations.map((g) => {
      const p = P.projets[g.id], neuf = nouveau(p);
      return `${neuf ? `<circle class="n" cx="${g.x}" cy="${g.y}" r="${mobile ? 15 : 13}" fill="none" stroke="${c}" stroke-width="3"/>` : ''}<circle cx="${g.x}" cy="${g.y}" r="${mobile ? 12 : 10.5}" fill="${neuf ? c : fond}" stroke="${neuf ? encre : c}" stroke-width="${neuf ? 3 : 5}"/><text x="${g.tx}" y="${g.ty}" text-anchor="${g.a}" class="s">${xml(p.nom)}</text>`;
    }).join('');
    const [a, b] = suite;
    const fleche = mobile ? `M${b[0] - 7} ${b[1] - 7}L${b[0]} ${b[1]}L${b[0] + 7} ${b[1] - 7}` : `M${b[0] - 8} ${b[1] - 8}L${b[0]} ${b[1]}L${b[0] - 8} ${b[1] + 8}`;
    return {
      voie: `<path d="${chemin}" fill="none" stroke="${c}" stroke-width="${mobile ? 9 : 8}" stroke-linejoin="round" stroke-linecap="round"/><path class="q" d="M${a.join(' ')}L${b.join(' ')}" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/><path d="${fleche}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
      reste: `<text x="${titre[0]}" y="${titre[1]}" class="l" fill="${c}">${xml(s.titre.toUpperCase())}</text>${arrets}`,
      rame: `<g class="r r${k}"><rect x="-19" y="-9" width="38" height="18" rx="9" fill="${encre}"/><rect x="-12" y="-4" width="9" height="8" rx="2.5" fill="${fond}"/><rect x="2" y="-4" width="9" height="8" rx="2.5" fill="${fond}"/></g>`,
    };
  });
  const total = S.reduce((a, s) => a + s.projets.length, 0);
  const [ox, oy] = origine;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(`${S.length} lignes, ${total} projets : ${S.map((s) => s.titre).join(', ')}`)}">
<style>
  ${POLICE}
  .k{font-size:${mobile ? 20 : 15}px;font-weight:700;letter-spacing:.2em;fill:${doux}}
  .t{font-size:${mobile ? 34 : 30}px;font-weight:800;letter-spacing:-.02em;fill:${encre}}
  .l{font-size:${mobile ? 19 : 14}px;font-weight:800;letter-spacing:.13em}
  .s{font-size:${mobile ? 25 : 16}px;font-weight:700;fill:${encre}}
  .d{font-size:${mobile ? 20 : 15}px;font-weight:600;fill:${doux}}
  .r{opacity:0}
  .q{animation:q 1.1s linear infinite}
  @keyframes q{from{stroke-dashoffset:13}to{stroke-dashoffset:0}}
  .n{transform-box:fill-box;transform-origin:center;animation:n 2.2s cubic-bezier(.23,1,.32,1) infinite}
  @keyframes n{0%{opacity:.9;transform:scale(.9)}100%{opacity:0;transform:scale(2)}}
  ${css.join('\n  ')}
  @media (prefers-reduced-motion:reduce){.r,.q,.n{animation:none}.n{opacity:0}}
</style>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/>
<text x="${m}" y="${mobile ? 62 : 66}" class="k">LE RÉSEAU</text>
<text x="${m}" y="${mobile ? 108 : 106}" class="t">${total} projets, ${S.length} lignes, et la suite</text>
${mobile ? '' : `<text x="${W - m}" y="66" text-anchor="end" class="d">Station pleine : nouveau projet · Pointillés : la voie continue</text>`}
${dessin.map((d) => d.voie).join('\n')}
<circle cx="${f(ox)}" cy="${oy}" r="${mobile ? 21 : 24}" fill="${encre}"/><path d="M${f(ox - 7)} ${oy}H${f(ox + 7)}M${f(ox)} ${oy - 7}V${oy + 7}" stroke="${fond}" stroke-width="3.5" stroke-linecap="round"/>
${dessin.map((d) => d.reste).join('\n')}
${dessin.map((d) => d.rame).join('\n')}
</svg>
`;
}
