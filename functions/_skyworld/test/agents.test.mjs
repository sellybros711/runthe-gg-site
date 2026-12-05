/* The agents (found, never listed), where each one is, its open PRs, and the task rules. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registry, nameOf, locate, named, readAgents, lastRuns } from '../agents.js';
import { handle } from '../api.js';

const GAMES = [
  { id: 'site', name: 'RunThe.GG', status: 'hub', where: '/' },
  { id: 'golf', name: 'Run The Tour', status: 'live', where: '/golf/', found: ['golf/CLAUDE.md'] },
  { id: 'hoops', name: 'Run The Floor', status: 'dev', where: '/hoops/', found: ['hoops/CLAUDE.md'] },
  { id: 'stumpire', name: 'Stumpire', status: 'testers', where: '/arcade/stumpire/', found: ['functions/arcade/stumpire/[[path]].js'] },
  { id: 'shutthedoor', name: 'Shut The Door', status: 'dev', where: null, found: ['vault games/shut-the-door'] }
];

test('agents come from the site and the vault, one each, named by their spec', () => {
  const reg = registry(['.claude/agents/golf-course.md', '.claude/agents/store.md', 'golf/x.js'],
    ['agents/golf-course/golf-course-spec.md', 'agents/golf-course/golf-course-log.md', 'agents/rosters/rosters-audit.md', 'agents/rosters/rosters-log.md', 'agents/hub/hub-waiting-on-owner.md', 'agents/README.md']);
  assert.deepEqual(reg.map(a => a.id), ['golf-course', 'rosters', 'store']);
  assert.equal(reg[0].spec, 'agents/golf-course/golf-course-spec.md'); assert.equal(reg[1].spec, null);
  assert.equal(nameOf('golf-course', '---\ntitle: Golf Course Agent spec\n---'), 'Golf Course Agent');
  assert.equal(nameOf('4th-and-what', null), '4th And What Agent');
});

test('where an agent is: the files its branch changes, else what its chat names', () => {
  assert.deepEqual(locate(['golf/putt/hole3d.js', 'golf/putt/render.js', 'golf/index.html'], GAMES), { game: 'golf', layer: 'art', how: 'branch' });
  assert.deepEqual(locate(['functions/_stumpire/game.js', 'functions/_stumpire/scoring.js'], GAMES), { game: 'stumpire', layer: 'engine', how: 'branch' });
  assert.equal(locate(['scripts/check-dashes.mjs'], GAMES).game, 'site');
  assert.equal(locate(['README.md'], GAMES), null);
  assert.deepEqual(named('Shut The Door game build', GAMES), { game: 'shutthedoor', layer: null, how: 'named' });
  assert.equal(named('Context', GAMES), null);
});

const STATUS = `---
title: Golf Course Agent status
game: golf
area: agent
status: current
updated: 2026-12-04
summary: x
supersedes: []
as_of: 2026-12-04T14:05Z
chat: https://claude.ai/code/session_01AbC
---

# Golf Course Agent status

## Now
The Winter Classic, week 2.

## Next
Nothing.

## Needs you
- Keep the snow holes or cut two?

## Blocked by
Nothing.
`;

test('readAgents: one batch of vault files, the status file, the place and the PRs by their Agent line', async () => {
  let batches = 0;
  const src = {
    siteTree: async () => ['.claude/agents/golf-course.md', '.claude/agents/qa.md'],
    vaultTree: async () => ['agents/golf-course/golf-course-spec.md', 'agents/golf-course/golf-course-status.md', 'agents/qa/qa-spec.md', 'agents/hub/hub-waiting-on-owner.md'],
    vaultFiles: async ps => { batches++; return Object.fromEntries(ps.map(p => [p, p.endsWith('-status.md') ? STATUS
      : p.includes('golf-course') ? '---\ntitle: Golf Course Agent spec\ngame: golf\nsummary: Holes.\n---' : '---\ntitle: QA Agent spec\ngame: all\n---'])); },
    pulls: async () => [{ number: 7, title: 'Holes', html_url: 'u7', head: { ref: 'claude/x', sha: 's7' }, body: 'Holes.\n\nAgent: golf-course\n' },
      { number: 8, title: 'QA fix', html_url: 'u8', head: { ref: 'claude/y', sha: 's8' }, body: 'Fixes.\n\nAgent: qa\n' },
      { number: 9, title: 'Other', html_url: 'u9', head: { ref: 'claude/z', sha: 's9' }, body: '' }],
    checks: async sha => sha === 's7' ? [{ status: 'completed', conclusion: 'success' }] : [{ status: 'in_progress' }],
    pull: async n => ({ mergeable_state: 'clean' })
  };
  const r = await readAgents(src, GAMES, { now: Date.parse('2026-12-04T16:00:00Z') });
  assert.equal(batches, 1, 'every spec and status in one request');
  assert.deepEqual(r.agents.map(a => a.id), ['golf-course', 'qa'], 'the hub folder is a record, not an agent');
  const gc = r.agents.find(a => a.id === 'golf-course'), qa = r.agents.find(a => a.id === 'qa');
  assert.equal(gc.name, 'Golf Course Agent'); assert.equal(gc.home, 'golf'); assert.deepEqual(gc.at, { game: 'golf', layer: null, how: 'home' });
  assert.equal(gc.card.now, 'The Winter Classic, week 2.'); assert.equal(gc.card.next, ''); assert.deepEqual(gc.card.needs, ['Keep the snow holes or cut two?']);
  assert.equal(gc.chat.state, 'blocked', 'a Needs you line makes it wait on the owner'); assert.equal(gc.chat.link, 'https://claude.ai/code/session_01AbC');
  assert.deepEqual(gc.prs, [{ n: 7, title: 'Holes', url: 'u7', checks: 'pass', sha: 's7', ready: true, conflict: false }]);
  assert.equal(qa.chat, null, 'no status file yet'); assert.equal(qa.home, 'site'); assert.deepEqual(qa.prs.map(p => [p.n, p.checks]), [[8, 'running']]);
});

test('the last runs are the log\'s first lines', () => {
  assert.deepEqual(lastRuns('# Log\n\nNewest first.\n\n- one\n- two\n- three', 2), ['one', 'two']);
});

const deps = (role, more = {}) => ({ db: { role: async () => role, name: async () => 'sel' }, agents: async () => ({ agents: [] }), agent: async id => ({ id, runs: [] }),
  board: async () => ({ needs: [] }), ideas: async () => ({}), ...more });

test('a non-tester gets 404 on every agent route, the same as an unknown path; tasking is gone', async () => {
  for (const role of [null, 'player'])
    for (const [m, p] of [['GET', 'agents'], ['GET', 'agent'], ['GET', 'board'], ['POST', 'agents'], ['GET', 'tasks'], ['POST', 'task']]) {
      const r = await handle({ method: m, path: p, cookieUid: 'u', query: { id: 'qa' }, body: { agent: 'golf-course', text: 'do it' } }, deps(role));
      assert.deepEqual(r, { status: 404, body: { error: 'not_found' } }, role + ' ' + m + ' ' + p); }
  for (const p of ['task', 'tasks']) for (const m of ['GET', 'POST'])
    assert.equal((await handle({ method: m, path: p, cookieUid: 'u', body: { agent: 'golf-course', text: 'do it' } }, deps('admin'))).status, 404, 'no tasking, even for an admin: ' + m + ' ' + p);
});

test('the Board is an admin\'s: a tester gets the stranger\'s 404', async () => {
  assert.deepEqual(await handle({ method: 'GET', path: 'board', cookieUid: 'u' }, deps('admin')), { status: 200, body: { needs: [] } });
  assert.deepEqual(await handle({ method: 'GET', path: 'board', cookieUid: 'u' }, deps('tester')), { status: 404, body: { error: 'not_found' } });
  assert.deepEqual(await handle({ method: 'GET', path: 'board', cookieUid: null }, deps('admin')), { status: 404, body: { error: 'not_found' } });
});

import { sameAgents } from '../agents.js';
test('one agent under two names: a definition that points at another agent\'s vault folder is folded in', async () => {
  const reg = registry(['.claude/agents/run-the-course.md', '.claude/agents/qa.md', '.claude/agents/shut-the-door-ui.md'],
    ['agents/course/course-spec.md', 'agents/course/course-status.md', 'agents/qa/qa-spec.md']);
  let asked = null;
  const src = { siteFiles: async ps => { asked = ps; return {
    '.claude/agents/run-the-course.md': 'Your spec and run log are in the knowledge base at `agents/course/`. A line in `agents/course/course-log.md`.',
    '.claude/agents/shut-the-door-ui.md': 'See `agents/shut-the-door-game/` and `agents/shut-the-door-3d/`.' }; } };
  const out = await sameAgents(src, reg);
  assert.deepEqual(asked, ['.claude/agents/run-the-course.md', '.claude/agents/shut-the-door-ui.md'], 'only the definitions with no vault folder, in one read');
  assert.deepEqual(out.map(a => a.id), ['course', 'qa', 'shut-the-door-ui'], 'run-the-course folds into course; a definition naming two folders stays itself');
  assert.deepEqual(out.find(a => a.id === 'course').aka, ['course', 'run-the-course']);
  assert.equal(out.find(a => a.id === 'course').def, true);
  assert.deepEqual(await sameAgents({}, reg), reg, 'no site reader: unchanged');
});
