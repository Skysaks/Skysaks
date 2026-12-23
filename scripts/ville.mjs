// L'activité des dépôts, en ville isométrique.
import { xml, palette, POLICE, JOUR, MOIS, dateFr, melange } from './outils.mjs';

/* ---------- Ville : une tour par jour, haute comme les commits, à la couleur du projet le plus travaillé ---------- */

export function ville({ theme, mobile, P, A, ilYa }) {
  const sombre = theme === 'sombre';
  const { fond, carte, encre, doux, trait } = palette(sombre);
  const W = mobile ? 720 : 1280, H = mobile ? 1130 : 560;
  const jours = A.jours, cols = Math.ceil(jours.length / 7);
  const tw = mobile ? 60 : 66, th = tw / 2;
  const x0 = mobile ? 360 : 832, y0 = mobile ? 470 : 208;
  const max = Math.max(1, ...jours.map((j) => j.n)), hMax = mobile ? 150 : 158;
  const sol = sombre ? '#1A2029' : '#ECEDEA', solT = sombre ? '#2A323D' : '#DCDEDA';
  const blocs = [];
  for (let i = 0; i < jours.length; i++) {
    const w = Math.floor(i / 7), d = i % 7, j = jours[i];
    const cx = x0 + (w - d) * (tw / 2) - (cols - 7) * (tw / 4), cy = y0 + (w + d) * (th / 2) - 20;
    const a = tw / 2 - 3, b = a / 2, h = j.n ? 10 + Math.sqrt(j.n / max) * (hMax - 10) : 0;
    const los = (y, f, s = '') => `<path d="M${cx} ${(y - b).toFixed(1)}L${cx + a} ${y.toFixed(1)}L${cx} ${(y + b).toFixed(1)}L${cx - a} ${y.toFixed(1)}Z" fill="${f}"${s}/>`;
    if (!j.n) { blocs.push(los(cy, sol, ` stroke="${solT}"`)); continue; }
    const c = P.projets[j.projet]?.couleur ?? '#7F8894', haut = cy - h;
    blocs.push(`<g class="v" style="animation-delay:${(w * 0.09 + d * 0.04).toFixed(2)}s;transform-origin:${cx}px ${(cy + b).toFixed(1)}px"><path d="M${cx - a} ${haut.toFixed(1)}L${cx} ${(haut + b).toFixed(1)}V${(cy + b).toFixed(1)}L${cx - a} ${cy.toFixed(1)}Z" fill="${melange(c, '#000000', 0.3)}"/><path d="M${cx + a} ${haut.toFixed(1)}L${cx} ${(haut + b).toFixed(1)}V${(cy + b).toFixed(1)}L${cx + a} ${cy.toFixed(1)}Z" fill="${melange(c, '#000000', 0.5)}"/>${los(haut, melange(c, '#FFFFFF', 0.18))}</g>`);
  }
  const total = Object.keys(P.projets).length, m = mobile ? 48 : 56;
  const derniers = A.derniers.filter((d) => P.projets[d.id]).slice(0, 4);
  const yl = mobile ? 868 : 330, pl = mobile ? 58 : 42;
  const liste = derniers.map((d, i) => {
    const p = P.projets[d.id], y = yl + i * pl;
    return `<circle cx="${m + 6}" cy="${y - 6}" r="6" fill="${p.couleur}"/><text x="${m + 26}" y="${y}" class="nm">${xml(p.nom)}</text><text x="${mobile ? W - m : m + 400}" y="${y}" text-anchor="end" class="dt">${xml(ilYa(d.date))}</text>`;
  }).join('\n');
  const debut = new Date(Date.parse(A.genere_le) - (jours.length - 1) * JOUR).toISOString().slice(0, 10), [, mD, jD] = debut.split('-').map(Number);
  const record = jours.reduce((a, b) => (b.n > a.n ? b : a), jours[0]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${A.commits_30j} commits sur 30 jours, ${A.depots_actifs_30j} dépôts actifs">
<style>
  ${POLICE}
  .k{font-size:${mobile ? 20 : 14}px;font-weight:700;letter-spacing:.16em;fill:${doux}}
  .gros{font-size:${mobile ? 128 : 112}px;font-weight:800;letter-spacing:-.04em;fill:${encre}}
  .lb{font-size:${mobile ? 27 : 20}px;font-weight:600;fill:${encre}}
  .pt{font-size:${mobile ? 20 : 15}px;font-weight:500;fill:${doux}}
  .nm{font-size:${mobile ? 26 : 19}px;font-weight:700;fill:${encre}}
  .dt{font-size:${mobile ? 22 : 16}px;font-weight:500;fill:${doux}}
  .v{animation:v 11s cubic-bezier(.23,1,.32,1) infinite backwards}
  @keyframes v{0%,62%{transform:none;animation-timing-function:cubic-bezier(.77,0,.175,1)}69%,72%{transform:scaleY(.05);animation-timing-function:cubic-bezier(.23,1,.32,1)}82%,100%{transform:none}}
  @media (prefers-reduced-motion:reduce){.v{animation:none}}
</style>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="23" fill="${carte}" stroke="${trait}"/>
<text x="${m}" y="${mobile ? 64 : 72}" class="k">ACTIVITÉ · 30 JOURS</text>
<text x="${m - 7}" y="${mobile ? 186 : 180}" class="gros">${A.commits_30j}</text>
<text x="${m}" y="${mobile ? 232 : 218}" class="lb">commits, ${A.depots_actifs_30j} dépôts actifs sur ${total}</text>
<text x="${m}" y="${mobile ? 806 : 282}" class="k">DERNIÈRES MISES À JOUR</text>
${liste}
<g>${blocs.join('')}</g>
<text x="${mobile ? m : W - m}" y="${mobile ? 276 : 72}"${mobile ? '' : ' text-anchor="end"'} class="pt">Une tour par jour, à la couleur du projet le plus travaillé</text>
<text x="${mobile ? m : W - m}" y="${H - (mobile ? 40 : 34)}"${mobile ? '' : ' text-anchor="end"'} class="pt">Du ${jD === 1 ? '1er' : jD} ${MOIS[mD - 1]} au ${xml(dateFr(A.genere_le))}${record.n > 1 ? ` · record : ${record.n} commits en un jour` : ''}</text>
</svg>
`;
}
