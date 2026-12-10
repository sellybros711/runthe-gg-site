/* The Board: an agent's status file read, and every agent and game sorted into its section. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStatus, boardOf } from '../board.js';

const MD = (head, body) => '---\ntitle: x\ngame: hoops\narea: agent\nstatus: current\nupdated: 2026-12-04\n' + head + '---\n\n# x\n\n' + body;

test('a status file: its header and its sections, with "Nothing." read as nothing', () => {
  const s = parseStatus(MD('as_of: 2026-12-04T14:05Z\nchat: https://claude.ai/code/session_01Ab\n',
    '## Now\nCareer mode.\n\n## Next\nThe menu.\n\n## Needs you\n- Old menu or new?\n- Merge #12\n\n## Blocked by\nNothing.\n\n## To launch\n- [x] A season plays\n- [ ] The menu\n'));
  assert.equal(s.asOf, '2026-12-04T14:05:00.000Z'); assert.equal(s.chat, 'https://claude.ai/code/session_01Ab');
  assert.equal(s.now, 'Career mode.'); assert.equal(s.next, 'The menu.'); assert.equal(s.blocked, '');
  assert.deepEqual(s.needs, ['Old menu or new?', 'Merge #12']);
  assert.deepEqual(s.launch, [{ done: true, text: 'A season plays' }, { done: false, text: 'The menu' }]);
  assert.deepEqual(parseStatus(MD('', '## Needs you\nNothing.\n')).needs, []);
  assert.deepEqual(parseStatus(MD('', '## Needs you\nPick a name for the mode.\n')).needs, ['Pick a name for the mode.'], 'a sentence is one decision');
  assert.equal(parseStatus(MD('chat: javascript:alert(1)\n', '')).chat, null, 'only a claude.ai chat link');
  assert.equal(parseStatus(MD('', '## Now\nx\n')).launch, null, 'no To launch section, no checklist');
  assert.equal(parseStatus(null), null);
});

const GAMES = [{ id: 'site', name: 'RunThe.GG', status: 'hub' }, { id: 'marketing', name: 'Marketing', status: 'hub' },
  { id: 'football', name: 'The Perfect Season', status: 'live' }, { id: 'hoops', name: 'Run The Floor', status: 'unlisted' },
  { id: 'lastshot', name: 'Last Shot', status: 'testers' }, { id: 'wrestling', name: 'Wrestling', status: 'unlisted' }];
const NOW = Date.parse('2026-12-04T16:00:00Z');
const agent = (id, home, card, prs = []) => ({ id, name: id + ' Agent', home, prs, card });
const card = (o = {}) => ({ asOf: '2026-12-04T14:00:00.000Z', chat: 'https://claude.ai/code/s1', board: null, now: 'x', next: '', blocked: '', needs: [], launch: null, ...o });

test('the Board: needs first, games by status, the rest by desk, and an old status greyed', () => {
  const b = boardOf(GAMES, [
    agent('perfect-season', 'football', card(), [{ n: 5, title: 'Bracket', checks: 'fail' }, { n: 6, title: 'Odds', checks: 'pass', ready: true }]),
    agent('run-the-floor', 'hoops', card({ needs: ['Old menu or new?'], launch: [{ done: true, text: 'a' }, { done: false, text: 'b' }] })),
    agent('last-shot', 'lastshot', card({ asOf: '2026-11-20T00:00:00.000Z', launch: [{ done: true, text: 'a' }, { done: true, text: 'b' }] })),
    agent('store', 'site', card({ needs: ['Paste the live key.'] })), agent('advisor', 'site', null),
    agent('marketing', 'marketing', card()), agent('ads', 'site', card()), agent('home-page', 'site', card()), agent('qa', 'site', card({ board: 'business' }))
  ], NOW);
  assert.deepEqual(b.needs.map(n => [n.kind, n.agent]), [['decision', 'run-the-floor'], ['decision', 'store'], ['failing', 'perfect-season'], ['merge', 'perfect-season']]);
  assert.deepEqual(b.live.map(g => g.id), ['football']);
  assert.deepEqual(b.unreleased.map(g => [g.id, g.launch.done, g.launch.total]), [['lastshot', 2, 2], ['hoops', 1, 2], ['wrestling', 0, 0]], 'testers, then unlisted by progress');
  assert.equal(b.unreleased[0].agents[0].stale, true, '14 days old'); assert.equal(b.unreleased[0].agents[0].age, 14);
  assert.deepEqual(b.unreleased[2].agents, [], 'a game with no agent still shows');
  assert.deepEqual(b.business.map(a => a.id), ['advisor', 'qa', 'store'], 'by name, and a status can move an agent');
  assert.deepEqual(b.marketing.map(a => a.id), ['ads', 'marketing']); assert.deepEqual(b.website.map(a => a.id), ['home-page']);
  assert.equal(b.business[0].stale, true, 'no status file yet is shown greyed');
});

import { lastRun } from '../agents.js';
test('lastRun: the newest entry of a list log or a table log, links and marks stripped', () => {
  assert.deepEqual(lastRun('---\ntitle: x\n---\n# Log\nNewest first.\n\n- 2026-12-03 · The owner\'s verdicts on [[2026-11-30-week]] · **merged**\n- 2026-11-30 · older'),
    { date: '2026-12-03', text: 'The owner\'s verdicts on 2026-11-30-week · merged' });
  assert.deepEqual(lastRun('- 2026-12-04: Site PR 1249 merged.'), { date: '2026-12-04', text: 'Site PR 1249 merged.' });
  assert.deepEqual(lastRun('| date | brief | PR | outcome |\n|---|---|---|---|\n| 2026-11-13 | The launch plan | site #988 | Approved. |\n| 2026-11-01 | old | - | - |'),
    { date: '2026-11-13', text: 'The launch plan · site #988 · Approved.' });
  assert.equal(lastRun('# nothing yet'), null);
  assert.equal(lastRun(null), null);
  assert.ok(lastRun('- 2026-12-01 · ' + 'x'.repeat(900)).text.length <= 402);
});
