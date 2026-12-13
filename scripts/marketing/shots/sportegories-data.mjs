/* Sportegories: prints today's letter and the eight categories as JSON, for the Daily Card frame.
   node scripts/marketing/shoot.mjs sportegories-data --still --date 2026-12-04T18:00:00Z */
import { page, setup, snaps as play } from './sportegories.mjs';
export { page, setup };
export async function snaps(pg, t, snap) {
  await play(pg, t, async () => {});
  const data = await pg.evaluate(() => {
    const txt = document.body.innerText;
    const letter = (txt.match(/(?:^|\n)\s*([A-Z])\s*\n\s*TODAY.S LETTER/i) || [])[1] || null;
    const cats = [...document.querySelectorAll('input')].map((inp) => {
      let box = inp.parentElement; while (box && !/ANCHOR|MID|HARD/.test(box.innerText)) box = box.parentElement;
      if (!box) return null;
      const lines = box.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
      const tier = lines.find((l) => /^(ANCHOR|MID|HARD)$/.test(l));
      return { cat: lines.filter((l) => l !== tier).join(' '), tier };
    }).filter(Boolean);
    return { letter, cats };
  });
  console.log(JSON.stringify(data));
}
