// La négociation du jour : une vraie partie en trois manches, jouable dans la page GitHub, sans script ni compte.
// Le lecteur déplie sa réponse, le client réagit, et ainsi de suite. Toutes les suites possibles sont calculées ici.
// Les cas sont fictifs ; le client suit une règle simple, écrite plus bas et affichée à la fin de la partie.
import { xml, POLICE, numeroJour } from './outils.mjs';

/** prix et cout en euros ; remise demandée en % ; client : son caractère (CLIENTS) ; contre : ce que l'échange apporte (duree, volume ou perimetre). */
export const CAS = [
  { objet: 'Abonnement annuel', prix: 10000, cout: 6000, remise: 12, dit: 'Moins 12 % et je signe aujourd’hui.', client: 'presse', contre: { type: 'duree' } },
  { objet: 'Mission de conseil', prix: 18000, cout: 11000, remise: 10, dit: 'Votre concurrent est 10 % moins cher.', client: 'methodique', contre: { type: 'perimetre', retrait: 1500, quoi: 'le rapport imprimé' } },
  { objet: 'Lot d’équipements', prix: 24000, cout: 18000, remise: 8, dit: 'À ce prix-là, il me faut un geste de 8 %.', client: 'methodique', contre: { type: 'volume' } },
  { objet: 'Refonte de site', prix: 8000, cout: 5000, remise: 15, dit: 'Mon budget s’arrête à moins 15 %.', client: 'vif', contre: { type: 'perimetre', retrait: 1000, quoi: 'deux gabarits de page' } },
  { objet: 'Contrat de maintenance', prix: 12000, cout: 7800, remise: 10, dit: 'Je renouvelle, mais à moins 10 %.', client: 'methodique', contre: { type: 'duree' } },
  { objet: 'Formation d’équipe', prix: 6000, cout: 3600, remise: 20, dit: 'Moins 20 %, sinon on reporte à l’an prochain.', client: 'vif', contre: { type: 'volume' } },
  { objet: 'Licence logicielle', prix: 15000, cout: 6000, remise: 15, dit: 'Tout le monde nous accorde 15 %.', client: 'methodique', contre: { type: 'duree' } },
  { objet: 'Transport régulier', prix: 20000, cout: 17000, remise: 5, dit: 'Juste 5 %, ce n’est rien pour vous.', client: 'presse', contre: { type: 'volume' } },
  { objet: 'Étude de marché', prix: 9000, cout: 5400, remise: 12, dit: 'Faites moins 12 %, je vous recommanderai.', client: 'methodique', contre: { type: 'perimetre', retrait: 900, quoi: 'une vague d’entretiens' } },
];
export const casDuJour = (iso) => CAS[numeroJour(iso) % CAS.length];

/* ---------- Règles ---------- */

const MANCHES = 3;
/** Ce que chaque geste apporte au client, en points. 100 points : tout ce qu'il a demandé. */
const REGLE = { ceder: 50, echanger: 30, contrepartie: 10, exigence: 100, fermete: 12 };
/** Trois caractères : ce que l'attente use de son exigence à chaque manche, et les refus d'affilée qu'il supporte. */
export const CLIENTS = {
  methodique: { nom: 'Méthodique', indice: 'il compare, et il a le temps', usure: 20, refus: 2 },
  presse: { nom: 'Pressé', indice: 'il veut conclure vite', usure: 45, refus: 3 },
  vif: { nom: 'À vif', indice: 'un refus sec, et il s’en va', usure: 20, refus: 1 },
};
export const GESTES = ['c', 't', 'e'];

const nb = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
export const euros = (v) => `${Math.round(v).toLocaleString('fr-FR').replace(/\s/g, '\u00a0')}\u00a0€`;
const compte = (coups, g) => [...coups].filter((x) => x === g).length;

