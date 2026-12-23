// Données vivantes : les prochains matchs vus par Lambda 90, et l'activité des dépôts en ville isométrique.
import { xml, palette, POLICE, JOUR, MOIS, dateFr, jourFr, joursEntre, lisible, melange } from './outils.mjs';

const LIGUES = { 'fr.1': 'Ligue 1', 'en.1': 'Premier League', 'es.1': 'Liga', 'it.1': 'Serie A', 'de.1': 'Bundesliga', 'pt.1': 'Portugal', 'nl.1': 'Pays-Bas' };

/** Trois pourcentages entiers dont la somme fait toujours 100. */
export const pourcents = (p) => { const [a, , c] = p.map((v) => Math.round(v * 100)); return [a, 100 - a - c, c]; };

/** Un match par championnat, le plus indécis parmi les prochains. */
export function choisirAffiches(matchs, aujourdhui, n = 4) {
  const futurs = matchs.filter((m) => m.date >= aujourdhui && LIGUES[m.ligue] && joursEntre(aujourdhui, m.date) <= 21);
  const parLigue = Object.keys(LIGUES).map((l) => {
    const l1 = futurs.filter((m) => m.ligue === l).sort((a, b) => a.date.localeCompare(b.date));
    if (!l1.length) return null;
    const tour = l1.filter((m) => joursEntre(l1[0].date, m.date) <= 3);
    return tour.sort((a, b) => Math.abs(a.p[0] - a.p[2]) - Math.abs(b.p[0] - b.p[2]))[0];
  }).filter(Boolean);
  return parLigue.slice(0, n).sort((a, b) => a.date.localeCompare(b.date) || a.ligue.localeCompare(b.ligue));
}

