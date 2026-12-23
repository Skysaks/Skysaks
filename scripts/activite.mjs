// Mesure l'activité récente des dépôts listés dans profil.json et l'écrit dans donnees/activite.json.
//   node scripts/activite.mjs
// Clone chaque dépôt public sans le contenu des fichiers (historique seul), compte les commits
// humains (fusions et robots exclus) et retient la date du dernier commit de chaque projet.
// Aucune adresse e-mail ni aucun nom d'auteur n'est enregistré : seulement des dates et des totaux.
// Relève aussi les prochains matchs calculés par Lambda 90 et vérifie que chaque démonstration répond :
// une démo hors ligne n'est plus proposée sur le profil, et revient seule dès qu'elle répond.
// Aucune dépendance : Node 20 ou plus et git.
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = JSON.parse(readFileSync(join(ROOT, 'profil.json'), 'utf8'));
const JOUR = 86_400_000;
const SEMAINES = 12;
const ROBOT = /bot\b|\[bot\]|^github-actions|^dependabot/i;
// Robots propres à un projet (mises à jour de données planifiées) : signalés comme « données vivantes ».
const OUTILLAGE = /dependabot|github-actions|renovate/i;

const maintenant = new Date();
const aujourdhui = maintenant.toISOString().slice(0, 10);
const fin = Date.parse(`${aujourdhui}T23:59:59Z`);
const debut = fin - SEMAINES * 7 * JOUR;

const tmp = mkdtempSync(join(tmpdir(), 'activite-'));
const semaines = Array(SEMAINES).fill(0);
const parJour = Array.from({ length: SEMAINES * 7 }, () => ({}));
const derniers = [];
let lambda = null;
const vivants = [];
let commits30 = 0;
const actifs30 = new Set();
let lus = 0;

try {
  for (const [id, p] of Object.entries(P.projets)) {
    if (!/^[A-Za-z0-9._-]+$/.test(p.depot)) { console.warn(`! ${id} : nom de dépôt refusé`); continue; }
    const dest = join(tmp, id);
    try {
      execFileSync('git', ['clone', '--quiet', '--bare', '--filter=blob:none', '--single-branch',
        `https://github.com/${P.identite.compte}/${p.depot}.git`, dest], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 120_000 });
    } catch (e) {
      console.warn(`! ${id} : clonage impossible (${String(e.stderr ?? e.message).trim().split('\n')[0]})`);
      continue;
    }
    const log = execFileSync('git', ['-C', dest, 'log', '--no-merges', '--format=%an%x09%aI', '-n', '2000'], { encoding: 'utf8' });
    let dernier = null, auto = null;
    for (const ligne of log.split('\n')) {
      const [auteur, date] = ligne.split('\t');
      if (!date) continue;
      if (ROBOT.test(auteur)) {
        if (!auto && !OUTILLAGE.test(auteur)) auto = Date.parse(date);
        continue;
      }
      const t = Date.parse(date);
      if (!dernier) dernier = t;
      if (t < debut || t > fin) continue;
      const age = fin - t;
      semaines[SEMAINES - 1 - Math.floor(age / (7 * JOUR))]++;
      const j = parJour[SEMAINES * 7 - 1 - Math.floor(age / JOUR)];
      j[id] = (j[id] ?? 0) + 1;
      if (age < 30 * JOUR) { commits30++; actifs30.add(id); }
    }
    if (dernier) derniers.push({ id, date: new Date(dernier).toISOString().slice(0, 10) });
    if (auto && fin - auto < 7 * JOUR) vivants.push({ id, date: new Date(auto).toISOString().slice(0, 10) });
    if (id === 'lambda90') lambda = lireLambda(dest);
    lus++;
    console.log(`✓ ${id}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

if (lus === 0) {
  console.error('Aucun dépôt lu : activite.json laissé tel quel.');
  process.exit(1);
}

/** Prochains matchs et précision mesurée, lus dans le dépôt public de Lambda 90. Tout est revalidé : ce sont des données externes. */
function lireLambda(depot) {
  try {
    const d = JSON.parse(execFileSync('git', ['-C', depot, 'show', 'HEAD:out/engine3_out.json'], { encoding: 'utf8', maxBuffer: 64e6, timeout: 60_000 }));
    const nom = (s) => String(s ?? '').replace(/[^\p{L}\p{N} .'’&-]/gu, '').slice(0, 22);
    const matchs = d.fixtures.filter((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.date) && m.date >= aujourdhui && /^[a-z]{2}\.\d$/.test(m.league)
        && Array.isArray(m.ens) && m.ens.length === 3 && m.ens.every((v) => v > 0 && v < 1) && Math.abs(m.ens.reduce((a, b) => a + b, 0) - 1) < 0.02)
      .map((m) => ({ ligue: m.league, date: m.date, dom: nom(m.xn?.[0] ?? m.home), ext: nom(m.xn?.[1] ?? m.away), p: m.ens.map((v) => Math.round(v * 1000) / 1000) }));
    return { matchs, mesure: { n: Math.round(Number(d.summary.all.n)) } };
  } catch (e) {
    console.warn(`! lambda90 : prochains matchs illisibles (${String(e.message).split('\n')[0]})`);
    return null;
  }
}

/** true : répond ; false : erreur du serveur (404…) ; null : réseau indisponible, on garde le dernier état connu. */
async function demoRepond(url) {
  if (!/^https:\/\/skysaks\.github\.io\//.test(url)) return null;
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15_000) });
    if (r.ok) return true;
    return r.status === 404 ? false : null;
  } catch { return null; }
}
const fichier = join(ROOT, 'donnees', 'activite.json');
const avant = existsSync(fichier) ? JSON.parse(readFileSync(fichier, 'utf8')) : {};
const demos = {};
for (const [id, p] of Object.entries(P.projets)) if (p.demo) demos[id] = (await demoRepond(p.demo)) ?? avant.demos?.[id] ?? true;

derniers.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
const sortie = {
  genere_le: aujourdhui,
  commits_30j: commits30,
  depots_actifs_30j: actifs30.size,
  semaines,
  jours: parJour.map((j) => { const [t] = Object.entries(j).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); return t ? { n: Object.values(j).reduce((a, b) => a + b, 0), projet: t[0] } : { n: 0 }; }),
  derniers,
  vivants,
  demos,
  lambda: lambda ?? avant.lambda ?? null,
};
mkdirSync(join(ROOT, 'donnees'), { recursive: true });
writeFileSync(fichier, JSON.stringify(sortie, null, 2) + '\n');
console.log(`✓ donnees/activite.json — ${commits30} commits sur 30 jours, ${actifs30.size} dépôts actifs`);
