#!/usr/bin/env node
/* The prebuilt daily puzzles are the puzzles the pages deal.
 *
 *   node scripts/check-daily.mjs            on a PR: section 2 only reports a stale file
 *   node scripts/check-daily.mjs --strict   in the nightly build, after it rebuilds: stale fails
 *
 * 1. In a real browser, each game's page on a spread of dates (launch day, the flag switch
 *    days, today and ahead) deals the same puzzle as scripts/lib/daily-dealers.mjs in Node.
 *    This is the guard on the builder: a dealer that reads something the builder does not load
 *    would deal differently in Node, and fail here.
 * 2. Every file in arcade/daily/ for today or later holds what the dealer deals now. (A day that
 *    has passed is the record of that day and may differ, if the data has moved since.) A data
 *    refresh pushed to main makes today's file stale until the next nightly build, which is not
 *    a PR's fault, so only --strict fails on it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { serve, launch, page, reporter } from './lib/arcade-harness.mjs';
import { ROOT, crossword, sportegories } from './lib/daily-dealers.mjs';

const R = reporter();
const STRICT = process.argv.includes('--strict');
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const today = iso(new Date());
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* launch, the day before and after the flag switches (current and eras 2026-10-06, fullstats
   2026-10-11, ramp 2026-11-21), and today onward */
const DATES = ['2026-07-22', '2026-10-05', '2026-10-06', '2026-10-11', '2026-11-21', today, addDays(today, 1), addDays(today, 2)];

const { srv, base } = await serve();
const browser = await launch();

R.section('The pages deal what the builder deals');
for (const d of DATES) {
  const { ctx, p } = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true, time: new Date(d + 'T12:00:00') });
  // ?pz=-1 makes the page deal for itself (its loader skips the prebuilt file), which is what is compared here
  await p.goto(base + '/arcade/crossword/?pz=-1', { waitUntil: 'load' });
  const live = await p.evaluate(() => window.__rtgDeal ? window.__rtgDeal() : null);
  R.ok(live && same(live, crossword(d)), 'Crossword ' + d, live ? live.id : 'no __rtgDeal');
  await p.goto(base + '/arcade/sportegories/', { waitUntil: 'load' });
  // the data file loads in the background; the page deals once it is in
  await p.waitForFunction(() => !!(window.RTG_SPORTEGORIES_DATA && window.RTG_SPORTEGORIES && RTG_SPORTEGORIES.data()), null, { timeout: 30000 });
  const spg = await p.evaluate((d) => window.RTG_SPORTEGORIES ? RTG_SPORTEGORIES.daily(d) : null, d);
  R.ok(spg && same(spg, sportegories(d)), 'Sportegories ' + d, spg ? spg.letter : 'no engine');
  await ctx.close();
}

R.section('Today, the Crossword draws from its file and never asks for the pool');
{
  const { ctx, p } = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true, time: new Date(today + 'T12:00:00') });
  const asked = [];
  p.on('request', r => { const u = r.url(); if (/former\.js|entities\.js|gen\.js|primary\.js|awards\.js/.test(u)) asked.push(u.replace(base, '')); });
  await p.goto(base + '/arcade/crossword/', { waitUntil: 'load' });
  const s = await p.evaluate(() => ({ pool: window.RTG_CW_POOL, deal: window.__rtgDeal ? window.__rtgDeal() : null, cells: document.querySelectorAll('#board .cell').length }));
  const file = path.join(ROOT, 'arcade', 'daily', 'crossword', today + '.json');
  if (fs.existsSync(file)) {
    R.ok(s.pool === false && asked.length === 0, 'the pool is not loaded', JSON.stringify({ pool: s.pool, asked }));
    R.ok(s.deal && same(s.deal, JSON.parse(fs.readFileSync(file, 'utf8')).deal), 'the board is the file\'s puzzle', s.deal && s.deal.id);
    R.ok(s.cells > 0, 'the board is drawn', String(s.cells));
  } else {
    R.ok(s.pool === true && s.deal, 'with no file for today the page deals for itself', JSON.stringify({ pool: s.pool }));
  }
  R.ok(p.errs.length === 0, 'no page errors', p.errs.join(' | ').slice(0, 200));
  await p.goto(base + '/arcade/crossword/?flags=densecw', { waitUntil: 'load' });
  R.ok(await p.evaluate(() => window.RTG_CW_POOL === true), 'a preview flag deals with the pool');
  await ctx.close();
}

R.section('A Vault day with a file is played from it (frozen, the owner 2026-12-10)');
{
  const dir = path.join(ROOT, 'arcade', 'daily', 'crossword');
  const past = fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(f => f.slice(0, 10)).filter(d => d < today).sort().pop();
  if (!past) console.log('  note no past day with a file yet');
  else {
    const { ctx, p } = await page(browser, base, { tier: 'card', vp: { width: 390, height: 844 }, mobile: true, time: new Date(today + 'T12:00:00') });
    const asked = []; p.on('request', r => { if (/former\.js|gen\.js/.test(r.url())) asked.push(r.url()); });
    await p.goto(base + '/arcade/crossword/?date=' + past, { waitUntil: 'load' });
    const s = await p.evaluate(() => ({ pool: window.RTG_CW_POOL, deal: window.__rtgDeal ? window.__rtgDeal() : null, date: window.RTGArchive && RTGArchive.date() }));
    const file = JSON.parse(fs.readFileSync(path.join(dir, past + '.json'), 'utf8'));
    R.ok(s.date === past && s.pool === false && asked.length === 0 && same(s.deal, file.deal), 'a member\'s Vault ' + past + ' is its file', JSON.stringify({ date: s.date, pool: s.pool, asked: asked.length }));
    await ctx.close();
    const g = await page(browser, base, { tier: 'guest', vp: { width: 390, height: 844 }, mobile: true, time: new Date(today + 'T12:00:00') });
    await g.p.goto(base + '/arcade/crossword/?date=' + past, { waitUntil: 'load' });
    const t = await g.p.evaluate(() => ({ date: window.RTGArchive && RTGArchive.date(), deal: window.__rtgDeal ? window.__rtgDeal() : null }));
    R.ok(t.date === today && t.deal && t.deal.date === today, 'a guest asking for a past day gets today, as the Vault rule says', JSON.stringify({ date: t.date, deal: t.deal && t.deal.date }));
    await g.ctx.close();
  }
}

R.section('The files for today and ahead match');
const DEAL = { crossword, sportegories };
for (const game of Object.keys(DEAL)) {
  const dir = path.join(ROOT, 'arcade', 'daily', game);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)) : [];
  for (const f of files) {
    const d = f.slice(0, 10);
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    R.ok(j.game === game && j.date === d && j.v === 1, game + ' ' + d + ' names itself');
    if (d < today) continue;
    const fresh = same(j.deal, DEAL[game](d));
    if (STRICT) R.ok(fresh, game + ' ' + d + ' is the current deal', 'run node scripts/build-daily.mjs');
    else console.log((fresh ? '  ok   ' : '  note ') + game + ' ' + d + (fresh ? ' is the current deal' : ' is stale until the nightly build'));
  }
}

await browser.close(); srv.close();
if (R.fails()) { console.log('\n' + R.fails() + ' failed'); process.exit(1); }
console.log('\nthe daily files are the pages\' deals');
