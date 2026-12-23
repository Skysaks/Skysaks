// La négociation du jour : un client demande une remise, le visiteur choisit sa réponse en dépliant un bloc.
// Aucun script ni compte : des images animées rangées dans trois blocs <details>.
// Les cas sont fictifs ; chaque chiffre affiché est calculé ici, à partir du prix, du coût et de la remise.
import { xml, POLICE, numeroJour } from './outils.mjs';

/** prix et cout en euros ; remise en % ; contre : ce que l'échange propose. */
export const CAS = [
  { objet: 'Abonnement annuel', prix: 10000, cout: 6000, remise: 12, dit: 'Moins 12 % et je signe aujourd’hui.', contre: { type: 'duree', remise: 5 } },
  { objet: 'Mission de conseil', prix: 18000, cout: 11000, remise: 10, dit: 'Votre concurrent est 10 % moins cher.', contre: { type: 'perimetre', retrait: 1500, quoi: 'le rapport imprimé et une restitution' } },
  { objet: 'Lot d’équipements', prix: 24000, cout: 18000, remise: 8, dit: 'À ce prix-là, il me faut un geste de 8 %.', contre: { type: 'volume', remise: 4 } },
  { objet: 'Refonte de site', prix: 8000, cout: 5000, remise: 15, dit: 'Mon budget s’arrête à moins 15 %.', contre: { type: 'perimetre', retrait: 1000, quoi: 'deux gabarits de page' } },
  { objet: 'Contrat de maintenance', prix: 12000, cout: 7800, remise: 10, dit: 'Je renouvelle, mais à moins 10 %.', contre: { type: 'duree', remise: 4 } },
  { objet: 'Formation d’équipe', prix: 6000, cout: 3600, remise: 20, dit: 'Moins 20 %, sinon on reporte à l’an prochain.', contre: { type: 'volume', remise: 8 } },
  { objet: 'Licence logicielle', prix: 15000, cout: 6000, remise: 15, dit: 'Tout le monde nous accorde 15 %.', contre: { type: 'duree', remise: 6 } },
  { objet: 'Transport régulier', prix: 20000, cout: 17000, remise: 5, dit: 'Juste 5 %, ce n’est rien pour vous.', contre: { type: 'volume', remise: 2 } },
  { objet: 'Étude de marché', prix: 9000, cout: 5400, remise: 12, dit: 'Faites moins 12 %, je vous recommanderai.', contre: { type: 'perimetre', retrait: 900, quoi: 'une vague d’entretiens' } },
];

