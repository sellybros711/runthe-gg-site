/* The Board: the owner's one page for what every agent is doing, what waits on the owner, and what is left
 * before each unreleased game launches. Admins only (api.js).
 *
 * Each agent writes agents/<id>/<id>-status.md in the vault at the end of every run (the rule and the shape
 * are in the vault's agents/README.md, "Your status for the Board"). parseStatus reads one; boardOf sorts
 * every agent and game into the Board's sections:
 *
 *   needs        every "Needs you" line, every agent PR ready to merge, failing or conflicted
 *   live         the games on the home page, with their agents and PRs
 *   unreleased   every other game, with what is left before launch
 *   website, business, marketing   the agents that are no one game's
 *
 * Nothing here is typed by hand: the games come from discover.js and the agents from agents.js. */

export const STALE_DAYS = 5;   // a status older than this is shown greyed, as "no update in N days"

function front(md){ const m = /^---\n([\s\S]*?)\n---/.exec(md || ''); const o = {};
  if (m) for (const l of m[1].split('\n')) { const k = /^([a-z_]+):\s*(.*)$/.exec(l); if (k) o[k[1]] = k[2].trim(); }
  return o; }
const NOTHING = /^(nothing|none|no|n\/a|-)\.?$/i;
const clip = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s;

// one status file: its header (as_of, chat, board) and its sections, by heading
export function parseStatus(md){
  if (!md) return null;
  const fm = front(md), body = String(md).replace(/^---\n[\s\S]*?\n---\n?/, ''), sec = {};
  let cur = null;
  for (const l of body.split('\n')) { const h = /^##\s+(.+?)\s*$/.exec(l); if (h) { cur = h[1].toLowerCase(); sec[cur] = []; continue; } if (cur) sec[cur].push(l); }
  const text = k => { const v = (sec[k] || []).join('\n').trim(); return v && !NOTHING.test(v) ? clip(v, 600) : ''; };
  const items = k => (sec[k] || []).map(l => /^\s*[-*]\s+(.*)$/.exec(l)).filter(Boolean).map(m => m[1].trim()).filter(t => t && !NOTHING.test(t));
  const launch = sec['to launch'] ? (sec['to launch'] || []).map(l => /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(l)).filter(Boolean).map(m => ({ done: m[1] !== ' ', text: clip(m[2].trim(), 200) })) : null;
  const needsText = text('needs you');
  const asOf = /^\d{4}-\d{2}-\d{2}/.test(fm.as_of || '') ? fm.as_of : (/^\d{4}-\d{2}-\d{2}$/.test(fm.updated || '') ? fm.updated : null);
  return {
    asOf: asOf && !isNaN(Date.parse(asOf)) ? new Date(Date.parse(asOf)).toISOString() : null,
    chat: /^https:\/\/claude\.ai\/code\/[A-Za-z0-9_-]+$/.test(fm.chat || '') ? fm.chat : null,
    board: ['website', 'business', 'marketing'].includes(fm.board) ? fm.board : null,
    now: text('now'), next: text('next'), blocked: text('blocked by'),
    // a "Needs you" written as a list is one decision a line; written as a sentence, it is one
    needs: (items('needs you').length ? items('needs you') : needsText ? [needsText] : []).map(t => clip(t, 600)),
    launch
  };
}

// which section an agent that is no one game's belongs in: its status's `board:`, else its name
function deskOf(a){
  if (a.card && a.card.board) return a.card.board;
  if (a.home === 'marketing' || /market|ads?$|^ads|social/.test(a.id)) return 'marketing';
  if (/store|stripe|pay|advisor|business|revenue/.test(a.id)) return 'business';
  return 'website';
}

/* games: the world's games (discover.js). agents: readAgents().agents. now: for "days since". */
export function boardOf(games, agents, now = Date.now()){
  const days = iso => iso ? Math.floor((now - Date.parse(iso)) / 864e5) : null;
  const card = a => ({ id: a.id, name: a.name, chat: (a.card && a.card.chat) || null, asOf: a.card ? a.card.asOf : null,
    age: a.card ? days(a.card.asOf) : null, stale: !a.card || !a.card.asOf || days(a.card.asOf) >= STALE_DAYS,
    now: a.card ? a.card.now : '', next: a.card ? a.card.next : '', blocked: a.card ? a.card.blocked : '',
    needs: a.card ? a.card.needs : [], launch: a.card ? a.card.launch : null, prs: a.prs || [],
    last: a.last || null, lastAge: a.last ? days(a.last.date) : null });   // its newest log line, shown until it writes a status
  const byGame = {}, desks = { website: [], business: [], marketing: [] }, needs = [];
  const gameOf = id => games.find(g => g.id === id);
  for (const a of agents) {
    const g = gameOf(a.home);
    if (g && g.status !== 'hub') (byGame[g.id] = byGame[g.id] || []).push(card(a));
    else desks[deskOf(a)].push(card(a));
    const where = g && g.status !== 'hub' ? g.name : null, c = card(a);
    for (const t of c.needs) needs.push({ kind: 'decision', agent: a.id, agentName: a.name, where, text: t, chat: c.chat, asOf: c.asOf, stale: c.stale });
    for (const r of c.prs) {
      if (r.ready) needs.push({ kind: 'merge', agent: a.id, agentName: a.name, where, text: '#' + r.n + ' ' + r.title + ' is green and ready to merge.', pr: r, chat: c.chat });
      else if (r.checks === 'fail') needs.push({ kind: 'failing', agent: a.id, agentName: a.name, where, text: '#' + r.n + ' ' + r.title + ' has failing checks.', pr: r, chat: c.chat });
      else if (r.conflict) needs.push({ kind: 'conflict', agent: a.id, agentName: a.name, where, text: '#' + r.n + ' ' + r.title + ' has a merge conflict.', pr: r, chat: c.chat });
    }
  }
  const gameCard = g => { const ag = (byGame[g.id] || []).sort((x, y) => x.name.localeCompare(y.name));
    const steps = ag.flatMap(x => x.launch || []), done = steps.filter(s => s.done).length;
    return { id: g.id, name: g.name, status: g.status, where: g.where || null, note: g.note || '', agents: ag,
      launch: g.status === 'live' ? null : { steps, done, total: steps.length } }; };
  const rank = { testers: 0, unlisted: 1, dev: 2 };
  const real = games.filter(g => g.status !== 'hub');
  const order = { decision: 0, failing: 1, conflict: 2, merge: 3 };
  needs.sort((x, y) => (order[x.kind] - order[y.kind]) || (!x.where - !y.where) || (x.where || '').localeCompare(y.where || ''));   // games first, then the desks
  for (const k in desks) desks[k].sort((x, y) => x.name.localeCompare(y.name));
  return {
    needs,
    live: real.filter(g => g.status === 'live').map(gameCard).sort((x, y) => x.name.localeCompare(y.name)),
    unreleased: real.filter(g => g.status !== 'live').map(gameCard)
      .sort((x, y) => (rank[x.status] - rank[y.status]) || (y.launch.total ? y.launch.done / y.launch.total : 0) - (x.launch.total ? x.launch.done / x.launch.total : 0) || x.name.localeCompare(y.name)),
    ...desks
  };
}
