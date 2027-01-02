/* STILL UNLISTED: node tools/posture.mjs. The game goes public on the owner's word and not before: no search, no sitemap, no link from the site's front, no ads */
import { readFileSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), r = f => readFileSync(join(ROOT, f), 'utf8'), bad = [], page = r('ringchasers/index.html');
if (!/<meta name="robots" content="noindex, ?nofollow">/.test(page)) bad.push('ringchasers/index.html is not noindex,nofollow');
if (/googlesyndication|adsbygoogle/.test(page)) bad.push('ringchasers/index.html has an ad tag');
for (const f of ['index.html', 'sitemap.xml', 'scripts/newsletter/games.json', 'arcade/index.html']) if (/ringchasers|ring chasers/i.test(r(f))) bad.push(`${f} names the game`);
console.log(bad.length ? bad.join('\n') : 'Ring Chasers is still unlisted'); process.exit(bad.length ? 1 : 0);
