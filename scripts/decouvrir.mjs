// Repère les nouveaux dépôts publics du compte et les ajoute à profil.json, avec leur fiche et leur image.
//   node scripts/decouvrir.mjs
//   node scripts/decouvrir.mjs --liste depots.json    liste locale à la place de l'API (essais)
// Tout vient du dépôt lui-même : description GitHub, build.config.json, README, image de partage.
// Un fichier .github/profil.json dans le dépôt permet d'imposer un champ, ou de refuser l'ajout : { "profil": false }.
// Suit aussi les dépôts renommés, masque ceux qui ne sont plus publics et contrôle les démonstrations.
// Aucune dépendance : Node 20 ou plus et git.
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COULEUR, demoRepond, hasard } from './outils.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (f, defaut) => (existsSync(join(ROOT, f)) ? JSON.parse(readFileSync(join(ROOT, f), 'utf8')) : defaut);
const ecrire = (f, d) => writeFileSync(join(ROOT, f), JSON.stringify(d, null, 2) + '\n');
const P = lire('profil.json'), D = lire('donnees/depots.json', { ids: {}, masques: [] }), A = lire('donnees/activite.json', null);
const compte = P.identite.compte, aujourdhui = new Date().toISOString().slice(0, 10);
const PAGES = `https://${compte.toLowerCase()}.github.io/`;
const NOM_SUR = /^[A-Za-z0-9._-]+$/;
const avantP = JSON.stringify(P), avantD = JSON.stringify(D);

/* ---------- Liste des dépôts publics ---------- */

