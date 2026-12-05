/* Every agent, what it is doing now, where, and its open work. For the characters, their panels and the Board.
 *
 * The agents are found, never listed: a definition in the site's .claude/agents/<id>.md, or a folder in the
 * vault's agents/<id>/ with a spec. A spec's `game:` says its home island.
 *
 * What each is doing comes from its own status file, agents/<id>/<id>-status.md on the vault's main, which it
 * rewrites at the end of every run (the rule is in the vault's agents/README.md; board.js reads it). Where it
 * is: a game its status names, else its home island. Its open PRs: the description ends "Agent: <id>". */
import { layerOf } from './layers.js';
import { OWNER, SITE, VAULT } from './github.js';
import { parseStatus } from './board.js';

const API = 'https://api.github.com';

export function front(md, k){ const m = new RegExp('^' + k + ':\\s*(.+)$', 'm').exec(md || ''); return m ? m[1].trim() : null; }
export function nameOf(id, spec){ const t = spec && front(spec, 'title'); if (t) return t.replace(/\s+spec$/i, '').trim();
  return id.split('-').map(w => /^\d/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ') + ' Agent'; }

// the agents: definitions on the site, folders in the vault, one each
export function registry(sitePaths, vaultPaths){
  const ids = new Set();
  for (const p of sitePaths) { const m = /^\.claude\/agents\/([a-z0-9-]+)\.md$/.exec(p); if (m) ids.add(m[1]); }
  for (const p of vaultPaths) { const m = /^agents\/([a-z0-9-]+)\//.exec(p); if (m) ids.add(m[1]); }
  const has = p => vaultPaths.includes(p) ? p : null;
  return [...ids].sort().map(id => ({ id, spec: has('agents/' + id + '/' + id + '-spec.md'), log: has('agents/' + id + '/' + id + '-log.md'),
    card: has('agents/' + id + '/' + id + '-status.md'), def: sitePaths.includes('.claude/agents/' + id + '.md') }))
    .filter(a => a.spec || a.def || a.log);   // a folder with none of them is a record, not an agent (the retired hub's)
}

const key = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// a game for a list of paths: the folders each game lives in, and the words its other files are named by
export function gamePrefixes(g){ const out = [];
  if (g.where && g.where !== '/') out.push(g.where.replace(/^\//, ''));
  for (const f of g.found || []) { const m = /^(functions\/.+\/)\[\[path\]\]\.js$/.exec(f); if (m) out.push(m[1]); }
  if (g.status === 'testers') out.push('functions/_' + g.id + '/');
  return out; }
export function locate(files, games){
  const n = {};
  for (const f of files) { const l = layerOf(f); if (!l) continue;
    const g = games.find(x => gamePrefixes(x).some(p => f.startsWith(p))) || games.find(x => x.id !== 'site' && key(f).includes(x.id) && x.id.length > 3);
    const at = (g ? g.id : 'site') + '|' + l; n[at] = (n[at] || 0) + 1; }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return best ? { game: best[0].split('|')[0], layer: best[0].split('|')[1], how: 'branch' } : null; }
export function named(text, games){ const t = key(text); if (!t) return null;
  const g = games.filter(x => x.status !== 'hub').sort((a, b) => key(b.name).length - key(a.name).length).find(x => t.includes(key(x.name)) || (x.id.length > 4 && t.includes(x.id)));
  return g ? { game: g.id, layer: null, how: 'named' } : null; }

async function gh(env, path, raw, token){
  const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + (token || env.SKY_GITHUB_TOKEN), 'User-Agent': 'runthe-gg-skyworld',
    Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('github ' + r.status);
  return raw ? r.text() : r.json(); }
export function githubAgents(env){ return {
  siteTree: async () => ((await gh(env, '/repos/' + OWNER + '/' + SITE + '/git/trees/main?recursive=1')) || { tree: [] }).tree.filter(e => e.type === 'blob').map(e => e.path),
  vaultTree: async () => ((await gh(env, '/repos/' + OWNER + '/' + VAULT + '/git/trees/main?recursive=1')) || { tree: [] }).tree.filter(e => e.type === 'blob').map(e => e.path),
  vaultFile: p => gh(env, '/repos/' + OWNER + '/' + VAULT + '/contents/' + p + '?ref=main', true),
  vaultFiles: paths => vaultFiles(env, paths),
  pulls: async () => (await gh(env, '/repos/' + OWNER + '/' + SITE + '/pulls?state=open&per_page=50')) || [],
  checks: async sha => { const r = await gh(env, '/repos/' + OWNER + '/' + SITE + '/commits/' + sha + '/check-runs?per_page=50'); return (r && r.check_runs) || []; },
  pull: n => gh(env, '/repos/' + OWNER + '/' + SITE + '/pulls/' + n)
}; }

// many vault files in one request (GraphQL), so a dozen specs and status files cost one subrequest, not two dozen
async function vaultFiles(env, paths){
  if (!paths.length) return {};
  const q = 'query{repository(owner:' + JSON.stringify(OWNER) + ',name:' + JSON.stringify(VAULT) + '){' +
    paths.map((p, i) => 'f' + i + ':object(expression:' + JSON.stringify('main:' + p) + '){...on Blob{text}}').join(' ') + '}}';
  const r = await fetch(API + '/graphql', { method: 'POST', body: JSON.stringify({ query: q }), headers: { Authorization: 'Bearer ' + env.SKY_GITHUB_TOKEN,
    'User-Agent': 'runthe-gg-skyworld', 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error('github graphql ' + r.status);
  const repo = ((await r.json()).data || {}).repository || {}, out = {};
  paths.forEach((p, i) => { const o = repo['f' + i]; out[p] = o && typeof o.text === 'string' ? o.text : null; });
  return out; }

function verdict(runs){ if (!runs.length) return 'none'; if (runs.some(r => r.status !== 'completed')) return 'running';
  if (runs.some(r => ['failure', 'timed_out', 'cancelled', 'action_required'].includes(r.conclusion))) return 'fail'; return 'pass'; }

/* src: the GitHub reader (githubAgents in production, a fixture in the tests). games: the world's games.
   The calls: two trees, one request for every spec and status file, the open PRs, one check list per agent PR,
   and one more for a green PR (is it clean). About fifteen with a dozen agents. */
const FRESH = 24 * 36e5;   // a status written in the last day counts as at work
export async function readAgents(src, games, opt = {}){
  const now = opt.now || Date.now();
  const [sitePaths, vaultPaths] = await Promise.all([src.siteTree(), src.vaultTree()]);
  const reg = registry(sitePaths, vaultPaths), pulls = await src.pulls(), out = [];
  const want = reg.flatMap(a => [a.spec, a.card, a.log].filter(Boolean));
  const files = src.vaultFiles ? await src.vaultFiles(want) : Object.fromEntries(await Promise.all(want.map(async p => [p, await src.vaultFile(p)])));
  const gameKey = s => { const k = key(s); const g = games.find(x => x.id === k || key(x.name) === k); return g ? g.id : null; };
  for (const a of reg) {
    const spec = a.spec ? files[a.spec] : null, game = spec && front(spec, 'game');
    const own = games.find(x => x.id === key(a.id));   // an agent named for a place lives there (Marketing)
    // with no spec to say, an agent named for a game is that game's (shut-the-door-ui is Shut The Door's)
    const prefix = !game && games.filter(x => x.status !== 'hub').find(x => [x.id, key(x.name)].some(k => k.length > 3 && key(a.id).startsWith(k)));
    const home = own ? own.id : game && !['all', 'platform'].includes(game) ? (gameKey(game) || 'site') : prefix ? prefix.id : 'site';
    const card = a.card ? parseStatus(files[a.card]) : null;
    const at = (card && card.now && home === 'site' && named(card.now, games)) || { game: home, layer: null, how: 'home' };
    const mine = pulls.filter(p => new RegExp('^Agent:\\s*' + a.id + '\\s*$', 'mi').test(p.body || ''));
    const prs = [];
    for (const p of mine.slice(0, 4)) { const checks = verdict(await src.checks(p.head.sha));
      // ready to merge: checks green, not a draft, and GitHub says it merges cleanly (one more call, only for a green PR)
      const full = checks === 'pass' && !p.draft && src.pull ? await src.pull(p.number) : null;
      prs.push({ n: p.number, title: p.title, url: p.html_url, checks, sha: p.head.sha, ready: !!(full && full.mergeable_state === 'clean'), conflict: !!(full && full.mergeable_state === 'dirty') }); }
    // the character's state, from its status: waiting on the owner, at work (written in the last day), or resting
    const fresh = card && card.asOf && now - Date.parse(card.asOf) < FRESH;
    const chat = card ? { state: card.needs.length ? 'blocked' : fresh ? 'working' : 'idle', summary: card.now || '', ask: card.needs.join('\n') || null,
      updated: card.asOf, since: card.asOf, link: card.chat } : null;
    out.push({ id: a.id, name: nameOf(a.id, spec), summary: (spec && front(spec, 'summary')) || '', home, specGame: game || null, at, prs, card, chat, last: a.log ? lastRun(files[a.log]) : null });
  }
  return { asOf: new Date(now).toISOString(), agents: out, builders: [] };
}

/* an agent's newest run from its log, for the Board while it has no status file yet. Logs are newest first, in
 * one of two shapes: a list ("- 2026-12-03 · what happened") or a table ("| 2026-11-13 | brief | PR | outcome |"). */
export function lastRun(md){
  for (const l of String(md || '').split('\n')) {
    let m = /^- (\d{4}-\d{2}-\d{2})\s*[·:,]?\s*(.+)$/.exec(l), date, text;
    if (m) { date = m[1]; text = m[2]; }
    else if ((m = /^\|\s*(\d{4}-\d{2}-\d{2})\s*\|(.+)\|\s*$/.exec(l))) { date = m[1]; text = m[2].split('|').map(c => c.trim()).filter(Boolean).join(' · '); }
    else continue;
    text = text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
    return { date, text: text.length > 400 ? text.slice(0, 399).trimEnd() + '...' : text };
  }
  return null;
}

// the last few runs from an agent's log: its lines that start "- "
export function lastRuns(md, n = 5){ return String(md || '').split('\n').filter(l => /^- /.test(l)).slice(0, n).map(l => l.slice(2).trim()); }