const arrondi = Math.round;
export const euros = (v) => `${arrondi(v).toLocaleString('fr-FR').replace(/\s/g, ' ')} €`;
const signe = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(arrondi(v))} %`;

/** Tous les résultats d'un cas, par simple arithmétique. */
export function calculer(c) {
  const marge = c.prix - c.cout, remise = (c.prix * c.remise) / 100;
  const accepter = { prix: c.prix - remise, cout: c.cout, marge: marge - remise };
  accepter.ecart = ((accepter.marge - marge) / marge) * 100;
  accepter.volume = (marge / accepter.marge - 1) * 100;
  const k = c.contre;
  let echanger;
  if (k.type === 'perimetre') {
    const m = c.prix - remise - (c.cout - k.retrait);
    echanger = { prix: c.prix - remise, cout: c.cout - k.retrait, marge: m, total: m, fois: 1 };
  } else {
    const p = c.prix * (1 - k.remise / 100);
    echanger = { prix: p, cout: c.cout, marge: p - c.cout, total: 2 * (p - c.cout), fois: 2 };
  }
  echanger.ecart = ((echanger.total - marge) / marge) * 100;
  return { marge, remise, accepter, refuser: { prix: c.prix, cout: c.cout, marge, ecart: 0 }, echanger };
}

export const casDuJour = (iso) => CAS[numeroJour(iso) % CAS.length];

export const REPONSES = [
  { id: 'accepter', libelle: 'Accepter la remise' },
  { id: 'refuser', libelle: 'Refuser net' },
  { id: 'echanger', libelle: 'Échanger contre quelque chose' },
];

const contrepartie = (k) => ({
  duree: `−${k.remise} %, contre deux ans d’engagement`,
  volume: `−${k.remise} %, contre une commande doublée`,
  perimetre: `Le prix baisse, le périmètre aussi`,
}[k.type]);

/** Le texte qui accompagne chaque résultat. */
export function commentaire(c, id) {
  const r = calculer(c), k = c.contre;
  if (id === 'accepter') return `<b>${c.remise} % sur le prix, ${Math.abs(arrondi(r.accepter.ecart))} % sur la marge.</b> Elle passe de ${euros(r.marge)} à ${euros(r.accepter.marge)}. Pour retrouver le même total, il faut vendre ${arrondi(r.accepter.volume)} % de plus.`;
  if (id === 'refuser') return `<b>La marge est intacte : ${euros(r.marge)}.</b> Mais il ne reste qu’un sujet sur la table, le prix, et l’autre n’a rien obtenu à rapporter chez lui.`;
  if (k.type === 'perimetre') return `<b>−${c.remise} % sur le prix, en retirant ${xml(k.quoi)}</b> (${euros(k.retrait)} de coût). La marge reste à ${euros(r.echanger.marge)}, au lieu de ${euros(r.accepter.marge)} en cédant sans contrepartie.`;
  return `<b>−${k.remise} % contre ${k.type === 'duree' ? 'deux ans d’engagement' : 'une commande doublée'}.</b> La marge descend à ${euros(r.echanger.marge)} ${k.type === 'duree' ? 'par an' : 'par lot'}, mais ${euros(r.echanger.total)} sont acquis au total, contre ${euros(r.marge)} au départ.`;
}

/** reponse : null (la demande) ou l'identifiant d'une réponse. */
export function nego({ cas: c, reponse, mobile, couleurs }) {
  const r = calculer(c), res = reponse ? r[reponse] : null;
  const W = mobile ? 720 : 1280, H = mobile ? 760 : 500, m = mobile ? 44 : 64;
  const [fond, carte, encre, doux, gris] = ['#0A0C10', '#141920', '#F3F5F7', '#9AA3AE', '#39424E'];
  const ton = { accepter: couleurs[0], refuser: '#8FA3B8', echanger: couleurs[1] }[reponse] ?? couleurs[0];
  // Barre : le coût, puis la marge. L'échelle est commune à toutes les images du jour.
  const xb = m, lb = W - 2 * m, hb = mobile ? 92 : 84, fois = res?.fois ?? 1;
  const yb = mobile ? 452 : 286;
  const e = lb / c.prix, D = 6.5;
  const lc = c.cout * e, lm = r.marge * e, lr = r.remise * e;
  const LC = res ? res.cout * e : lc, LM = res ? res.marge * e : lm;
  const t = (n) => `font-size="${n}"`;
  const bulle = mobile
    ? `<g class="b"><path d="M${m + 26} 118h${lb - 52}a26 26 0 0 1 26 26v104a26 26 0 0 1 -26 26h-${lb - 122}l-34 34v-34h-36a26 26 0 0 1 -26 -26v-104a26 26 0 0 1 26 -26z" fill="${carte}"/></g>`
    : `<g class="b"><path d="M${m + 26} 92h${lb - 52}a26 26 0 0 1 26 26v52a26 26 0 0 1 -26 26h-${lb - 150}l-32 30v-30h-66a26 26 0 0 1 -26 -26v-52a26 26 0 0 1 26 -26z" fill="${carte}"/></g>`;
  // Sur téléphone la réplique tient sur deux lignes.
  const mots = c.dit.replace(/ %/g, '\u00a0%').split(' ');
  let l1 = '', l2 = '';
  for (const mot of mots) if (!mobile || (!l2 && (l1 + mot).length < 24)) l1 += `${mot} `; else l2 += `${mot} `;
  const dit = mobile
    ? `<text x="${m + 28}" y="${l2 ? 186 : 208}" ${t(41)} class="q">« ${xml(l1.trim())}${l2 ? '' : ' »'}</text>${l2 ? `<text x="${m + 28}" y="236" ${t(41)} class="q">${xml(l2.trim())} »</text>` : ''}`
    : `<text x="${m + 34}" y="158" ${t(38)} class="q">« ${xml(l1.trim())} »</text>`;

  const kt = mobile ? 24 : 18;
  const etiquettes = `<text x="${xb}" y="${yb - 20}" ${t(kt)} class="e">Coût ${euros(res?.cout ?? c.cout)}</text><text x="${xb + lb}" y="${yb - 20}" ${t(kt)} text-anchor="end" class="e">${reponse && res.prix !== c.prix ? `Prix ${euros(res.prix)}, au lieu de ${euros(c.prix)}` : `Prix ${euros(c.prix)}`}</text>`;
  const barre = `<rect x="${xb}" y="${yb}" width="${lb}" height="${hb}" rx="16" fill="${carte}"/>
<g clip-path="url(#b)"><rect class="${reponse ? 'co' : ''}" x="${xb}" y="${yb}" width="${lc.toFixed(1)}" height="${hb}" fill="${gris}"/>
<rect class="${reponse ? 'ma' : ''}" x="${(xb + lc).toFixed(1)}" y="${yb}" width="${lm.toFixed(1)}" height="${hb}" fill="${reponse ? ton : couleurs[1]}"/>
${reponse ? '' : `<rect x="${(xb + lb - lr).toFixed(1)}" y="${yb}" width="${lr.toFixed(1)}" height="${hb}" fill="#3A1A0C"/><rect class="me" x="${(xb + lb - lr).toFixed(1)}" y="${yb}" width="${lr.toFixed(1)}" height="${hb}" fill="${couleurs[0]}"/>`}
${fois === 2 ? `<g class="ap"><rect x="${xb}" y="${yb + hb / 2 - 3}" width="${lb}" height="6" fill="${fond}"/><text x="${xb + 20}" y="${yb + hb / 4 + kt * 0.36 - 2}" ${t(kt)} font-weight="700" fill="${encre}">${c.contre.type === 'duree' ? 'Année 1' : 'Lot 1'}</text><text x="${xb + 20}" y="${yb + (hb * 3) / 4 + kt * 0.36 + 2}" ${t(kt)} font-weight="700" fill="${encre}">${c.contre.type === 'duree' ? 'Année 2' : 'Lot 2'}</text></g>` : ''}</g>`;
  const verdict = !reponse
    ? `<text x="${xb}" y="${yb + hb + (mobile ? 58 : 48)}" ${t(mobile ? 30 : 25)} class="v">Marge ${euros(r.marge)}</text><text x="${xb + lb}" y="${yb + hb + (mobile ? 58 : 48)}" ${t(mobile ? 30 : 25)} text-anchor="end" class="v" fill="${couleurs[0]}">Il demande ${euros(r.remise)}</text>