async function lister() {
  const i = process.argv.indexOf('--liste');
  if (i > 0) return JSON.parse(readFileSync(process.argv[i + 1], 'utf8'));
  const tout = [];
  for (let page = 1; page < 20; page++) {
    const r = await fetch(`https://api.github.com/users/${compte}/repos?type=owner&per_page=100&page=${page}`, {
      headers: { accept: 'application/vnd.github+json', ...(process.env.GH_TOKEN ? { authorization: `Bearer ${process.env.GH_TOKEN}` } : {}) },
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(`API GitHub : ${r.status}`);
    const lot = await r.json();
    tout.push(...lot);
    if (lot.length < 100) return tout;
  }
  return tout;
}

/* ---------- Fiche d'un dépôt ---------- */

const minuscules = (s) => s.toLocaleLowerCase('fr');
const nettoyer = (s) => String(s ?? '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>]|<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

/** Une phrase de 110 caractères au plus, coupée à la fin d'une idée plutôt qu'au milieu d'un mot. */
export function phrase(texte, max = 110) {
  const t = nettoyer(texte);
  if (t.length <= max) return t;
  const debut = t.slice(0, max);
  const point = Math.max(debut.lastIndexOf('. '), debut.lastIndexOf('! '), debut.lastIndexOf('? '));
  if (point > 30) return debut.slice(0, point + 1);
  const pause = Math.max(debut.lastIndexOf(', '), debut.lastIndexOf(' : '), debut.lastIndexOf(' — '), debut.lastIndexOf(' ('));
  if (pause > 45) {
    // Jamais de parenthèse laissée ouverte.
    const coupe = debut.slice(0, pause), ouverte = coupe.lastIndexOf('(');
    return `${(ouverte > coupe.lastIndexOf(')') && ouverte > 30 ? coupe.slice(0, ouverte) : coupe).trim()}.`;
  }
  return `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

/** Section dont les mots-clés reviennent le plus dans la présentation du projet ; à défaut, la section « par_defaut ». */
export function classer(texte, sections) {
  const t = minuscules(texte);
  const notes = sections.map((s) => (s.mots ?? []).filter((m) => new RegExp(`(?<![\\p{L}\\p{N}])${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(t)).length * (s.poids ?? 1));
  const max = Math.max(...notes);
  return max > 0 ? sections[notes.indexOf(max)] : sections.find((s) => s.par_defaut) ?? sections[0];
}

const TEINTES = ['#4C8DFF', '#FF6B35', '#1BA3AB', '#8B5CF6', '#E3B341', '#E0457B', '#35B67A', '#3FB8D8', '#D9822B', '#6C7BFF'];
const couleurLibre = (id) => {
  const prises = new Set(Object.values(P.projets).map((p) => p.couleur.toUpperCase()));
  const libres = TEINTES.filter((c) => !prises.has(c));
  const choix = libres.length ? libres : TEINTES;
  return choix[Math.floor(hasard([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))() * choix.length)];
};

/** Image acceptée seulement si son en-tête est bien celui d'une image du format et de la forme attendus. */
function image(octets) {
  if (!octets || octets.length > 3_000_000) return null;
  if (octets.length > 24 && octets.readUInt32BE(0) === 0x89504e47) {
    const ratio = octets.readUInt32BE(16) / octets.readUInt32BE(20);
    return ratio > 1.6 && ratio < 2.3 ? 'png' : null;
  }
  if (octets.length > 3 && octets.readUInt16BE(0) === 0xffd8) return 'jpg';
  if (octets.length > 12 && octets.toString('latin1', 0, 4) === 'RIFF' && octets.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function fiche(depot, tmp) {
  const dest = join(tmp, depot.name);
  const source = depot.clone ?? `https://github.com/${compte}/${depot.name}.git`;
  execFileSync('git', ['clone', '--quiet', '--bare', '--depth', '1', '--filter=blob:none', '--single-branch', source, dest], { stdio: 'ignore', timeout: 120_000 });
  // Un dépôt créé mais encore vide attend son premier envoi.
  try { execFileSync('git', ['-C', dest, 'rev-parse', '--verify', '--quiet', 'HEAD^{commit}'], { stdio: 'ignore' }); } catch { return { attente: 'dépôt encore vide' }; }
  const fichier = (chemin) => { try { return execFileSync('git', ['-C', dest, 'show', `HEAD:${chemin}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 8e6, timeout: 60_000 }); } catch { return null; } };
  const json = (chemin) => { try { return JSON.parse(fichier(chemin)?.toString('utf8') ?? 'null'); } catch { return null; } };
  const readme = fichier('README.md')?.toString('utf8') ?? '';
  const impose = json('.github/profil.json') ?? {}, config = json('build.config.json') ?? {}, paquet = json('package.json') ?? {};
  if (impose.profil === false) return { refuse: 'le dépôt demande à ne pas figurer sur le profil' };

  const titre = nettoyer(readme.match(/^#\s+(.+)$/m)?.[1]);
  const accroche = readme.split('\n').map((l) => l.trim()).find((l) => /^[\p{L}«*"]/u.test(l) && !/^\*?\*?(EN|Démo)/.test(l) && l.length > 40);
  const ligne = phrase(impose.ligne || depot.description || config.card?.tagline || accroche || titre.split(' — ')[1]).replace(/^\p{Ll}/u, (l) => l.toLocaleUpperCase('fr'));
  if (!ligne) return { attente: 'ni description ni README' };

  const langages = depot.language && !/^(HTML|CSS|Shell)$/.test(depot.language) ? [depot.language] : fichier('tsconfig.json') ? ['TypeScript'] : fichier('package.json') ? ['JavaScript'] : [];
  const deps = { ...paquet.dependencies, ...paquet.devDependencies };
  const connus = { react: 'React', next: 'Next.js', three: 'Three.js', expo: 'Expo', vue: 'Vue', svelte: 'Svelte', '@playwright/test': 'Playwright', playwright: 'Playwright' };
  const tech = [...new Set([...langages, ...Object.keys(connus).filter((k) => deps[k]).map((k) => connus[k])])].slice(0, 4);
  const presentation = [config.card?.kicker, config.card?.tagline, depot.description, titre, impose.ligne].filter(Boolean).join(' · ');
  const section = P.sections.find((s) => s.titre === impose.section) ?? classer(presentation, P.sections);
  const accent = [impose.couleur, config.card?.accent].find((c) => COULEUR.test(c ?? ''));

  const images = {};
  for (const c of ['docs/captures/carte-sociale.png', 'docs/captures/carte-sociale.jpg']) { const o = fichier(c), f = image(o); if (f && f !== 'webp') { images[f] = o; break; } }
  const animee = fichier('docs/captures/carte-animee.webp');
  if (image(animee) === 'webp' && animee.length < 1_500_000) images.webp = animee;

  return { section, images, projet: {
    nom: nettoyer(impose.nom || config.name || titre.split(' — ')[0].replace(/\s+v?\d+(\.\d+)+$/, '') || depot.name).slice(0, 24).trim(),
    depot: depot.name,
    demo: String(depot.homepage ?? '').startsWith(PAGES) ? depot.homepage : `${PAGES}${depot.name}/`,
    couleur: accent, sigle: /^.{1,3}$/u.test(impose.sigle ?? '') ? impose.sigle : undefined, ligne,
    tech: Array.isArray(impose.tech) ? impose.tech.slice(0, 4).map(nettoyer) : tech.length ? tech : [depot.language ?? 'Web'],
  } };
}

/* ---------- Passage ---------- */

let complet = process.env.GITHUB_EVENT_NAME !== 'schedule' || !A || A.genere_le < aujourdhui;
const bilan = [], ajoutes = [];
let depots = null;
try {
  depots = (await lister()).filter((d) => NOM_SUR.test(d.name) && !d.private);
  if (depots.length < Object.keys(P.projets).length / 2) throw new Error(`liste incomplète (${depots.length} dépôts)`);
} catch (e) {
  // Une panne ne doit rien ajouter ni rien masquer.
  depots = null;
  console.log(`::warning::Découverte impossible : ${e.message}`);
}

if (depots) {
  const parId = new Map(depots.map((d) => [d.id, d])), parNom = new Map(depots.map((d) => [minuscules(d.name), d]));

  // Dépôts déjà connus : renommés, ou retirés du public.
  for (const [id, p] of Object.entries(P.projets)) {
    const d = parNom.get(minuscules(p.depot)) ?? parId.get(D.ids[id]);
    if (!d) continue;
    D.ids[id] = d.id;
    if (d.name !== p.depot) {
      bilan.push(`${p.nom} : dépôt renommé ${p.depot} → ${d.name}`);
      if (p.demo) p.demo = p.demo.replace(`/${p.depot}/`, `/${d.name}/`);
      p.depot = d.name;
    }
  }
  const visible = (p) => { const d = parNom.get(minuscules(p.depot)); return Boolean(d) && !d.archived; };
  const masques = Object.keys(P.projets).filter((id) => !visible(P.projets[id]));
  for (const id of masques) if (!D.masques.includes(id)) bilan.push(`${P.projets[id].nom} : plus public ou archivé, masqué`);
  for (const id of D.masques) if (P.projets[id] && !masques.includes(id)) bilan.push(`${P.projets[id].nom} : de nouveau public, affiché`);
  D.masques = masques;

  // Nouveaux dépôts, et fiches encore automatiques relues lors du passage quotidien.
  const connus = new Map(Object.entries(P.projets).map(([id, p]) => [minuscules(p.depot), id]));
  const ignores = new Set([compte, ...(P.decouverte?.ignorer ?? [])].map(minuscules));
  const tmp = mkdtempSync(join(tmpdir(), 'decouvrir-'));
  try {
    for (const d of depots) {
      const existant = connus.get(minuscules(d.name));
      if (d.fork || d.archived || ignores.has(minuscules(d.name))) continue;
      if (existant && !(P.projets[existant].auto && complet)) continue;
      let f;
      try { f = fiche(d, tmp); } catch { f = { attente: 'dépôt vide ou illisible' }; }
      if (f.refuse || f.attente) { if (!existant) bilan.push(`${d.name} : en attente (${f.refuse ?? f.attente})`); continue; }
      let id = existant ?? minuscules(d.name).normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!existant && P.projets[id]) id = `${id}-${d.id}`;
      const avant = P.projets[id];
      P.projets[id] = { ...f.projet, couleur: f.projet.couleur ?? avant?.couleur ?? couleurLibre(id), ajoute_le: avant?.ajoute_le ?? aujourdhui, auto: true };
      for (const [ext, octets] of Object.entries(f.images)) writeFileSync(join(ROOT, 'assets', 'cartes', `${id}.${ext}`), octets);
      D.ids[id] = d.id;
      if (!existant) {
        f.section.projets.push(id);
        ajoutes.push(f.projet.nom);
        bilan.push(`${f.projet.nom} : ajouté dans « ${f.section.titre} »`);
      }
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

// Démonstrations : le lien « Essayer » suit leur état sans attendre le relevé quotidien.
let demosChangees = false;
if (A?.demos && !complet) for (const [id, p] of Object.entries(P.projets)) {
  if (!p.demo) continue;
  const r = await demoRepond(p.demo);
  if (r !== null && r !== A.demos[id]) { A.demos[id] = r; demosChangees = true; bilan.push(`${p.nom} : démonstration ${r ? 'en ligne' : 'hors ligne'}`); }
}

if (JSON.stringify(P) !== avantP) { ecrire('profil.json', P); complet = true; }
if (JSON.stringify(D) !== avantD) ecrire('donnees/depots.json', D);
if (demosChangees) ecrire('donnees/activite.json', A);
const texte = bilan.length ? bilan.map((l) => `- ${l}`).join('\n') : '- Rien de nouveau.';
console.log(texte);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Découverte\n\n${texte}\n`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `complet=${complet}\nmessage=${ajoutes.length ? `Nouveau projet : ${ajoutes.join(', ')}` : `Profil régénéré : ${aujourdhui}`}\n`);
