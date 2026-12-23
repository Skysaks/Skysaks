// Penalty du jour : le gardien choisit son côté chaque matin, le visiteur choisit le sien en dépliant une réponse.
// Aucun script ni compte : trois images animées, rangées dans trois blocs <details>.
import { POLICE, hasard, numeroJour } from './outils.mjs';

export const ZONES = [
  { id: 'gauche', x: 404, y: 178, fleche: '↖', libelle: 'À gauche' },
  { id: 'centre', x: 640, y: 150, fleche: '↑', libelle: 'Au centre' },
  { id: 'droite', x: 876, y: 178, fleche: '↗', libelle: 'À droite' },
];

/** Côté choisi par le gardien ce jour-là, et série de penaltys arrêtés au même endroit évitée sur deux jours. */
export function gardienDuJour(iso) {
  const n = numeroJour(iso);
  const tire = (k) => Math.floor(hasard(k * 7919)() * 3);
  let g = tire(n);
  if (g === tire(n - 1) && g === tire(n - 2)) g = (g + 1) % 3;
  return ZONES[g].id;
}

const W = 1280, H = 560, D = 5.2;
const pc = (s) => +((s / D) * 100).toFixed(1);

/** tir : null (scène d'attente) ou identifiant de zone. */
export function penalty({ tir, gardien, accent }) {
  const rnd = hasard(90);
  const but = tir && tir !== gardien;
  const z = ZONES.find((v) => v.id === tir), g = ZONES.find((v) => v.id === gardien);
  const [xg, xd, yh, yb] = [320, 960, 92, 350];

  const foule = Array.from({ length: 330 }, () => {
    const x = Math.round(rnd() * W), y = Math.round(rnd() * 150), c = ['#1B2A24', '#22342C', '#16211C', '#2B4035', '#31483C'][Math.floor(rnd() * 5)];
    return `<circle cx="${x}" cy="${y}" r="${(4 + rnd() * 3).toFixed(1)}" fill="${c}"/>`;
  }).join('');
  const eclats = Array.from({ length: 16 }, () => `<circle class="f" cx="${Math.round(rnd() * W)}" cy="${Math.round(8 + rnd() * 120)}" r="3.4" fill="#fff" style="animation-delay:${(rnd() * (but ? 1.4 : 5)).toFixed(2)}s"/>`).join('');
  const bandes = Array.from({ length: 8 }, (_, i) => i % 2 ? `<path d="M${640 + (i - 4) * 150} 330L${640 + (i - 3) * 150} 330L${640 + (i - 3) * 330} ${H}L${640 + (i - 4) * 330} ${H}Z" fill="#fff" fill-opacity=".028"/>` : '').join('');
  let filet = '';
  for (let x = xg + 20; x < xd; x += 20) filet += `M${x} ${yh}V${yb - 14}`;
  for (let y = yh + 18; y < yb - 10; y += 18) filet += `M${xg} ${y}H${xd}`;

  // Gardien : silhouette simple, bras levés, qui plonge vers sa zone.
  const [plongeon, chute] = {
    gauche: ['translate(-150px,-62px) rotate(-62deg)', 'translate(-196px,34px) rotate(-86deg)'],
    centre: ['translate(0,-46px)', 'none'],
    droite: ['translate(150px,-62px) rotate(62deg)', 'translate(196px,34px) rotate(86deg)'],
  }[gardien];
  const silhouette = `<g class="g"><g transform="translate(640 352)">
    <path d="M-13 -52L-22 -4M13 -52L22 -4" stroke="#0D1512" stroke-width="15" stroke-linecap="round"/>
    <path d="M-20 -108L-44 -150M20 -108L44 -150" stroke="${accent}" stroke-width="13" stroke-linecap="round"/>
    <circle cx="-46" cy="-155" r="9.5" fill="#F3F5F7"/><circle cx="46" cy="-155" r="9.5" fill="#F3F5F7"/>
    <rect x="-25" y="-118" width="50" height="72" rx="18" fill="${accent}"/><rect x="-22" y="-62" width="44" height="24" rx="9" fill="#0D1512"/>
    <circle cx="0" cy="-138" r="16" fill="#D9B48F"/><path d="M-16 -141A16 16 0 0 1 16 -141Q0 -150 -16 -141Z" fill="#17120E"/>
    <text x="0" y="-76" text-anchor="middle" font-size="21" font-weight="800" fill="#0B0D10">1</text></g></g>`;

  const ballon = '<circle r="24" fill="#fff"/><path d="M0 -10L9.5 -3.1L5.9 8.1H-5.9L-9.5 -3.1Z" fill="#0B0D10"/><path d="M0 -10V-23M9.5 -3.1L21.5 -7.5M5.9 8.1L13.5 19M-5.9 8.1L-13.5 19M-9.5 -3.1L-21.5 -7.5" stroke="#0B0D10" stroke-width="2.4"/>';
  const t0 = 0.8, t1 = 1.22, fin = 4.75;
  const style = tir ? `
  .b{animation:b ${D}s infinite}
  @keyframes b{0%,${pc(t0)}%{transform:translate(640px,486px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}
    ${pc(t1)}%{transform:translate(${z.x}px,${z.y}px) scale(.62) rotate(300deg);animation-timing-function:${but ? 'cubic-bezier(.3,0,.7,1)' : 'cubic-bezier(.2,.7,.3,1)'}}
    ${but ? `${pc(t1 + 0.6)}%,${pc(fin)}%{transform:translate(${z.x + (640 - z.x) * 0.05}px,318px) scale(.62) rotate(420deg)}` : `${pc(t1 + 0.55)}%,${pc(fin)}%{transform:translate(${z.id === 'centre' ? 1010 : z.x < 640 ? 150 : 1130}px,${z.id === 'centre' ? 420 : 410}px) scale(.85) rotate(-260deg)}`}
    100%{transform:translate(640px,486px)}}
  .g{transform-origin:640px 300px;animation:g ${D}s infinite}
  @keyframes g{0%,${pc(t0 - 0.05)}%{transform:none;animation-timing-function:cubic-bezier(.2,.7,.3,1)}${pc(t1 + 0.04)}%{transform:${plongeon};animation-timing-function:cubic-bezier(.5,0,.9,.6)}${pc(t1 + 0.42)}%,${pc(fin)}%{transform:${chute}}100%{transform:none}}
  .v{opacity:0;animation:v ${D}s infinite;transform-box:fill-box;transform-origin:center}
  @keyframes v{0%,${pc(t1 + 0.05)}%{opacity:0;transform:scale(.86);animation-timing-function:cubic-bezier(.23,1,.32,1)}${pc(t1 + 0.4)}%,${pc(fin - 0.2)}%{opacity:1;transform:none}${pc(fin)}%,100%{opacity:0;transform:none}}
  .o{opacity:0;animation:o ${D}s infinite;transform-box:fill-box;transform-origin:center}
  @keyframes o{0%,${pc(t1)}%{opacity:0;transform:scale(.3)}${pc(t1 + 0.04)}%{opacity:.9;transform:scale(.4)}${pc(t1 + 0.75)}%,100%{opacity:0;transform:scale(1.6)}}
  .c{opacity:0;animation:c ${D}s infinite}
  ${but ? `@keyframes c{0%,${pc(t1 + 0.05)}%{opacity:0;transform:translateY(-60px)}${pc(t1 + 0.3)}%{opacity:1}${pc(fin - 0.3)}%{opacity:.9;transform:translateY(420px)}${pc(fin)}%,100%{opacity:0;transform:translateY(430px)}}` : ''}
  @media (prefers-reduced-motion:reduce){.b,.g,.v,.o,.c,.f{animation:none}.v{opacity:1}.b{transform:translate(${z.x}px,${z.y}px) scale(.62)}.g{transform:${chute}}}` : `
  .b{transform:translate(640px,486px)}
  .g{animation:pas 2.4s ease-in-out infinite alternate}
  @keyframes pas{from{transform:translateX(-34px)}to{transform:translateX(34px)}}
  .z{transform-box:fill-box;transform-origin:center;animation:z 2.1s cubic-bezier(.23,1,.32,1) infinite}
  @keyframes z{0%{opacity:.95;transform:scale(.7)}100%{opacity:0;transform:scale(1.5)}}
  @media (prefers-reduced-motion:reduce){.g,.z,.f{animation:none}}`;

  const cibles = tir ? '' : ZONES.map((v, i) => `<circle class="z" cx="${v.x}" cy="${v.y}" r="38" fill="none" stroke="#fff" stroke-width="3" style="animation-delay:${i * 0.7}s"/><circle cx="${v.x}" cy="${v.y}" r="30" fill="#0A0C10" fill-opacity=".62" stroke="#fff" stroke-opacity=".85" stroke-width="2.5" stroke-dasharray="7 6"/><text x="${v.x}" y="${v.y + 11}" text-anchor="middle" font-size="32" font-weight="700" fill="#fff">${v.fleche}</text>`).join('');
  const confettis = but ? Array.from({ length: 70 }, () => `<rect class="c" x="${Math.round(rnd() * W)}" y="${Math.round(-40 + rnd() * 160)}" width="9" height="15" rx="2" fill="${[accent, '#FFFFFF', '#E3B341', '#4C8DFF'][Math.floor(rnd() * 4)]}" style="animation-delay:${(rnd() * 0.5).toFixed(2)}s"/>`).join('') : '';
  const verdict = !tir ? '' : `<g class="v"><rect x="${but ? 440 : 400}" y="398" width="${but ? 400 : 480}" height="118" rx="28" fill="#0A0C10" fill-opacity=".88"/><text x="640" y="${but ? 487 : 481}" text-anchor="middle" font-size="${but ? 88 : 66}" font-weight="800" letter-spacing="-2" fill="${but ? accent : '#FF7A59'}">${but ? 'BUT !' : 'ARRÊTÉ !'}</text></g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${!tir ? 'Un gardien dans son but, un ballon au point de penalty, trois cibles' : but ? 'But !' : 'Arrêt du gardien'}">
<style>
  ${POLICE}
  .f{opacity:0;animation:f ${but ? 1.3 : 5}s linear infinite}
  @keyframes f{0%,92%,100%{opacity:0}95%{opacity:.95}}${style}
</style>
<defs>
  <linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E3A25"/><stop offset="1" stop-color="#17623C"/></linearGradient>
  <linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A0C10" stop-opacity=".15"/><stop offset="1" stop-color="#0A0C10" stop-opacity=".9"/></linearGradient>
  <radialGradient id="s"><stop offset="0" stop-color="#DFFFF0" stop-opacity=".34"/><stop offset="1" stop-color="#DFFFF0" stop-opacity="0"/></radialGradient>
  <clipPath id="c"><rect width="${W}" height="${H}" rx="24"/></clipPath>
</defs>
<g clip-path="url(#c)">
<rect width="${W}" height="${H}" fill="#0A100D"/>${foule}<rect width="${W}" height="230" fill="url(#n)"/>${eclats}
<ellipse cx="150" cy="10" rx="360" ry="250" fill="url(#s)"/><ellipse cx="1130" cy="10" rx="360" ry="250" fill="url(#s)"/>
<rect y="224" width="${W}" height="56" fill="#0C1310"/><rect y="224" width="${W}" height="2" fill="${accent}" fill-opacity=".5"/>
<text x="640" y="262" text-anchor="middle" font-size="24" font-weight="800" letter-spacing="9" fill="#fff" fill-opacity=".2">SKYSAKS · SKYSAKS · SKYSAKS · SKYSAKS · SKYSAKS</text>
<rect y="280" width="${W}" height="${H - 280}" fill="url(#p)"/>${bandes}
<path d="M110 ${yb + 6}H1170M190 ${yb + 6}L96 446H1184L1090 ${yb + 6}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/><ellipse cx="640" cy="512" rx="13" ry="5" fill="#fff" fill-opacity=".8"/>
<path d="${filet}" stroke="#fff" stroke-opacity=".17" stroke-width="1.6" fill="none"/>
<path d="M${xg} ${yb + 6}V${yh}H${xd}V${yb + 6}" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>
${tir ? `<circle class="o" cx="${z.x}" cy="${z.y}" r="70" fill="none" stroke="#fff" stroke-width="4"/>` : ''}
${silhouette}
${cibles}
<g class="b">${ballon}</g>
${confettis}${verdict}
</g>
</svg>
`;
}