/** État de la partie après une suite de gestes : « cte » = céder, tenir, échanger. */
export function etat(cas, coups) {
  const c = compte(coups, 'c'), t = compte(coups, 't'), e = compte(coups, 'e');
  const part = Math.min(100, REGLE.ceder * c + REGLE.echanger * e);
  const satisfaction = part + REGLE.contrepartie * e;
  const client = CLIENTS[cas.client], exigence = REGLE.exigence - client.usure * Math.max(0, coups.length - 1) - REGLE.fermete * t;
  const remise = (cas.remise * part) / 100;
  const cout = cas.cout - (e && cas.contre.type === 'perimetre' ? cas.contre.retrait : 0);
  const fois = e && cas.contre.type !== 'perimetre' ? 2 : 1;
  const prix = cas.prix * (1 - remise / 100), marge = prix - cout;
  const statut = !coups ? 'suite' : satisfaction >= exigence ? 'accord' : coups.endsWith('t'.repeat(client.refus)) ? 'rupture' : coups.length >= MANCHES ? 'rupture' : 'suite';
  return { coups, c, t, e, remise, cout, fois, prix, marge, total: marge * fois, satisfaction, exigence, statut, manche: Math.min(MANCHES, coups.length + 1) };
}

/** Toutes les suites atteignables, dans l'ordre où elles s'affichent. */
export function arbre(cas) {
  const liste = [], visiter = (coups) => { const s = etat(cas, coups); liste.push(s); if (s.statut === 'suite') for (const g of GESTES) visiter(coups + g); };
  visiter('');
  return liste;
}
export function meilleur(cas) {
  return arbre(cas).filter((s) => s.statut === 'accord').reduce((a, b) => (b.total > a.total + 0.5 || (Math.abs(b.total - a.total) <= 0.5 && b.coups.length < a.coups.length) ? b : a));
}
export const note = (cas, s) => (s.statut === 'accord' ? Math.floor((100 * s.total) / meilleur(cas).total + 1e-6) : 0);

/* ---------- Textes ---------- */

const CONTRE = { duree: 'deux ans d’engagement', volume: 'une commande doublée' };
export function libelle(cas, avant, g) {
  const r = nb(etat(cas, avant + g).remise), deja = etat(cas, avant).remise > 0;
  if (g === 't') return deja ? 'Ne plus bouger' : 'Tenir le prix';
  const premier = !avant.includes('e');
  if (g === 'c') return deja ? `Passer à −${r} %, sans rien demander` : `Accorder −${r} %, sans rien demander`;
  const geste = deja ? `Passer à −${r} %` : `Accorder −${r} %`;
  if (premier && cas.contre.type === 'perimetre') return `${geste}, en retirant ${cas.contre.quoi}`;
  return `${geste}, contre ${premier ? CONTRE[cas.contre.type] : 'un paiement à la commande'}`;
}
/** Ce que répond le client. */
export function replique(cas, s) {
  if (!s.coups) return cas.dit;
  const g = s.coups.at(-1);
  if (s.statut === 'rupture') return CLIENTS[cas.client].refus === 1 ? 'Très bien. N’en parlons plus.' : s.coups.endsWith('tt') ? 'Deux refus de suite ? Je vais voir ailleurs.' : 'On n’y est pas. Restons-en là.';
  if (s.statut === 'accord') return s.remise === 0 ? 'Vous ne lâchez rien. Tant pis, il me le faut : on signe.' : s.remise >= cas.remise - 0.01 ? 'Parfait. Je savais que vous aviez de la marge.' : g === 't' ? 'Bon. Vous êtes au bout, je le vois. On signe.' : g === 'e' ? 'Chacun y trouve son compte. On signe.' : 'Voilà un geste. On signe.';
  if (g === 'c') return s.coups.includes('t') ? 'Vous voyez, c’est possible. Encore un effort.' : 'C’est un début. Encore un effort.';
  if (g === 't') return s.remise > 0 ? 'Il m’en faut un peu plus pour ma direction.' : 'Je ne peux pas revenir les mains vides.';
  return 'Ça se discute. Faites encore un pas.';
}
/** La leçon d'une fin de partie. */
export function lecon(cas, s) {
  const b = meilleur(cas), n = note(cas, s);
  if (s.statut === 'rupture') return CLIENTS[cas.client].refus === 1 ? '<b>Pas d’accord.</b> Il était à vif : un refus sec a fermé la porte. Un petit geste, contre quelque chose, l’aurait gardée ouverte.' : '<b>Pas d’accord.</b> Refuser deux fois de suite ne laisse rien à rapporter à l’autre. Entre deux refus, il lui faut une ouverture.';
  const gain = `<b>${euros(s.total)} de marge acquise${s.fois === 2 ? (cas.contre.type === 'duree' ? ' sur deux ans' : ' sur deux commandes') : ''}</b>, ${n} % du meilleur accord possible.`;
  if (n >= 100) return `${gain} Rien de mieux n’était atteignable aujourd’hui.`;
  const manque = `${euros(b.total - s.total)} sont restés sur la table`;
  if (s.remise === 0) return `${gain} ${manque} : ton prix a tenu, mais il était assez pressé pour t’accorder aussi une contrepartie.`;
  if (!s.e) return `${gain} ${manque} : tu as payé cet accord avec ta seule marge, sans rien demander en retour.`;
  if (s.c) return `${gain} ${manque} : la contrepartie est là, mais la remise accordée sans échange n’était pas nécessaire.`;
  return `${gain} ${manque} : bon réflexe, l’échange. ${cas.client === 'presse' ? 'Il était pressé : tenir ensuite aurait suffi.' : 'Un refus bien placé aurait évité le dernier geste.'}`;
}
const NOMS = { c: 'céder', t: 'tenir', e: 'échanger' };
export const chemin = (coups) => [...coups].map((g) => NOMS[g]).join(', ');
export function regles(cas) {
  const c = CLIENTS[cas.client], refus = ['', 'au premier refus, il part', 'à deux refus de suite, il part', 'il supporte même plusieurs refus'][c.refus];
  const gain = cas.contre.type === 'perimetre' ? `retirer ${cas.contre.quoi} économise ${euros(cas.contre.retrait)}` : cas.contre.type === 'duree' ? 'deux ans d’engagement la doublent' : 'une commande doublée la double';
  return `Il part d’une exigence de ${REGLE.exigence} points, soit toute sa demande. Chaque manche l’use de ${c.usure} points, chaque refus de ${REGLE.fermete}. Une remise sans contrepartie lui apporte ${REGLE.ceder} points, un échange ${REGLE.echanger + REGLE.contrepartie}. Il signe dès que le compte y est ; ${refus}. Seule la marge est comptée : ${gain}, un paiement à la commande n’ajoute rien.`;
}

