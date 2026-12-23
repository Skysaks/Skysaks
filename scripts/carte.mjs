// Carte dessinée pour un projet sans image de partage : son nom, sa phrase, sa couleur.
import { xml, POLICE, melange, surCouleur } from './outils.mjs';

export function carteDessinee(p, sigle) {
  const lignes = [''];
  for (const mot of p.ligne.split(' ')) {
    if ((lignes[lignes.length - 1] + mot).length > 40) lignes.push('');
    lignes[lignes.length - 1] += `${mot} `;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640" role="img" aria-label="${xml(p.nom)}">
<style>${POLICE}</style>
<defs><radialGradient id="l"><stop offset="0" stop-color="${melange('#0A0C10', p.couleur, 0.6)}"/><stop offset="1" stop-color="#0A0C10" stop-opacity="0"/></radialGradient></defs>
<rect width="1280" height="640" fill="#0A0C10"/><circle cx="1040" cy="260" r="560" fill="url(#l)"/>
<rect x="900" y="180" width="280" height="280" rx="64" fill="${p.couleur}"/><text x="1040" y="360" text-anchor="middle" font-size="112" font-weight="800" letter-spacing="-3" fill="${surCouleur(p.couleur)}">${xml(sigle)}</text>
<text x="72" y="290" font-size="${p.nom.length > 14 ? 68 : 92}" font-weight="800" letter-spacing="-3" fill="#F3F5F7">${xml(p.nom)}</text>
${lignes.map((l, i) => `<text x="76" y="${364 + i * 46}" font-size="34" font-weight="500" fill="#B4BCC6">${xml(l.trim())}</text>`).join('\n')}
</svg>
`;
}
