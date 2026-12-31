// Le trajet : un quai animé en tête de chaque section, et l'horizon qui ferme la page.
import { xml, palette, POLICE, lisible, hasard, melange } from './outils.mjs';

const f = (v) => +v.toFixed(1);

/** Plan de ligne d'une section, comme au-dessus des portes d'une rame : ses arrêts, et la rame qui les dessert. */
export function quai({ section: s, rang, P, theme, mobile, nouveau }) {
  const sombre = theme === 'sombre', { fond, encre, doux } = palette(sombre), c = sombre ? s.couleur : lisible(s.couleur, fond);
  const W = mobile ? 720 : 1280, m = mobile ? 40 : 48, n = s.projets.length;
  // Téléphone : quatre arrêts par rangée au plus, la voie fait demi-tour entre deux rangées.
  const parRang = mobile ? Math.min(4, n) : n, rangs = Math.ceil(n / parRang), y0 = mobile ? 112 : 92, pasY = 104;
  const H = y0 + pasY * (rangs - 1) + (mobile ? 74 : 72), xa = mobile ? m + 52 : 250, xb = W - (mobile ? m + 52 : 120);
  const pts = s.projets.map((id, i) => {
    const r = Math.floor(i / parRang), k = i % parRang, u = parRang === 1 ? 0.5 : k / (parRang - 1);
    return { id, x: f(xa + (xb - xa) * (r % 2 ? 1 - u : u)), y: y0 + r * pasY };
  });
  let d = `M${mobile ? m - 8 : 176} ${y0}`, L = 0, x = mobile ? m - 8 : 176;
  const arrets = [];
  pts.forEach((p, i) => {
    if (i && p.y !== pts[i - 1].y) {
      const bord = p.x > W / 2 ? W - m + 6 : m - 6, R = pasY / 2, sens = p.x > W / 2 ? 1 : 0;
      d += `H${bord - (sens ? R : -R) * 0.55}`; L += Math.abs(bord - (sens ? R : -R) * 0.55 - x);
      d += `a${f(R * 0.7)} ${R} 0 0 ${sens} 0 ${pasY}`; L += Math.PI * R * 0.86; x = bord - (sens ? R : -R) * 0.55;
    }
    d += `H${p.x}`; L += Math.abs(p.x - x); x = p.x; arrets.push(L);
  });
  const versDroite = Math.floor((n - 1) / parRang) % 2 === 0, bout = versDroite ? W + 40 : -40;
  const chemin = `${d}H${bout}`; const total = L + Math.abs(bout - x);
  const etapes = [[0, 0, 0], [0.3, 0, 1]]; let t = 0.3, pos = 0;
  for (const a of arrets) { t += 0.3 + (a - pos) / 300; etapes.push([t, a, 1]); t += 0.5; etapes.push([t, a, 1]); pos = a; }
  t += 0.4 + (total - pos) / 380; etapes.push([t, total, 1]); const T = t + 1.2;
  const serre = !mobile && (xb - xa) / Math.max(1, n - 1) < 132;
  const noms = pts.map((p, i) => {
    const pr = P.projets[p.id], neuf = nouveau(pr), nom = pr.nom, taille = mobile ? (nom.length > 11 ? 17 : 21) : 15.5, bas = mobile ? 42 : serre && i % 2 ? -22 : 34;
    return `<circle cx="${p.x}" cy="${p.y}" r="${mobile ? 12 : 10}" fill="${neuf ? c : fond}" stroke="${neuf ? encre : c}" stroke-width="${neuf ? 3 : 5}"/><text x="${p.x}" y="${p.y + bas}" text-anchor="middle" font-size="${taille}" class="s">${xml(nom)}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(`Ligne ${rang}, ${n} arrêts : ${s.projets.map((id) => P.projets[id].nom).join(', ')}`)}">
<style>${POLICE}.s{font-weight:700;fill:${encre}}.k{font-weight:700;letter-spacing:.16em;fill:${doux}}
.r{offset-path:path("${chemin}");animation:r ${f(T)}s linear infinite}
@keyframes r{${etapes.map(([a, o, v]) => `${f((a / T) * 100)}%{offset-distance:${f((o / total) * 100)}%;opacity:${v};animation-timing-function:cubic-bezier(.6,0,.25,1)}`).join('')}100%{offset-distance:100%;opacity:0}}
@media (prefers-reduced-motion:reduce){.r{animation:none;opacity:0}}</style>
<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="20"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${fond}"/>
${mobile
    ? `<text x="${m}" y="50" font-size="20" class="k">LIGNE ${rang} · ${n} ARRÊTS</text>`
    : `<rect x="${m}" y="${y0 - 34}" width="68" height="68" rx="18" fill="${c}"/><text x="${m + 34}" y="${y0 + 14}" text-anchor="middle" font-size="40" font-weight="800" fill="${fond}">${rang}</text><text x="${m}" y="${y0 - 48}" font-size="13" class="k">LIGNE</text>`}
<path d="${chemin}" fill="none" stroke="${c}" stroke-width="${mobile ? 9 : 8}" stroke-linecap="round" stroke-linejoin="round"/>
${noms}
<g class="r" opacity="0"><rect x="-27" y="-11" width="54" height="22" rx="11" fill="${encre}"/><g fill="${fond}"><rect x="-19" y="-5" width="10" height="9" rx="2.5"/><rect x="-5" y="-5" width="10" height="9" rx="2.5"/><rect x="9" y="-5" width="10" height="9" rx="2.5"/></g></g></g>
</svg>
`;
}

/** Dernière image : la voie file vers le jour qui se lève, les projets défilent sur les côtés. */
export function horizon({ P, projets, mobile }) {
  const W = mobile ? 720 : 1280, H = mobile ? 620 : 460, cx = W / 2, cy = mobile ? 262 : 196, bas = H - cy;
  const alea = hasard(2027), etoiles = Array.from({ length: mobile ? 46 : 70 }, () => `<circle cx="${f(alea() * W)}" cy="${f(alea() * cy * 0.8)}" r="${f(0.6 + alea() * 1.1)}" opacity="${f(0.25 + alea() * 0.6)}"/>`).join('');
  // Avancer à vitesse constante : la taille d'un objet vaut l'inverse de sa distance.
  const loin = 34, pas = [0, 10, 20, 30, 40, 50, 60, 70, 78, 85, 91, 96, 100];
  const avance = (fin, sortie) => pas.map((q) => `${q}%{transform:scale(${(1 / (loin - (loin - fin) * (q / 100))).toFixed(4)})${sortie ? `;opacity:${q < 12 ? 0 : q > 97 ? 0 : 1}` : ''}}`).join('');
  const demi = mobile ? 300 : 520, NT = 16, DT = 9;
  const traverses = Array.from({ length: NT }, (_, i) => `<rect class="t" x="${cx - demi}" y="${H + 6}" width="${2 * demi}" height="13" rx="4" style="animation-delay:-${f((i * DT) / NT)}s"/>`).join('');
  const voies = P.sections.map((s, i, l) => { const u = l.length === 1 ? 0 : (i / (l.length - 1)) * 2 - 1, x = cx + u * demi * 0.86, e = mobile ? 9 : 11; return `<path d="M${cx} ${cy}L${f(x - e)} ${H + 20}H${f(x + e)}Z" fill="${s.couleur}"/>`; }).join('');
  const n = projets.length, DP = n * 1.5, taille = mobile ? 46 : 54;
  const panneaux = projets.map((p, i) => {
    const g = i % 2 ? 1 : -1, x = cx + g * (mobile ? 330 : 610), y = cy - (mobile ? 60 : 40);
    return `<g class="p" style="animation-delay:-${f(DP - i * 1.5)}s"><path d="M${f(x + g * 14)} ${y + 18}V${H + 10}" stroke="${melange('#0A0C10', p.couleur, 0.55)}" stroke-width="5"/><text x="${f(x + g * 28)}" y="${y}" text-anchor="${g > 0 ? 'start' : 'end'}" font-size="${taille}" fill="${lisible(p.couleur, '#0A0C10')}">${xml(p.nom)}</text></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="La voie continue vers l’horizon, au lever du jour. Prochaine station : à construire.">
<style>${POLICE}.t,.p{transform-origin:${cx}px ${cy}px}
.t{animation:t ${DT}s linear infinite;transform:scale(0)}@keyframes t{${avance(0.8)}}
.p{font-weight:800;letter-spacing:-1.5px;opacity:0;animation:p ${f(DP)}s linear infinite}
${`@keyframes p{${avance(1.05, true)}}`}
.so{transform-box:fill-box;transform-origin:center;animation:so 7s ease-in-out infinite alternate}@keyframes so{from{transform:scale(.94)}to{transform:scale(1.08)}}
@media (prefers-reduced-motion:reduce){.t,.p,.so{animation:none}}</style>
<defs><linearGradient id="ci" x2="0" y2="1"><stop stop-color="#07090E"/><stop offset=".62" stop-color="#1B1A2B"/><stop offset=".88" stop-color="#7A3420"/><stop offset="1" stop-color="#FF8A3C"/></linearGradient><linearGradient id="so" x2="0" y2="1"><stop stop-color="#1C1310"/><stop offset=".35" stop-color="#0A0C10"/></linearGradient><radialGradient id="ha"><stop stop-color="#FFD9A0"/><stop offset=".25" stop-color="#FF9A4A" stop-opacity=".75"/><stop offset="1" stop-color="#FF6A1F" stop-opacity="0"/></radialGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="24"/></clipPath><clipPath id="h"><rect width="${W}" height="${cy}"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${cy}" fill="url(#ci)"/><g fill="#fff">${etoiles}</g>
<g clip-path="url(#h)"><circle class="so" cx="${cx}" cy="${cy}" r="${mobile ? 190 : 230}" fill="url(#ha)"/><circle cx="${cx}" cy="${cy}" r="${mobile ? 44 : 48}" fill="#FFF1D6"/></g>
<rect y="${cy}" width="${W}" height="${bas}" fill="url(#so)"/><g fill="#2A2F38">${traverses}</g>${voies}
<g>${panneaux}</g>
<text x="${cx}" y="${mobile ? 74 : 64}" text-anchor="middle" font-size="${mobile ? 21 : 16}" font-weight="700" letter-spacing="${mobile ? 4 : 4.5}" fill="#C9B8AE">PROCHAINE STATION</text>
<text x="${cx}" y="${mobile ? 132 : 116}" text-anchor="middle" font-size="${mobile ? 50 : 46}" font-weight="800" letter-spacing="-1.6" fill="#fff">À construire.</text></g>
</svg>
`;
}