/* ---------- Image ---------- */

export function scene({ cas, s, mobile, couleurs }) {
  const W = mobile ? 720 : 1280, fini = s.statut !== 'suite', H = mobile ? (fini ? 740 : 610) : fini ? 552 : 470, m = mobile ? 40 : 60, L = W - 2 * m;
  const [fond, carte, encre, doux, gris, vif, vert] = ['#0A0C10', '#151A21', '#F3F5F7', '#9AA3AE', '#38414D', couleurs[0], couleurs[1]];
  const accord = s.statut === 'accord', rupture = s.statut === 'rupture', n = note(cas, s);
  const ton = rupture ? '#8894A3' : accord ? (n >= 90 ? vert : n >= 60 ? '#E3B341' : vif) : vif;
  const avant = s.coups ? etat(cas, s.coups.slice(0, -1)) : s;
  // Trois pastilles : les manches jouées.
  const pas = mobile ? 34 : 30;
  const pips = [0, 1, 2].map((i) => {
    const g = s.coups[i], c = g === 'c' ? vif : g === 'e' ? vert : g === 't' ? '#8FA3B8' : 'none';
    return `<circle cx="${W - m - 10 - (2 - i) * pas}" cy="${mobile ? 62 : 54}" r="${mobile ? 10 : 8}" fill="${c}" stroke="${g ? c : gris}" stroke-width="3"/>`;
  }).join('');
  // Réplique du client.
  const mots = replique(cas, s).replace(/ (%|\?|!|:|;)/g, '\u00a0$1').split(' '), max = mobile ? 25 : 60, lignes = [''];
  for (const mot of mots) { if ((lignes.at(-1) + mot).length > max) lignes.push(''); lignes[lignes.length - 1] += `${mot} `; }
  const by = mobile ? 104 : 86, bh = mobile ? 62 + lignes.length * 48 : 92, ts = mobile ? 38 : 35;
  const bulle = `<g class="b"><path d="M${m + 24} ${by}h${L - 48}a24 24 0 0 1 24 24v${bh - 48}a24 24 0 0 1 -24 24h-${L - 118}l-30 28v-28h-40a24 24 0 0 1 -24 -24v-${bh - 48}a24 24 0 0 1 24 -24z" fill="${carte}"/>${lignes.map((l, i) => `<text x="${m + 30}" y="${by + (mobile ? 60 + i * 48 : 58)}" font-size="${ts}" class="q">${i ? '' : '« '}${xml(l.trim())}${i === lignes.length - 1 ? ' »' : ''}</text>`).join('')}</g>`;
  // Barre : coût, marge, remise accordée ; la demande restante clignote.
  const yb = mobile ? 330 : 256, hb = mobile ? 78 : 66, ech = L / cas.prix, px = (v) => +(v * ech).toFixed(1);
  const xm = (e) => m + px(e.cout), lm = (e) => Math.max(0.1, px(e.marge));
  const xr = m + px(s.prix), lr = px(cas.prix - s.prix), xd = m + px(cas.prix * (1 - cas.remise / 100)), ld = px(cas.prix) + m - xd - lr;
  const kt = mobile ? 23 : 17;
  const barre = `<text x="${m}" y="${yb - 16}" font-size="${kt}" class="e">Coût ${euros(s.cout)}</text><text x="${W - m}" y="${yb - 16}" font-size="${kt}" text-anchor="end" class="e">Prix ${euros(s.prix)}${s.remise ? ` (−${nb(s.remise)} %)` : ''}</text>
<rect x="${m}" y="${yb}" width="${L}" height="${hb}" rx="15" fill="${carte}"/><g clip-path="url(#b)"><rect x="${m}" y="${yb}" width="${px(s.cout)}" height="${hb}" fill="${gris}"/><rect class="m" x="${xm(s)}" y="${yb}" width="${lm(s)}" height="${hb}" fill="${rupture ? '#2A313B' : vert}"/>${ld > 0.5 && !fini ? `<rect x="${xd}" y="${yb}" width="${ld}" height="${hb}" fill="#3A1A0C"/><rect class="d" x="${xd}" y="${yb}" width="${ld}" height="${hb}" fill="${vif}"/>` : ''}${s.fois === 2 && !rupture ? `<rect x="${m}" y="${yb + hb / 2 - 2.5}" width="${L}" height="5" fill="${fond}"/>` : ''}</g>
${lr > 1 ? `<path d="M${xr.toFixed(1)} ${yb - 6}v${hb + 12}" stroke="${encre}" stroke-width="4" stroke-linecap="round"/>` : ''}${s.fois === 2 && !rupture ? `<text x="${m + 16}" y="${yb + hb / 4 + kt * 0.33}" font-size="${kt - 1}" class="f">${cas.contre.type === 'duree' ? 'Année 1' : 'Commande 1'}</text><text x="${m + 16}" y="${yb + (hb * 3) / 4 + kt * 0.4}" font-size="${kt - 1}" class="f">${cas.contre.type === 'duree' ? 'Année 2' : 'Commande 2'}</text>` : ''}`;
  const y1 = yb + hb + (mobile ? 58 : 48), g = mobile ? 30 : 25;
  let bas;
  if (!fini) {
    bas = `<text x="${m}" y="${y1}" font-size="${g}" class="v" fill="${encre}">${s.fois === 2 ? 'Marge en vue' : 'Marge'} ${euros(s.total)}</text>
<text x="${m}" y="${H - (mobile ? 64 : 32)}" font-size="${mobile ? 38 : 28}" class="v" fill="${encre}">${s.coups ? 'Et maintenant ?' : 'Que réponds-tu ?'}</text>
<path class="fl" d="M${W - m - 22} ${H - (mobile ? 86 : 50)}l11 12l11 -12" fill="none" stroke="${encre}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    const yj = H - (mobile ? 74 : 44), lj = L;
    bas = `<text x="${m}" y="${y1 + (mobile ? 40 : 36)}" font-size="${mobile ? 74 : 66}" font-weight="800" letter-spacing="-2.5" fill="${ton}">${rupture ? 'Pas d’accord' : euros(s.total)}</text>
<text x="${m}" y="${y1 + (mobile ? 88 : 74)}" font-size="${mobile ? 26 : 20}" class="e">${rupture ? 'La marge était là. L’accord, non.' : `de marge acquise${s.fois === 2 ? (cas.contre.type === 'duree' ? ' sur deux ans' : ' sur deux commandes') : ''}`}</text>
<rect x="${m}" y="${yj}" width="${lj}" height="${mobile ? 16 : 12}" rx="8" fill="${carte}"/>${accord ? `<rect class="j" x="${m}" y="${yj}" width="${((lj * n) / 100).toFixed(1)}" height="${mobile ? 16 : 12}" rx="8" fill="${ton}"/>` : ''}
<text x="${W - m}" y="${yj - (mobile ? 18 : 14)}" font-size="${mobile ? 24 : 18}" text-anchor="end" class="v" fill="${encre}">${accord ? `${n} % du meilleur accord` : '0 %'}</text>
<g transform="translate(${mobile ? W - 170 : W - 210} ${mobile ? y1 + 28 : y1 + 26})"><g class="ta"><rect x="-104" y="-36" width="208" height="72" rx="12" fill="none" stroke="${ton}" stroke-width="6"/><text y="15" text-anchor="middle" font-size="42" font-weight="800" letter-spacing="5" fill="${ton}">${rupture ? 'ROMPU' : 'SIGNÉ'}</text></g></g>`;
  }
  const kx = (lm(avant) / lm(s)).toFixed(4), dx = (xm(avant) - xm(s)).toFixed(1);
  const alt = `Manche ${s.manche} sur 3. Le client dit : ${replique(cas, s)} ${accord ? `Accord signé, ${euros(s.total)} de marge, ${n} % du meilleur accord possible.` : rupture ? 'Négociation rompue.' : `Prix ${euros(s.prix)}, marge ${euros(s.total)}.`}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${xml(alt)}">
<style>${POLICE}.q{font-weight:800;letter-spacing:-.025em;fill:${encre}}.e{font-weight:600;fill:${doux}}.v{font-weight:700;letter-spacing:-.01em}.f{font-weight:700;fill:${encre}}
.m{transform-box:fill-box;transform-origin:left;animation:m .9s cubic-bezier(.77,0,.175,1) .5s backwards}@keyframes m{from{transform:translateX(${dx}px) scaleX(${kx})}}
.d{animation:d 1.7s ease-in-out infinite alternate}@keyframes d{from{opacity:.35}}
.b{animation:b 5s ease-in-out infinite alternate}@keyframes b{from{transform:translateY(-3px)}to{transform:translateY(3px)}}
.fl{animation:fl 1.1s cubic-bezier(.77,0,.175,1) infinite alternate}@keyframes fl{to{transform:translateY(9px)}}
.ta{transform:rotate(-7deg);animation:ta .5s cubic-bezier(.23,1,.32,1) 1.3s backwards}@keyframes ta{from{opacity:0;transform:rotate(3deg) scale(1.9)}}
.j{transform-box:fill-box;transform-origin:left;animation:j 1.1s cubic-bezier(.23,1,.32,1) 1s backwards}@keyframes j{from{transform:scaleX(.01)}}
@media (prefers-reduced-motion:reduce){.m,.d,.b,.fl,.ta,.j{animation:none}}</style>
<defs><clipPath id="b"><rect x="${m}" y="${yb}" width="${L}" height="${hb}" rx="15"/></clipPath></defs>
<rect width="${W}" height="${H}" rx="24" fill="${fond}"/>
<text x="${m}" y="${mobile ? 69 : 60}" font-size="${mobile ? 20 : 15}" font-weight="700" letter-spacing="${mobile ? 2.4 : 2.6}" fill="${doux}">${fini ? 'FIN DE PARTIE' : `MANCHE ${s.manche} SUR 3`}${mobile ? '' : ` · ${xml(cas.objet.toUpperCase())}`} · CLIENT ${CLIENTS[cas.client].nom.toUpperCase()}</text>${pips}
${bulle}
${barre}
${bas}
</svg>
`;
}
