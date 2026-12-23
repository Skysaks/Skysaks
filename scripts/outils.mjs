// Outils communs aux générateurs d'images : échappement, couleurs, dates, hasard reproductible.
export const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const JOUR = 86_400_000;
export const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const dateFr = (iso) => { const [a, m, j] = iso.split('-').map(Number); return `${j} ${MOIS[m - 1]} ${a}`; };
export const jourFr = (iso) => { const [, m, j] = iso.split('-').map(Number); return `${JOURS[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${j} ${MOIS[m - 1]}`; };
export const joursEntre = (de, a) => Math.round((Date.parse(a) - Date.parse(de)) / JOUR);
export const numeroJour = (iso) => Math.floor(Date.parse(iso) / JOUR);

export const POLICE = 'text{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Inter,Helvetica,Arial,sans-serif}';
export const palette = (sombre) => ({
  fond: sombre ? '#0A0C10' : '#F6F6F3',
  carte: sombre ? '#0F1217' : '#FFFFFF',
  encre: sombre ? '#F3F5F7' : '#0B0D10',
  doux: sombre ? '#9AA3AE' : '#5B6470',
  trait: sombre ? 'rgba(255,255,255,.08)' : 'rgba(10,12,16,.08)',
});

const rvb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const luminance = (h) => { const [r, g, b] = rvb(h).map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Mélange deux couleurs : t = 0 donne a, t = 1 donne b. */
export const melange = (a, b, t) => { const [x, y] = [rvb(a), rvb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * t)); };
/** Couleur de texte lisible sur une pastille de la couleur du projet. */
export const surCouleur = (h) => (luminance(h) > 0.36 ? '#0B0D10' : '#FFFFFF');
/** Couleur du projet assombrie ou éclaircie jusqu'à un contraste de 4,5 sur le fond. */
export function lisible(couleur, fond) {
  const lf = luminance(fond), vers = lf > 0.4 ? '#000000' : '#FFFFFF';
  for (let t = 0; t <= 1; t += 0.04) {
    const c = melange(couleur, vers, t), l = luminance(c);
    if ((Math.max(l, lf) + 0.05) / (Math.min(l, lf) + 0.05) >= 4.5) return c;
  }
  return vers;
}

/** Générateur pseudo-aléatoire : même graine, mêmes images. */
export function hasard(graine) {
  let s = (graine >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const COULEUR = /^#[0-9a-f]{6}$/i;

/** true : répond ; false : erreur du serveur (404…) ; null : réseau indisponible, on garde le dernier état connu. */
export async function demoRepond(url) {
  if (!/^https:\/\/skysaks\.github\.io\//.test(url)) return null;
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15_000) });
    if (r.ok) return true;
    return r.status === 404 ? false : null;
  } catch { return null; }
}