<text x="${xb}" y="${H - (mobile ? 58 : 34)}" ${t(mobile ? 34 : 24)} class="v">Que réponds-tu ?</text>`
    : `<g class="ap"><text x="${xb - 4}" y="${yb + hb + (mobile ? 122 : 100)}" ${t(mobile ? 104 : 92)} font-weight="800" letter-spacing="-4" fill="${ton}">${reponse === 'refuser' ? '0 %' : signe(res.ecart)}</text>
<text x="${mobile ? xb : xb + lb}" y="${yb + hb + (mobile ? 170 : 66)}" ${t(mobile ? 28 : 25)}${mobile ? '' : ' text-anchor="end"'} class="v">${reponse === 'accepter' ? 'de marge, pour une remise acceptée' : reponse === 'refuser' ? 'de marge cédée, accord en suspens' : fois === 2 ? 'de marge acquise au total' : 'de marge, au lieu de ' + signe(r.accepter.ecart)}</text>
${mobile ? '' : `<text x="${xb + lb}" y="${yb + hb + 98}" ${t(18)} text-anchor="end" class="e">${reponse === 'echanger' ? xml(contrepartie(c.contre)) : reponse === 'accepter' ? `Il faut vendre ${arrondi(r.accepter.volume)} % de plus pour compenser` : 'Reste à trouver un autre sujet que le prix'}</text>`}</g>`;
  const p0 = 12, p1 = 26;
  const alt = !reponse ? `${c.objet} à ${euros(c.prix)}. Le client dit : ${c.dit}` : `${REPONSES.find((x) => x.id === reponse).libelle} : marge ${reponse === 'refuser' ? 'inchangée' : signe(res.ecart)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(alt)}">
<style>
  ${POLICE}
  .q{font-weight:800;letter-spacing:-.025em;fill:${encre}}
  .e{font-weight:600;fill:${doux}}
  .v{font-weight:700;letter-spacing:-.01em}
  .v:not([fill]){fill:${encre}}
  ${reponse ? `.co,.ma{transform-box:fill-box;transform-origin:left;animation:${D}s cubic-bezier(.77,0,.175,1) infinite}
  .co{transform:scaleX(${(LC / lc).toFixed(4)});animation-name:co}
  .ma{transform:translateX(${(LC - lc).toFixed(1)}px) scaleX(${(LM / lm).toFixed(4)});animation-name:ma}
  @keyframes co{0%,${p0}%{transform:none}${p1}%,96%{transform:scaleX(${(LC / lc).toFixed(4)})}100%{transform:none}}
  @keyframes ma{0%,${p0}%{transform:none}${p1}%,96%{transform:translateX(${(LC - lc).toFixed(1)}px) scaleX(${(LM / lm).toFixed(4)})}100%{transform:none}}
  .ap{animation:ap ${D}s infinite}
  @keyframes ap{0%,${p1 - 7}%{opacity:0;transform:translateY(12px);animation-timing-function:cubic-bezier(.23,1,.32,1)}${p1 + 3}%,95%{opacity:1;transform:none}98%,100%{opacity:0}}` : `.me{animation:me 1.7s ease-in-out infinite alternate}
  @keyframes me{from{opacity:.35}to{opacity:1}}
  .b{animation:b 5s ease-in-out infinite alternate}
  @keyframes b{from{transform:translateY(-3px)}to{transform:translateY(3px)}}`}
  @media (prefers-reduced-motion:reduce){.co,.ma,.ap,.me,.b{animation:none}}
</style>
<defs><clipPath id="b"><rect x="${xb}" y="${yb}" width="${lb}" height="${hb}" rx="16"/></clipPath></defs>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/>
<text x="${m}" y="${mobile ? 74 : 58}" font-size="${mobile ? 20 : 15}" font-weight="700" letter-spacing="${mobile ? 3 : 2.6}" fill="${doux}">${xml(c.objet.toUpperCase())} · ${euros(c.prix)}</text>
${bulle}${dit}
${etiquettes}
${barre}
${verdict}
</svg>
`;
}