export function matchs({ theme, mobile, P, liste, mesure, releve }) {
  const sombre = theme === 'sombre';
  const { fond, carte, encre, doux, trait } = palette(sombre);
  const c = P.projets.lambda90.couleur, cl = sombre ? melange(c, '#FFFFFF', 0.35) : lisible(c, carte);
  const W = mobile ? 720 : 1280, pas = mobile ? 172 : 98, y0 = mobile ? 178 : 144, H = y0 + liste.length * pas + (mobile ? 76 : 48);
  const xb = mobile ? 48 : 560, lb = mobile ? 624 : 664, hb = mobile ? 34 : 30;
  const gris = sombre ? '#3A424D' : '#C9CED6', ext = sombre ? '#E8ECF1' : '#2A313B';
  const lignes = liste.map((m, i) => {
    const y = y0 + i * pas, pct = pourcents(m.p);
    const l = m.p.map((v) => (v * (lb - 8)).toFixed(1)).map(Number);
    const yb = mobile ? y + 72 : y + 12;
    const seg = [[xb, l[0], cl], [xb + l[0] + 4, l[1], gris], [xb + l[0] + l[1] + 8, l[2], ext]];
    const txt = [sombre ? '#0B0D10' : '#fff', encre, sombre ? '#0B0D10' : '#fff'];
    return `${i ? `<rect x="${mobile ? 48 : 56}" y="${y - (mobile ? 22 : 21)}" width="${W - (mobile ? 96 : 112)}" height="1" fill="${trait}"/>` : ''}
<text x="${mobile ? 48 : 56}" y="${y + (mobile ? 14 : 16)}" class="lg">${xml(LIGUES[m.ligue].toUpperCase())} · ${xml(jourFr(m.date).toUpperCase())}</text>
<text x="${mobile ? 48 : 56}" y="${y + (mobile ? 54 : 47)}" class="eq">${xml(m.dom)} <tspan fill="${doux}" font-weight="500">–</tspan> ${xml(m.ext)}</text>
${seg.map(([x, w, f], k) => `<rect class="s" x="${x.toFixed(1)}" y="${yb}" width="${w.toFixed(1)}" height="${hb}" rx="7" fill="${f}"/><text x="${(x + w / 2).toFixed(1)}" y="${yb + hb / 2 + (mobile ? 7.5 : 6)}" text-anchor="middle" class="pc" fill="${txt[k]}">${pct[k]} %</text>`).join('')}
<rect class="r" x="${xb}" y="${yb}" width="60" height="${hb}" fill="#fff" fill-opacity=".34" style="animation-delay:${i * 0.35}s"/>`;
  }).join('\n');
  const leg = [['Domicile', cl], ['Nul', gris], ['Extérieur', ext]].map(([t, f], i) => `<rect x="${xb + i * (mobile ? 150 : 118)}" y="${(mobile ? 128 : 100) - 11}" width="12" height="12" rx="3.5" fill="${f}"/><text x="${xb + 19 + i * (mobile ? 150 : 118)}" y="${mobile ? 128 : 100}" class="pt">${t}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(liste.map((m) => `${m.dom} – ${m.ext} : ${pourcents(m.p).join(' / ')} %`).join(' ; '))}">
<style>
  ${POLICE}
  .k{font-size:${mobile ? 20 : 14}px;font-weight:700;letter-spacing:.16em;fill:${doux}}
  .ti{font-size:${mobile ? 34 : 28}px;font-weight:800;letter-spacing:-.02em;fill:${encre}}
  .lg{font-size:${mobile ? 17 : 13}px;font-weight:700;letter-spacing:.1em;fill:${cl}}
  .eq{font-size:${mobile ? 30 : 24}px;font-weight:700;letter-spacing:-.01em;fill:${encre}}
  .pc{font-size:${mobile ? 21 : 17}px;font-weight:800}
  .pt{font-size:${mobile ? 20 : 15}px;font-weight:500;fill:${doux}}
  .r{animation:r 5.5s cubic-bezier(.77,0,.175,1) infinite;transform:skewX(-18deg) translateX(-140px)}
  @keyframes r{0%,30%{transform:skewX(-18deg) translateX(-140px)}75%,100%{transform:skewX(-18deg) translateX(${lb + 160}px)}}
  .po{transform-box:fill-box;transform-origin:center;animation:po 1.8s ease-out infinite}
  @keyframes po{0%{opacity:.7;transform:scale(.6)}100%{opacity:0;transform:scale(2.4)}}
  @media (prefers-reduced-motion:reduce){.r,.po{animation:none}.r{opacity:0}}
</style>
<defs><clipPath id="b">${liste.map((_, i) => `<rect x="${xb}" y="${mobile ? y0 + i * pas + 72 : y0 + i * pas + 12}" width="${lb}" height="${hb}" rx="7"/>`).join('')}</clipPath></defs>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="23" fill="${carte}" stroke="${trait}"/>
<circle class="po" cx="${mobile ? 56 : 63}" cy="${mobile ? 45 : 49}" r="8" fill="${cl}"/><circle cx="${mobile ? 56 : 63}" cy="${mobile ? 45 : 49}" r="5" fill="${cl}"/>
<text x="${mobile ? 76 : 82}" y="${mobile ? 52 : 54}" class="k">LAMBDA 90 · CHAQUE JOUR</text>
<text x="${mobile ? 48 : 56}" y="${mobile ? 96 : 100}" class="ti">Les matchs les plus indécis</text>
${leg}
${lignes.replace(/<rect class="r"/g, '<rect class="r" clip-path="url(#b)"').replace(/<rect class="r" clip-path="url\(#b\)"([^>]*)\/>/g, '<g clip-path="url(#b)"><rect class="r"$1/></g>')}
<text x="${mobile ? 48 : 56}" y="${H - (mobile ? 34 : 26)}" class="pt">${xml(mobile ? `Mesuré sur ${mesure.n.toLocaleString('fr-FR').replace(/\s/g, ' ')} matchs jamais vus par le modèle.` : `Modèle mesuré sur ${mesure.n.toLocaleString('fr-FR').replace(/\s/g, ' ')} matchs qu'il n'avait jamais vus. Des probabilités, pas des conseils de pari. Relevé du ${dateFr(releve)}.`)}</text>
</svg>
`;
}

/* ---------- Ville : une tour par jour, haute comme les commits, à la couleur du projet le plus travaillé ---------- */

export function ville({ theme, mobile, P, A, ilYa, estNouveau }) {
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
